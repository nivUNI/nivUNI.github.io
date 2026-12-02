// What the student has added, as one newest-first list for the parent.
// It is a view over records the app already keeps (work submitted, evidence
// sent to confirm, projects started, themes picked), so nothing is entered
// twice and nothing is lost. No new data is stored here.

import { EVIDENCE_KINDS } from "../data/profile.js";
import { live } from "./entries.js";
import { themeFor } from "./terms.js";

const time = (iso) => Date.parse(iso) || 0;

// Each item: { id, date, kind, text, state, isNew }. `state` is "waiting" for
// evidence the parent still has to confirm, otherwise "done".
export function recentActivity(student, { seenAt = null, limit = 8 } = {}) {
  const items = [];
  for (const r of live(student.reflections)) {
    items.push({
      id: `reflection:${r.id}`, date: r.date, kind: "work", state: "done",
      text: `Submitted: ${r.taskTitle || "a reflection"}${r.audioRef ? " (with a recording)" : ""}`,
    });
  }
  // Only what the student sent. Evidence the parent added is the parent's own.
  for (const e of live(student.profileEvents).filter((x) => x.by === "student")) {
    const what = e.kind === "rung" ? "reached a new step" : EVIDENCE_KINDS.find((k) => k.key === e.kind)?.label ?? "evidence";
    items.push({
      id: `event:${e.id}`, date: e.date, kind: "evidence", state: e.confirmed ? "done" : "waiting",
      text: `Sent ${what}${e.text ? `: ${e.text}` : ""}`,
    });
  }
  for (const p of live(student.projects)) {
    items.push({ id: `project:${p.id}`, date: p.date, kind: "project", state: "done", text: `Started a project: ${p.name}` });
  }
  for (const t of live(student.terms)) {
    items.push({
      id: `term:${t.id}`, date: t.date, kind: "theme", state: "done",
      text: `Picked a theme: ${themeFor(t.theme).label}${t.experiments?.[0] ? ` · ${t.experiments[0]}` : ""}`,
    });
  }
  items.sort((a, b) => time(b.date) - time(a.date) || b.id.localeCompare(a.id));
  const since = seenAt ? time(seenAt) : 0;
  return items.slice(0, limit).map((i) => ({ ...i, isNew: time(i.date) > since }));
}

export const waitingCount = (student) => recentActivity(student, { limit: 1000 }).filter((i) => i.state === "waiting").length;
