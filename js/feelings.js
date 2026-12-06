// "How was it?": one optional tap after a step (owner, 6 Dec 2026). It sits
// above the three written answers and never replaces them. During the trial the
// tap is a device setting (workFeelings, js/settings.js), not part of the saved
// records, because the schema is frozen.

import { live } from "./entries.js";
import { findPack } from "./film.js";
import { themeFor } from "./terms.js";

export const FEELINGS = [
  { key: "loved", label: "Loved it" },
  { key: "okay", label: "Okay" },
  { key: "not_for_me", label: "Not for me" },
];
export const FEELING_KEYS = FEELINGS.map((f) => f.key);
export const feelingLabel = (key) => FEELINGS.find((f) => f.key === key)?.label ?? null;
export const feelingSeenKey = (group) => `feeling:${group}`;

const stamp = (iso) => Date.parse(iso) || 0;

// Which pack or theme a piece of work belongs to, through its task's project.
function groupOf(student, work) {
  const task = work.taskId ? live(student.tasks).find((t) => t.id === work.taskId) : null;
  const project = task?.projectId ? live(student.projects).find((p) => p.id === task.projectId) : null;
  if (!project) return null;
  if (project.pack) return { key: `pack-${project.pack}`, label: findPack(project.pack)?.name ?? "this kind of project" };
  return { key: `theme-${project.theme}`, label: themeFor(project.theme)?.label ?? "this theme" };
}

// For the parent's Needs you: a pack or theme where the child said "Not for me"
// twice since the parent last tapped "Got it". Only shared work counts, so
// nothing the child kept to themselves reaches the parent.
// feelings: { workId: key }; hidden: ids of unshared work.
export function notForMe(student, feelings = {}, hidden = []) {
  const skips = live(student.skippedNudges);
  const groups = new Map();
  for (const work of live(student.reflections)) {
    if (feelings[work.id] !== "not_for_me" || hidden.includes(work.id)) continue;
    const group = groupOf(student, work);
    if (!group) continue;
    const seen = Math.max(0, ...skips.filter((s) => s.key === feelingSeenKey(group.key)).map((s) => stamp(s.date)));
    if (stamp(work.date) <= seen) continue;
    const entry = groups.get(group.key) ?? { ...group, count: 0 };
    entry.count += 1;
    groups.set(group.key, entry);
  }
  return [...groups.values()].filter((g) => g.count >= 2);
}
