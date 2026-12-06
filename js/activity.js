import { feelingLabel } from "./feelings.js";
// What the student has added, as one newest-first list for the parent.
// It is a view over records the app already keeps (work submitted, evidence
// sent to confirm, projects started, themes picked), so nothing is entered
// twice and nothing is lost. No new data is stored here.

import { EVIDENCE_KINDS } from "../data/profile.js";
import packData from "../data/packs.js";
import { live } from "./entries.js";
import { themeFor } from "./terms.js";

const time = (iso) => Date.parse(iso) || 0;

// Each item: { id, date, kind, text, state, isNew }. `state` is "waiting" for
// evidence the parent still has to confirm, otherwise "done".
// hidden: ids of work the child chose not to share; it never shows here.
export function recentActivity(student, { seenAt = null, limit = 8, hidden = [], feelings = {} } = {}) {
  const items = [];
  for (const r of live(student.reflections).filter((x) => !hidden.includes(x.id))) {
    items.push({
      id: `reflection:${r.id}`, date: r.date, kind: "work", state: "done",
      text: `Submitted: ${r.taskTitle || "a reflection"}${r.audioRef ? " (with a recording)" : ""}${feelingLabel(feelings[r.id]) ? ` · ${feelingLabel(feelings[r.id])}` : ""}`,
    });
  }
  // Only that there is an answer: the words stay in Check-in.
  for (const c of live(student.wellbeingChecks)) {
    items.push({ id: `checkin:${c.id}`, date: c.date, kind: "checkin", state: "done", text: "Answered the check-in question" });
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
  // A place the parent checked and the child wants to try.
  const cardName = (id) => [...packData.packs, packData.fallback].flatMap((p) => p.cards).find((c) => c.id === id)?.name;
  for (const c of live(student.cardChecks).filter((x) => x.pickedAt)) {
    items.push({
      id: `pick:${c.id}`, date: c.pickedAt, kind: "pick", state: "done",
      text: `Wants to try: ${cardName(c.cardId) ?? "a place you checked"}`,
    });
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
