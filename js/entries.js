// Pure helpers for a student's entries (tasks, effort, wellbeing checks,
// reflections). Nothing here touches storage.

import { COLLECTIONS, newId, nowIso } from "./schema.js";
import { academicYearStart } from "./branch.js";
import guardrails from "../data/guardrails.js";
import { PILOT_WELLBEING_DAYS } from "../data/pilot.js";

// The family's rules, with the pilot's weekly wellbeing question while it runs.
export const activeRules = {
  ...guardrails,
  wellbeingIntervalDays: PILOT_WELLBEING_DAYS ?? guardrails.wellbeingIntervalDays,
};

// "this week" or "this term", for the student's card.
export const wellbeingPeriod = (rules = activeRules) => (rules.wellbeingIntervalDays <= 7 ? "this week" : "this term");

const DAY_MS = 24 * 60 * 60 * 1000;

function checkKind(kind) {
  if (!COLLECTIONS.includes(kind)) throw new Error(`Unknown kind of entry: ${kind}.`);
}

export function live(list) {
  return list.filter((e) => !e.deletedAt);
}

const byDateDesc = (a, b) => Date.parse(b.date ?? b.updatedAt) - Date.parse(a.date ?? a.updatedAt) || a.id.localeCompare(b.id);

// Returns a new student with the entry added, or replaced if its id exists.
export function upsertEntry(student, kind, entry) {
  checkKind(kind);
  const stamped = { ...entry, updatedAt: nowIso(), deletedAt: entry.deletedAt ?? null };
  const list = student[kind];
  const at = list.findIndex((e) => e.id === entry.id);
  const next = at === -1 ? [stamped, ...list] : list.map((e, i) => (i === at ? stamped : e));
  // Tasks have no date, so they keep the order they were set in (newest first).
  return { ...student, [kind]: kind === "tasks" ? next : next.sort(byDateDesc) };
}

// Marks an entry deleted, so that a later sync or import does not bring it back.
export function removeEntry(student, kind, id) {
  checkKind(kind);
  const now = nowIso();
  return {
    ...student,
    [kind]: student[kind].map((e) => (e.id === id ? { ...e, updatedAt: now, deletedAt: now } : e)),
  };
}

// ---- Tasks ----

export function createTask(fields = {}) {
  const now = nowIso();
  return {
    id: newId("task"),
    title: "",
    prompt: "",
    domain: "other",
    testSeed: "",
    durationMin: null,
    hints: [],
    parentGuardrail: "",
    vivaQuestions: [],
    bankId: "",
    status: "assigned",
    projectId: null,
    rung: null,
    updatedAt: now,
    deletedAt: null,
    ...fields,
  };
}

// Splits a text box into one item per non-empty line.
export function lines(text) {
  return String(text ?? "")
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean)
    .slice(0, 20);
}

// Tasks newest first, so a task the parent has just set shows straight away.
// Older open tasks wait behind it until it is submitted or archived.
export function assignedTasks(student) {
  return live(student.tasks).filter((t) => t.status === "assigned");
}

export function currentTask(student) {
  return assignedTasks(student)[0] ?? null;
}

// ---- Parent effort ----

export function createEffort(fields = {}) {
  const now = nowIso();
  return {
    id: newId("eff"),
    date: now,
    parentMins: 0,
    studentMins: 0,
    source: "",
    updatedAt: now,
    deletedAt: null,
    ...fields,
  };
}

// The parent's share of logged minutes over the recent window.
// Returns { parentMins, studentMins, share, overLimit, entries } where share is
// null when nothing has been logged.
export function effortSummary(student, today = new Date(), rules = guardrails) {
  const since = today.getTime() - rules.effortWindowDays * DAY_MS;
  const entries = live(student.effort).filter((e) => {
    const t = Date.parse(e.date);
    return t >= since && t <= today.getTime() + DAY_MS;
  });
  const parentMins = entries.reduce((sum, e) => sum + e.parentMins, 0);
  const studentMins = entries.reduce((sum, e) => sum + e.studentMins, 0);
  const total = parentMins + studentMins;
  const share = total > 0 ? parentMins / total : null;
  return {
    parentMins,
    studentMins,
    share,
    overLimit: share !== null && share > rules.parentEffortLimit,
    entries,
  };
}

// ---- Wellbeing ----

export function termLabel(date = new Date()) {
  const start = academicYearStart(date);
  return `${start}-${String((start + 1) % 100).padStart(2, "0")}`;
}

export function createWellbeingCheck(fields = {}) {
  const now = nowIso();
  return {
    id: newId("well"),
    date: now,
    term: termLabel(new Date(now)),
    stopDoing: "",
    stress: null,
    updatedAt: now,
    deletedAt: null,
    ...fields,
  };
}

export function lastWellbeingCheck(student) {
  return live(student.wellbeingChecks).sort(byDateDesc)[0] ?? null;
}

// The question is due when the student has never answered it, or answered it
// longer ago than the interval, or the parent asked for it again since.
export function wellbeingDue(student, today = new Date(), rules = activeRules, askedAt = null) {
  const last = lastWellbeingCheck(student);
  if (!last) return true;
  const lastTime = Date.parse(last.date);
  if (askedAt && Date.parse(askedAt) > lastTime) return true;
  return today.getTime() - lastTime >= rules.wellbeingIntervalDays * DAY_MS;
}

// The newest answer the parent has not marked as seen, or null. Home says only
// that there is one; the words stay in Check-in.
// Seen means after "Mark all as seen" or after "Read it", whichever is later.
export function unseenWellbeing(student, ...seen) {
  const last = lastWellbeingCheck(student);
  if (!last) return null;
  const latest = Math.max(0, ...seen.map((at) => Date.parse(at ?? "") || 0));
  return Date.parse(last.date) > latest ? last : null;
}
