// Pure helpers for a student's entries (tasks, effort, wellbeing checks,
// reflections, viva reviews). Nothing here touches storage.

import { COLLECTIONS, SCORE_KEYS, newId, nowIso } from "./schema.js";
import { academicYearStart } from "./branch.js";
import guardrails from "../data/guardrails.js";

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
    status: "assigned",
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

// Tasks oldest first, so the student works through them in the order set.
export function assignedTasks(student) {
  return live(student.tasks).filter((t) => t.status === "assigned").reverse();
}

export function currentTask(student) {
  return assignedTasks(student)[0] ?? null;
}

// ---- Viva reviews ----

export function createVivaReview(reflectionId, fields = {}) {
  const now = nowIso();
  return {
    id: newId("viva"),
    reflectionId,
    date: now,
    scores: Object.fromEntries(SCORE_KEYS.map((k) => [k, null])),
    checks: { explainsWithoutNotes: null, findsErrors: null },
    notes: "",
    updatedAt: now,
    deletedAt: null,
    ...fields,
  };
}

export function reviewFor(student, reflectionId) {
  return live(student.vivaReviews).find((v) => v.reflectionId === reflectionId) ?? null;
}

// Average of the scores given so far, or null when none are given.
export function vivaAverage(review) {
  if (!review) return null;
  const given = SCORE_KEYS.map((k) => review.scores[k]).filter((v) => typeof v === "number");
  if (!given.length) return null;
  return Math.round((given.reduce((a, b) => a + b, 0) / given.length) * 10) / 10;
}

export function isReviewComplete(review) {
  return Boolean(review) &&
    SCORE_KEYS.every((k) => typeof review.scores[k] === "number") &&
    typeof review.checks.explainsWithoutNotes === "boolean" &&
    typeof review.checks.findsErrors === "boolean";
}

// Reflections waiting for a parent review, and those already reviewed.
export function reviewQueue(student) {
  const reflections = live(student.reflections).sort(byDateDesc);
  const waiting = [];
  const reviewed = [];
  for (const reflection of reflections) {
    const review = reviewFor(student, reflection.id);
    (isReviewComplete(review) ? reviewed : waiting).push({ reflection, review });
  }
  return { waiting, reviewed };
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
export function wellbeingDue(student, today = new Date(), rules = guardrails, askedAt = null) {
  const last = lastWellbeingCheck(student);
  if (!last) return true;
  const lastTime = Date.parse(last.date);
  if (askedAt && Date.parse(askedAt) > lastTime) return true;
  return today.getTime() - lastTime >= rules.wellbeingIntervalDays * DAY_MS;
}
