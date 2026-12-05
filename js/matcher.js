// The matcher: interest tags in, one pack and one starter out, the rest on a
// shelf. Rules only, no AI. Pure: it reads the student's interest tags and
// nothing else, so a child's gender, residency or school can never change the
// result (tests check this). See docs/SPEC_LIBRARY_PACK.md ("Several strengths").
//
// Result:
//   kind        "pack" | "combined" | "fallback"
//   packId      the pack to start from; starterId the one starter to offer
//   combined    null, or { packIds: [a, b], starterIds: [a, b] } when two
//               strengths are close: offer one project that uses both first
//   shelf       other matching packs, best first: { packId, starterId }. Ideas,
//               not tasks: no deadline, no count
//   matched     the tags that decided it
//   milestones  the starter's milestones, none removed, each with a pace in
//               weeks and an audience. Both are shaped by the parent-only
//               "avoids" answers. Show a child the milestones, never the reason
//   adjustments what changed and why (parent side only)

import packData, { MODES } from "../data/packs.js";
import { live } from "./entries.js";

// How much each question's tag counts. Help-with and avoids do not pick a pack.
export const QUESTION_WEIGHT = { longTime: 3, makes: 3, wantToTry: 2, helpWith: 0, avoids: 0, share: 0, stuck: 0, status: 0, goodAt: 0 };
// The child's own tap outranks the parent's guess.
export const STUDENT_FACTOR = 2;
// A second pack within this share of the first is "close": offer a combined project.
export const CLOSE_RATIO = 0.75;
// Weeks per rung when a pack has no arc for it (about 3 weeks, then 5).
const DEFAULT_RUNG_WEEKS = { try: 3, measure: 5 };
const NO_MATCH_TAGS = ["other", "none"];

const base = (tag) => tag.split(":")[0];

// The mode a tag points at, for the fallback pack.
const MODE_OF = {
  film: "make", "3d": "build", cook: "make", design: "make", write: "make", music: "perform", build: "build", games: "build",
  research: "research", "help:organise": "organise",
  // Areas from the 4-card first questions (PRD A1), for a child whose picks match no pack.
  "area:hands": "build", "area:screens": "make", "area:words": "research", "area:people": "organise", "area:food": "make",
};

function weightOf(interest) {
  return (QUESTION_WEIGHT[interest.question] ?? 0) * (interest.who === "student" ? STUDENT_FACTOR : 1);
}

function usable(student) {
  return live(student.interests ?? []).filter((i) => !NO_MATCH_TAGS.includes(i.tag));
}

function scorePack(pack, interests) {
  let score = 0;
  for (const i of interests) if (pack.triggerTags.includes(base(i.tag))) score += weightOf(i);
  return score;
}

// The starter whose "fits" tags the interests hit most; ties go to data order.
function pickStarter(pack, interests) {
  let best = pack.starters[0];
  let bestScore = -1;
  for (const s of pack.starters) {
    let score = 0;
    for (const i of interests) if (s.fits.includes(i.tag)) score += 1 + weightOf(i);
    if (score > bestScore) { best = s; bestScore = score; }
  }
  return best;
}

function fallbackStarter(fallback, interests) {
  const counts = new Map();
  for (const i of interests) {
    if (i.question === "avoids") continue;
    const mode = i.tag.startsWith("mode:") ? i.tag.slice(5) : MODE_OF[i.tag] ?? MODE_OF[base(i.tag)];
    if (mode) counts.set(mode, (counts.get(mode) ?? 0) + (i.who === "student" ? STUDENT_FACTOR : 1));
  }
  const mode = MODES.map((m) => [m, counts.get(m) ?? 0]).sort((a, b) => b[1] - a[1])[0];
  const chosen = mode[1] > 0 ? mode[0] : MODES[0];
  return fallback.starters.find((s) => s.mode === chosen) ?? fallback.starters[0];
}

// The widest circle the parent is happy with, in words, or null when there is
// no limit (a class or club, or online) or no answer yet.
const CIRCLES = [["share:nobody", "no one yet, just for you"], ["share:family", "family"], ["share:friend", "family or a friend"]];
export function shareCircle(shareTags = []) {
  if (!shareTags.length || shareTags.some((t) => t === "share:group" || t === "share:online")) return null;
  const widest = Math.max(...shareTags.map((t) => CIRCLES.findIndex(([tag]) => tag === t)));
  return widest < 0 ? null : CIRCLES[widest][1];
}

const RUNG_ORDER = { full: 0, light: 1 };

// Rungs 3 to 5 reach outside the family by nature (a clip for someone outside it, a
// screening, teaching another child), so the parent's limit applies to every step in them.
export const SHARING_RUNGS = ["use", "prove", "last"];
export const NOBODY = CIRCLES[0][1];

// Who a step says to show the work to, and whether it is held back. One rule for every step:
// - not a sharing step: no audience.
// - "nobody yet": held. The child keeps it to themselves until the parent says.
// - a limited circle (family, a friend): an early step names the circle; a step in rungs 3 to
//   5 is held, because it needs people beyond it.
// - "avoids showing work" narrows further, and the narrower of the two always wins: the
//   trusted person is chosen from inside the circle.
// - a class or club, online, or no answer: no limit from the parent.
export function audienceFor(step, { avoidTags = [], shareTags = [] } = {}) {
  const outward = SHARING_RUNGS.includes(step.rung);
  if (step.shares !== true && !outward) return { audience: null, held: false };
  const circle = shareCircle(shareTags);
  const shy = avoidTags.includes("avoid:showing")
    ? (step.rung === "try" ? "one trusted person" : "one or two people they trust")
    : null;
  if (circle === NOBODY) return { audience: NOBODY, held: true };
  if (circle) return { audience: shy ? `${shy} (${circle} only)` : circle, held: outward };
  return { audience: shy, held: false };
}

// The starter's milestones with a pace and an audience. Nothing is removed.
// - "avoids showing work": steps that put work in front of people start with one
//   trusted person and widen slowly.
// - "avoids long tasks": about a week or less per milestone.
// - "who they will show" (parent-only): steps that show work stay inside the
//   widest circle the parent named. Nothing goes outside the family without them.
export function shapeMilestones(pack, starter, avoidTags = [], shareTags = []) {
  const longAvoided = avoidTags.includes("avoid:long");
  const rungWeeks = (rung) => {
    const arc = pack.arc?.find((a) => a.rung === rung);
    return arc ? arc.weeks[1] - arc.weeks[0] + 1 : DEFAULT_RUNG_WEEKS[rung] ?? 2;
  };
  return starter.milestones.map((m) => {
    const sameRung = starter.milestones.filter((x) => x.rung === m.rung).length;
    let weeks = Math.max(1, Math.ceil(rungWeeks(m.rung) / sameRung));
    if (longAvoided) weeks = Math.min(weeks, 1);
    return { ...m, weeks, ...audienceFor(m, { avoidTags, shareTags }) };
  });
}

export function matchPacks(student, data = packData) {
  const interests = usable(student);
  const avoidTags = live(student.interests ?? []).filter((i) => i.question === "avoids").map((i) => i.tag);
  const shareTags = live(student.interests ?? []).filter((i) => i.question === "share").map((i) => i.tag);

  const ranked = data.packs
    .map((pack, order) => ({ pack, order, score: scorePack(pack, interests) }))
    .filter((r) => r.score > 0)
    .sort((a, b) =>
      b.score - a.score ||
      (RUNG_ORDER[a.pack.level] ?? 9) - (RUNG_ORDER[b.pack.level] ?? 9) ||
      a.order - b.order);

  if (!ranked.length) {
    // No pack fits and no fallback may be shown (it is not reviewed yet).
    if (!data.fallback) return null;
    const starter = fallbackStarter(data.fallback, interests);
    return {
      kind: "fallback", packId: data.fallback.id, starterId: starter.id, combined: null, shelf: [],
      matched: [], milestones: shapeMilestones(data.fallback, starter, avoidTags, shareTags),
      adjustments: adjustmentsFor(avoidTags),
    };
  }

  const [first, second] = ranked;
  const starter = pickStarter(first.pack, interests);
  const close = second && second.score >= first.score * CLOSE_RATIO;
  const combined = close
    ? { packIds: [first.pack.id, second.pack.id], starterIds: [starter.id, pickStarter(second.pack, interests).id] }
    : null;
  const onShelf = ranked.slice(1).filter((r) => !close || r !== second);
  return {
    kind: combined ? "combined" : "pack",
    packId: first.pack.id,
    starterId: starter.id,
    combined,
    shelf: onShelf.map((r) => ({ packId: r.pack.id, starterId: pickStarter(r.pack, interests).id })),
    matched: [...new Set(interests.filter((i) => ranked.some((r) => r.pack.triggerTags.includes(base(i.tag)))).map((i) => i.tag))].sort(),
    milestones: shapeMilestones(first.pack, starter, avoidTags, shareTags),
    adjustments: adjustmentsFor(avoidTags),
  };
}

function adjustmentsFor(avoidTags) {
  return {
    firstViewer: avoidTags.includes("avoid:showing") ? "one trusted person, then widen slowly" : null,
    weeksPerMilestone: avoidTags.includes("avoid:long") ? "about a week or less" : null,
  };
}
