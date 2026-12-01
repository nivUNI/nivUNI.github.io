// The current term plan: theme, experiments, weekly time and end date.

import { TERM_DEFAULTS, THEMES } from "../data/guidance.js";
import { newId, nowIso } from "./schema.js";

const DAY_MS = 24 * 60 * 60 * 1000;

export const themeFor = (key) => THEMES.find((t) => t.key === key) ?? THEMES.find((t) => t.key === "own");

export function currentTerm(student) {
  const live = student.terms.filter((t) => !t.deletedAt);
  live.sort((a, b) => Date.parse(b.date) - Date.parse(a.date) || b.id.localeCompare(a.id));
  return live[0] ?? null;
}

// The terms list after saving a plan. The current term is edited in place; the
// first save starts one. Anything not given keeps its value or takes the default.
export function planTerm(student, changes, now = new Date()) {
  const current = currentTerm(student);
  const stamp = now instanceof Date ? now.toISOString() : nowIso();
  const base = current ?? {
    id: newId("term"),
    date: stamp,
    endDate: new Date(Date.parse(stamp) + TERM_DEFAULTS.weeks * 7 * DAY_MS).toISOString(),
    weeklyMinutes: TERM_DEFAULTS.weeklyMinutes,
    deletedAt: null,
  };
  const next = { ...base, ...changes, updatedAt: stamp };
  next.experiments = (next.experiments ?? []).map((e) => e.trim().slice(0, 200)).filter(Boolean);
  return [...student.terms.filter((t) => t.id !== next.id), next];
}

// An end date is a calendar day, so it is shown without any time zone shift.
export const dayText = (iso) =>
  new Date(iso).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
