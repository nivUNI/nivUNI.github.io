// The parent's menu (docs/PRD.md B1, 5 Dec 2026): for each pack (film, 3D, food
// and the rest), Allowed, Not now or Hidden. The parent chooses the menu; the
// child chooses from it. Pure helpers; nothing here touches storage.
//
// - Allowed: the child may see the pack (once the app team has also reviewed it).
// - Not now: the child doesn't see it; the parent still does, marked "You set this
//   to Not now", so they can change their mind (PRD §8 Q2).
// - Hidden: nobody sees it in suggestions; it stays on the menu so it can be changed.
//
// A pack the parent hasn't chosen for follows the default: Not now for a child in
// Year 9 or below (or with no school year set), so a parent never has to take
// away something the child already saw (PRD §8 Q1). Allowed from Year 10; PRD H1
// later loosens this by age.

import packData from "../data/packs.js";
import { currentSchoolYear } from "./branch.js";
import { live, upsertEntry } from "./entries.js";
import { newId, nowIso, PACK_CHOICES } from "./schema.js";

export const CHOICE_LABELS = { allowed: "Allowed", not_now: "Not now", hidden: "Hidden" };
// The last school year in which a pack starts as Not now.
export const NOT_NOW_UNTIL_YEAR = 9;

export function defaultChoice(student, date = new Date()) {
  const year = currentSchoolYear(student, date);
  return year === null || year <= NOT_NOW_UNTIL_YEAR ? "not_now" : "allowed";
}

const recordFor = (student, packId) =>
  live(student.packChoices ?? []).filter((c) => c.packId === packId)
    .sort((a, b) => Date.parse(b.updatedAt ?? b.date) - Date.parse(a.updatedAt ?? a.date))[0] ?? null;

// The choice in force for one pack, and whether the parent made it.
export function packChoice(student, packId, date = new Date()) {
  const record = recordFor(student, packId);
  return record ? record.choice : defaultChoice(student, date);
}
export const hasChosen = (student, packId) => Boolean(recordFor(student, packId));
export const isAllowed = (student, packId) => packChoice(student, packId) === "allowed";

// The student after the parent sets one pack. A project going in a pack that is
// no longer allowed is paused, never deleted (PRD B1); Needs you then asks the
// parent to talk to the child (heldProjects).
export function setPackChoice(student, packId, choice, now = nowIso()) {
  if (!PACK_CHOICES.includes(choice)) throw new Error(`Unknown menu choice: ${choice}.`);
  const record = recordFor(student, packId);
  let next = record?.choice === choice
    ? student
    : upsertEntry(student, "packChoices", { id: record?.id ?? newId("pc"), date: now, packId, choice });
  if (choice !== "allowed") {
    next = {
      ...next,
      projects: next.projects.map((p) => (!p.deletedAt && p.pack === packId && p.status === "going"
        ? { ...p, status: "paused", updatedAt: now } : p)),
    };
  }
  return next;
}

// Every pack on the menu, in library order, with its choice for this child.
export function menuPacks(student, data = packData) {
  return data.packs.map((pack) => ({
    pack, choice: packChoice(student, pack.id), chosen: hasChosen(student, pack.id), reviewed: pack.reviewed === true,
  }));
}

// Allow every pack at once ("Show everything").
export function allowAll(student, data = packData, now = nowIso()) {
  return data.packs.reduce((next, pack) => setPackChoice(next, pack.id, "allowed", now), student);
}

// Paused projects in packs the parent has taken off the menu: a prompt to talk.
export function heldProjects(student) {
  return live(student.projects).filter((p) => p.pack && p.status === "paused" && !isAllowed(student, p.pack));
}

// PRD A4, the mismatch signal: the child keeps skipping or stopping ideas from
// one pack the parent's answers suggested. Counted per pack since the parent last
// said "Got it" to the line:
// - "Skip for now" on a suggestion, stored as a skippedNudges record keyed
//   `idea:<packId>`;
// - a project in that pack paused or stopped while the pack is Allowed (a pause
//   made by the menu itself is the parent's doing, not the child's).
export const MISMATCH_AT = 2;
export const ideaSkipKey = (packId) => `idea:${packId}`;
export const mismatchSeenKey = (packId) => `mismatch:${packId}`;

const stamp = (iso) => Date.parse(iso) || 0;

export function mismatches(student, data = packData) {
  const skips = live(student.skippedNudges);
  return data.packs.map((pack) => {
    const seen = Math.max(0, ...skips.filter((s) => s.key === mismatchSeenKey(pack.id)).map((s) => stamp(s.date)));
    const skipped = skips.filter((s) => s.key === ideaSkipKey(pack.id) && stamp(s.date) > seen).length;
    const dropped = isAllowed(student, pack.id)
      ? live(student.projects).filter((p) => p.pack === pack.id && ["paused", "stopped"].includes(p.status) &&
        stamp(p.updatedAt ?? p.date) > seen).length
      : 0;
    return { pack, count: skipped + dropped };
  }).filter((m) => m.count >= MISMATCH_AT);
}
