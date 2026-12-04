// The current strength guess and where it is in its four-week starter.

import { STRENGTHS } from "../data/guidance.js";
import { newId, nowIso } from "./schema.js";

const WEEK_MS = 7 * 24 * 60 * 60 * 1000;

export const guideFor = (key) =>
  STRENGTHS.find((s) => s.key === key) ?? STRENGTHS.find((s) => s.key === "own");

export function currentStrength(student) {
  const live = student.strengths.filter((s) => !s.deletedAt && s.status !== "dropped");
  live.sort((a, b) => Date.parse(b.date) - Date.parse(a.date) || b.id.localeCompare(a.id));
  return live[0] ?? null;
}

// Week 1 starts on the day the guess was made. After the last week it stays there.
export function guideWeek(startIso, now = new Date(), weeks = 4) {
  const passed = Math.floor((now.getTime() - Date.parse(startIso)) / WEEK_MS);
  return Math.min(weeks, Math.max(1, passed + 1));
}

// The strengths list after a parent picks one. Choosing the same strength again
// keeps its start date; a different one retires the old guess without deleting it.
export function chooseStrength(student, key, label, now = nowIso()) {
  const current = currentStrength(student);
  const name = (key === "own" ? label.trim() : guideFor(key).label).slice(0, 200);
  if (current && current.key === key && current.label === name) return student.strengths;
  const kept = student.strengths.map((s) =>
    s.id === current?.id ? { ...s, status: "dropped", updatedAt: now } : s,
  );
  return [
    ...kept,
    { id: newId("str"), date: now, key, label: name, status: "guess", sharedAt: null, childSays: null, updatedAt: now, deletedAt: null },
  ];
}
