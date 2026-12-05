// Migration framework. Each step upgrades exactly one schema version and
// reports, in plain language, what it changed.

import { APP_ID, APP_VERSION, SCHEMA_VERSION } from "./version.js";
import {
  createFamily,
  createStudent,
  nowIso,
  validateBackup,
  REGIONS,
  SCORE_KEYS,
  SIXTH_FORMS,
  ValidationError,
} from "./schema.js";
import { academicYearStart } from "./branch.js";

const MAX_FILE_CHARS = 20 * 1024 * 1024;

// Names shipped as sample data inside v1.
const V1_SAMPLES = {
  ethan: "Ethan Tan",
  maya: "Maya Lin",
  noah: "Noah Lim",
  chloe: "Chloe Koh",
  liam: "Liam Ng",
};

const MONTHS = [
  "january", "february", "march", "april", "may", "june",
  "july", "august", "september", "october", "november", "december",
];

export class ImportError extends Error {
  constructor(message, details = []) {
    super(message);
    this.name = "ImportError";
    this.details = details;
  }
}

function isObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

export function detectVersion(data) {
  if (!isObject(data)) return null;
  if (Number.isInteger(data.schemaVersion) && data.schemaVersion >= 1) return data.schemaVersion;
  if (data.pilotVersion === "1.0") return 1;
  if (isObject(data.appState?.profiles)) return 1;
  if (isObject(data.profiles) && typeof data.activeProfileId === "string") return 1;
  return null;
}

const str = (value, max = 20000) => (typeof value === "string" ? value.slice(0, max) : "");
const num = (value, min, max) => {
  const n = Number(value);
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : null;
};
const safeId = (value) => str(value, 70).replace(/[^A-Za-z0-9_-]/g, "-") || "x";

function parseBirthMonth(text) {
  const match = /^([A-Za-z]+)\s+((?:19|20)\d{2})$/.exec(str(text).trim());
  if (!match) return null;
  const month = MONTHS.indexOf(match[1].toLowerCase());
  return month < 0 ? null : `${match[2]}-${String(month + 1).padStart(2, "0")}`;
}

function dayToIso(day, fallback) {
  return /^\d{4}-\d{2}-\d{2}$/.test(day) && !Number.isNaN(Date.parse(day))
    ? `${day}T00:00:00.000Z`
    : fallback;
}

function migrateV1Profile(key, profile, when, report) {
  const stamp = { updatedAt: when, deletedAt: null };
  const id = `v1-${safeId(profile.id || key)}`;
  const fullName = str(profile.name, 200).trim();
  const nickname = (fullName.split(/\s+/)[0] || "Student").slice(0, 40);
  const notes = [];

  if (fullName && fullName !== nickname) {
    notes.push(`Name shortened to "${nickname}"; surnames are not stored.`);
  }
  notes.push("Gender and residency are not set. Set them in the profile to show the right roadmap.");
  if (profile.nsTrack !== undefined) {
    notes.push("The manual NS track toggle was removed. NS rows now follow gender and residency.");
  }
  if (profile.targetMajor) notes.push("Target course of study was not carried over.");
  if (profile.benchmark || profile.regionFilter) {
    notes.push("Benchmark profile and region filter were not carried over.");
  }

  const yearMatch = /Year\s+(\d{1,2})(?:\s*\((\d{4}))?/.exec(str(profile.yearGroup));
  const year = yearMatch ? Number(yearMatch[1]) : null;
  const validYear = year !== null && year >= 7 && year <= 13 ? year : null;
  const setFor = validYear === null ? null : Number(yearMatch[2]) || academicYearStart(new Date(when));

  const regionText = str(profile.targetRegion);
  const fork = SIXTH_FORMS.includes(profile.sixthFormFork) ? profile.sixthFormFork : null;

  let allocation = null;
  if (isObject(profile.allocation)) {
    const a = profile.allocation;
    allocation = {
      stem: num(a.coreStem, 0, 100) ?? 0,
      humanities: num(a.humanities, 0, 100) ?? 0,
      inquiry: num(a.inquiry, 0, 100) ?? 0,
      viva: num(a.viva, 0, 100) ?? 0,
      rest: num(a.rest, 0, 100) ?? 0,
    };
  }

  const effort = [];
  if (isObject(profile.effort)) {
    effort.push({
      id: `${id}-effort`,
      date: when,
      parentMins: num(profile.effort.parentMins, 0, 10000) ?? 0,
      studentMins: num(profile.effort.studentMins, 0, 10000) ?? 0,
      source: "imported_v1",
      ...stamp,
    });
    notes.push("The weekly effort figures became one dated entry.");
  }

  const tasks = [];
  const challenge = profile.assignedChallenge;
  if (isObject(challenge)) {
    const list = (v) => (Array.isArray(v) ? v.filter((s) => typeof s === "string").slice(0, 20) : []);
    tasks.push({
      id: `${id}-task`,
      title: str(challenge.title, 200),
      prompt: str(challenge.prompt),
      domain: str(challenge.domain, 200),
      testSeed: str(challenge.testSeed, 200),
      durationMin: num(challenge.duration, 0, 600),
      hints: list(challenge.hints),
      parentGuardrail: str(challenge.parentGuardrail),
      vivaQuestions: list(challenge.vivaQuestions),
      status: "assigned",
      ...stamp,
    });
  }

  const reflections = (Array.isArray(profile.reflections) ? profile.reflections : [])
    .filter(isObject)
    .map((ref, i) => ({
      id: `${id}-${safeId(ref.id || `ref-${i}`)}`.slice(0, 80),
      taskId: null,
      taskTitle: str(ref.challengeTitle, 200),
      date: dayToIso(ref.date, when),
      durationSec: num(ref.durationSec, 0, 86400),
      audioRef: null,
      q1: str(ref.q1),
      q2: str(ref.q2),
      q3: str(ref.q3),
      source: "imported_v1",
      edited: false,
      ...stamp,
    }));
  if (reflections.length) {
    notes.push(
      `${reflections.length} reflection(s) imported without audio: v1 never saved recordings. ` +
        "v1 could also fill in fixed text automatically, so check these are the student's own words.",
    );
  }

  const vivaReviews = [];
  if (isObject(profile.vivaScores)) {
    vivaReviews.push({
      id: `${id}-viva`,
      reflectionId: null,
      date: when,
      scores: Object.fromEntries(SCORE_KEYS.map((k) => [k, num(profile.vivaScores[k], 1, 5)])),
      checks: { explainsWithoutNotes: null, findsErrors: null },
      notes: str(profile.vivaNotes),
      ...stamp,
    });
  }

  const student = createStudent({
    id,
    nickname,
    birthMonth: parseBirthMonth(profile.dob),
    schoolYear: validYear,
    schoolYearSetFor: setFor,
    targetRegions: regionText ? REGIONS.filter((r) => regionText.includes(r)) : [...REGIONS],
    pathway: { sixthForm: fork },
    allocation,
    effort,
    tasks,
    reflections,
    vivaReviews,
    createdAt: when,
    updatedAt: when,
  });

  const looksSample = V1_SAMPLES[key] !== undefined && V1_SAMPLES[key] === fullName;
  if (looksSample) {
    report.sampleIds.push(id);
    notes.unshift("This is a sample profile that came with v1. It is not ticked for import.");
  }
  report.students.push({ id, nickname, notes });
  return student;
}

function migrateV1(data, report) {
  const state = isObject(data.appState) ? data.appState : data;
  if (!isObject(state.profiles)) {
    throw new ImportError("This looks like a version 1 export, but it has no profiles.");
  }
  const when = typeof data.exportedAt === "string" && !Number.isNaN(Date.parse(data.exportedAt))
    ? data.exportedAt
    : nowIso();
  const students = Object.entries(state.profiles)
    .filter(([, p]) => isObject(p))
    .map(([key, p]) => migrateV1Profile(key, p, when, report));
  report.changes.push("Upgraded from version 1 to version 2.");
  return {
    app: APP_ID,
    schemaVersion: 2,
    exportedAt: when,
    appVersion: APP_VERSION,
    family: createFamily(),
    students,
    settings: {},
  };
}

// Version 3 adds starter answers and strength guesses, which begin empty.
function migrateV2(data, report) {
  report.changes.push("Upgraded from version 2 to version 3. The starter questions are new.");
  return { ...data, schemaVersion: 3 };
}

// Version 4 adds projects and profile evidence, which begin empty, and links
// from tasks to projects, which begin unset.
function migrateV3(data, report) {
  report.changes.push("Upgraded from version 3 to version 4. Projects and the profile are new.");
  return { ...data, schemaVersion: 4 };
}

// Version 5 adds a subject to each project, which begins empty, and work or
// family duties as a kind of evidence.
function migrateV4(data, report) {
  report.changes.push("Upgraded from version 4 to version 5. Projects can now name a subject.");
  return { ...data, schemaVersion: 5 };
}

// Version 6 adds interest tags from the parent's tap questions, which begin
// empty, and an optional pack and starter on each project, which begin unset.
function migrateV5(data, report) {
  report.changes.push("Upgraded from version 5 to version 6. Interest tags and project packs are new.");
  const students = Array.isArray(data.students)
    ? data.students.map((s) => (isObject(s)
      ? {
        ...s,
        interests: Array.isArray(s.interests) ? s.interests : [],
        projects: Array.isArray(s.projects)
          ? s.projects.map((p) => (isObject(p) ? { pack: null, starter: null, ...p } : p))
          : s.projects,
      }
      : s))
    : data.students;
  return { ...data, students, schemaVersion: 6 };
}

// Version 7 adds the cards a parent has checked, which begin empty.
function migrateV6(data, report) {
  report.changes.push("Upgraded from version 6 to version 7. Checked opportunity cards are new.");
  const students = Array.isArray(data.students)
    ? data.students.map((s) => (isObject(s) ? { ...s, cardChecks: Array.isArray(s.cardChecks) ? s.cardChecks : [] } : s))
    : data.students;
  return { ...data, students, schemaVersion: 7 };
}

// Version 8 lets a child say they want to try a checked card, which begins unset.
function migrateV7(data, report) {
  report.changes.push("Upgraded from version 7 to version 8. A child can now say they want to try a checked place.");
  const students = Array.isArray(data.students)
    ? data.students.map((s) => (isObject(s) && Array.isArray(s.cardChecks)
      ? { ...s, cardChecks: s.cardChecks.map((c) => (isObject(c) ? { pickedAt: null, ...c } : c)) }
      : s))
    : data.students;
  return { ...data, students, schemaVersion: 8 };
}

// Version 9 lets a parent share a strength and an area worth growing with the
// child, and the child answer. Strengths begin unshared; the new list begins empty.
function migrateV8(data, report) {
  report.changes.push("Upgraded from version 8 to version 9. Strengths can now be shared with the child.");
  const students = Array.isArray(data.students)
    ? data.students.map((s) => (isObject(s)
      ? {
        ...s,
        opportunities: Array.isArray(s.opportunities) ? s.opportunities : [],
        strengths: Array.isArray(s.strengths)
          ? s.strengths.map((x) => (isObject(x) ? { sharedAt: null, childSays: null, ...x } : x))
          : s.strengths,
      }
      : s))
    : data.students;
  return { ...data, students, schemaVersion: 9 };
}

// Version 10 (5 Dec 2026, docs/PRD.md) adds the parent's pack menu, term
// results, attached reports, the child's theme requests and the year from which
// the child sees universities. A pack the child already has a project in starts
// Allowed, so nothing the child started disappears; every other pack follows the
// menu's default. The same step runs on records saved on this device before
// version 10 (store.js), which carry no schema number of their own.
export function upgradeStudentToV10(s, when = nowIso()) {
  if (!isObject(s)) return s;
  const packs = Array.isArray(s.projects)
    ? [...new Set(s.projects.filter((p) => isObject(p) && !p.deletedAt && typeof p.pack === "string" && p.pack).map((p) => p.pack))]
    : [];
  const existing = Array.isArray(s.packChoices) ? s.packChoices : [];
  const have = new Set(existing.filter((c) => isObject(c) && !c.deletedAt).map((c) => c.packId));
  const added = packs.filter((id) => !have.has(id) && /^[A-Za-z0-9_-]{1,70}$/.test(id)).map((packId) => ({
    // A fixed id, so two devices upgrading the same child do not make two records.
    id: `pc-v10-${packId}`, date: when, packId, choice: "allowed", updatedAt: when, deletedAt: null,
  }));
  return {
    ...s,
    packChoices: [...existing, ...added],
    results: Array.isArray(s.results) ? s.results : [],
    reports: Array.isArray(s.reports) ? s.reports : [],
    themeRequests: Array.isArray(s.themeRequests) ? s.themeRequests : [],
    showUnisFrom: s.showUnisFrom ?? 10,
  };
}

function migrateV9(data, report) {
  report.changes.push("Upgraded from version 9 to version 10. The pack menu, results and reports are new; packs with a project stay allowed.");
  const when = typeof data.exportedAt === "string" && !Number.isNaN(Date.parse(data.exportedAt)) ? data.exportedAt : nowIso();
  const students = Array.isArray(data.students) ? data.students.map((s) => upgradeStudentToV10(s, when)) : data.students;
  return { ...data, students, schemaVersion: 10 };
}

// Keyed by the version each step upgrades FROM.
const MIGRATIONS = { 1: migrateV1, 2: migrateV2, 3: migrateV3, 4: migrateV4, 5: migrateV5, 6: migrateV6, 7: migrateV7, 8: migrateV8, 9: migrateV9 };

export function migrateToCurrent(data) {
  let version = detectVersion(data);
  if (version === null) {
    throw new ImportError("This file is not a NivUNI backup.");
  }
  if (version > SCHEMA_VERSION) {
    throw new ImportError(
      `This backup uses schema version ${version}, but this app only understands up to version ` +
        `${SCHEMA_VERSION}. Update the app, then import again. Nothing was changed.`,
    );
  }
  const report = { fromVersion: version, changes: [], students: [], sampleIds: [] };
  let current = data;
  while (version < SCHEMA_VERSION) {
    const step = MIGRATIONS[version];
    if (!step) throw new ImportError(`No upgrade path from schema version ${version}.`);
    current = step(current, report);
    version = current.schemaVersion;
  }
  return { data: current, report };
}

// Text in, validated current-version backup out. Throws ImportError.
export function parseBackup(text) {
  if (typeof text !== "string" || !text.trim()) throw new ImportError("The file is empty.");
  if (text.length > MAX_FILE_CHARS) throw new ImportError("The file is too large to be a backup.");
  let raw;
  try {
    raw = JSON.parse(text.replace(/^﻿/, ""));
  } catch {
    throw new ImportError("The file is not valid JSON. It may be incomplete.");
  }
  const { data, report } = migrateToCurrent(raw);
  try {
    return { backup: validateBackup(data), report };
  } catch (err) {
    if (err instanceof ValidationError) {
      throw new ImportError("The backup has errors, so nothing was imported.", err.errors.slice(0, 20));
    }
    throw err;
  }
}
