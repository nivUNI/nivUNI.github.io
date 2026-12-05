// The student's journey through a pack project (film first): what to suggest,
// the five-step strip, and the one next milestone. Pure helpers; nothing here
// touches storage. Milestones are the project's tasks (docs/SPEC_DISCOVERY.md):
//
// - A light milestone is ticked with one tap. The tick is stored as a task
//   with status "done" and domain "milestone", and no reflection.
// - The last milestone of a rung is a real task: the student reflects, and the
//   existing flow claims the rung for a parent to confirm (reflection.js).
// - A milestone's task carries its id in `bankId`, so nothing new is stored.

import packData, { QUIET_WEEKS, STUCK_STEPS } from "../data/packs.js";
import { RUNGS } from "../data/profile.js";
import { createTask, live, upsertEntry } from "./entries.js";
import { setAnswer } from "./interests.js";
import { audienceFor, matchPacks, NOBODY, shapeMilestones } from "./matcher.js";
import { activeProject, createProject, lastActive, pendingClaim, rungsReached } from "./profile.js";
import { RUNG_KEYS } from "./schema.js";
import { currentTerm } from "./terms.js";
import { isAllowed, packChoice } from "./menu.js";

export const MILESTONE_DOMAIN = "milestone";
// Where a child can say they got stuck (F9 in docs/SPEC_DISCOVERY.md).
export const STUCK_CHIPS = [
  { tag: "stuck:idea", label: "Idea" },
  { tag: "stuck:filming", label: "Filming" },
  { tag: "stuck:editing", label: "Editing" },
  { tag: "stuck:sound", label: "Sound" },
  { tag: "stuck:finishing", label: "Finishing" },
  { tag: "stuck:showing", label: "Showing it" },
];
// A pack may name its own chips (3D printing, food); otherwise the film ones.
export const stuckChipsFor = (pack) => pack?.stuckChips ?? STUCK_CHIPS;

// Used when a pack's arc has no title for a rung (light packs, rungs 1 and 2).
const DEFAULT_COPY = {
  try: { title: "Try it", blurb: "Make a first one, small." },
  measure: { title: "See what works", blurb: "Try two versions. Ask a few people." },
  use: { title: "Make it for someone", blurb: "A grown-up helps you set it up." },
  prove: { title: "Show it", blurb: "Let people judge it." },
  last: { title: "Keep it going", blurb: "Do more, or teach someone." },
};

export const findPack = (id, data = packData) =>
  [...data.packs, data.fallback].find((p) => p.id === id) ?? null;
export const findStarter = (pack, id) => pack?.starters.find((s) => s.id === id) ?? null;

const NO_TAG = ["other", "none"];

// True once a parent has tapped something the matcher can use. Until then the
// app has nothing real to suggest, so it keeps its older first steps.
export function hasParentAnswers(student) {
  return live(student.interests).some(
    (i) => i.who === "parent" && !["avoids", "helpWith", "goodAt"].includes(i.question) && !NO_TAG.includes(i.tag),
  );
}

// A starter that shares no tag with `starter`, found by scanning from two
// along the list, so the two choices feel different (not the next in line).
function otherStarter(pack, starter) {
  const at = pack.starters.indexOf(starter);
  const n = pack.starters.length;
  for (let step = 2; step < n + 2; step += 1) {
    const candidate = pack.starters[(at + step) % n];
    if (candidate !== starter && !candidate.fits.some((t) => starter.fits.includes(t))) return candidate;
  }
  return pack.starters.find((s) => s !== starter) ?? null;
}

// Only packs marked `reviewed: true` reach the child (docs/AUDIT.md, finding 4),
// and, with a student, only packs the parent allows on the menu (PRD B1, menu.js).
// A project already going keeps its pack (filmProject reads the full data). The
// fallback is not on the menu: it holds generic starters, not an interest.
export function childPackData(data = packData, student = null) {
  return {
    ...data,
    packs: data.packs.filter((p) => p.reviewed === true && (!student || isAllowed(student, p.id))),
    fallback: data.fallback?.reviewed === true ? data.fallback : null,
  };
}

// What the parent may see suggested: every pack except those set to Hidden.
// Not now packs stay, so the parent can see what fits and change their mind.
export function parentPackData(data = packData, student = null) {
  return { ...data, packs: data.packs.filter((p) => !student || packChoice(student, p.id) !== "hidden") };
}

// What to offer now: the matched pack and starter, and a second starter for
// "Which would you rather make?". Null when no reviewed, allowed pack fits. The
// parent's screens pass reviewedOnly: false, to see the pack they are reviewing
// (Hidden packs stay out).
export function suggestion(student, data = packData, { reviewedOnly = true } = {}) {
  const full = data;
  data = reviewedOnly ? childPackData(data, student) : parentPackData(data, student);
  const result = matchPacks(student, data);
  if (!result) return null;
  // The generic fallback is for a child whose answers fit no pack. When a pack
  // does fit but the parent holds it back (Not now or Hidden), the child gets
  // nothing rather than a stand-in, so the menu is never worked around (PRD B1).
  if (reviewedOnly && result.kind === "fallback" && matchPacks(student, { ...full, fallback: null })) return null;
  const pack = findPack(result.packId, data);
  const starter = findStarter(pack, result.starterId);
  let other = null;
  const second = pack.starters.length > 1 ? otherStarter(pack, starter) : null;
  if (second) other = { pack, starter: second };
  else if (result.shelf[0]) {
    const shelfPack = findPack(result.shelf[0].packId, data);
    other = { pack: shelfPack, starter: findStarter(shelfPack, result.shelf[0].starterId) };
  }
  return { result, pack, starter, other };
}

// "Next up, no rush": other reviewed packs that fit, one starter each, as ideas
// for later (no deadline, no count). Packs the child already has a project in
// are left out, so nothing is offered twice.
export function shelfIdeas(student, data = packData) {
  const shown = childPackData(data, student);
  const result = matchPacks(student, shown);
  if (!result) return [];
  const used = new Set(live(student.projects).map((p) => p.pack).filter(Boolean));
  const picks = [...(result.combined ? [{ packId: result.combined.packIds[1], starterId: result.combined.starterIds[1] }] : []),
    ...result.shelf];
  return picks
    .filter((s) => !used.has(s.packId) && s.packId !== result.packId)
    .map((s) => {
      const pack = findPack(s.packId, shown);
      return { pack, starter: findStarter(pack, s.starterId) };
    })
    .filter((s) => s.pack && s.starter);
}

// The child picks a starter: one tag, said by the student, outranks the
// parent's guess next time the matcher runs.
export function chooseStarter(student, starter, now) {
  return { ...student, interests: setAnswer(student, "makes", [starter.fits[0]], "student", now) };
}

// A project from a starter. The name is the starter's title for now, in plain
// words the child can rename. Does nothing if a project is already going.
export function startProject(student, pack, starter, now) {
  if (activeProject(student)) return student;
  const theme = currentTerm(student)?.theme ?? "own";
  return upsertEntry(student, "projects", createProject({ name: starter.title, theme, pack: pack.id, starter: starter.id }, now));
}

// The pack project that is going now, with its pack and starter, or null.
export function filmProject(student, data = packData) {
  const project = activeProject(student);
  if (!project?.pack) return null;
  const pack = findPack(project.pack, data);
  const starter = findStarter(pack, project.starter);
  return pack && starter ? { project, pack, starter } : null;
}

// The milestones of one rung: the starter's own for rungs 1 and 2, the pack's
// arc steps after that. Pace and audience follow the parent-only "avoids" tags.
function milestonesOf(pack, starter, rung, avoidTags, shareTags) {
  const fromStarter = starter.milestones.some((m) => m.rung === rung);
  if (fromStarter) {
    return shapeMilestones(pack, starter, avoidTags, shareTags).filter((m) => m.rung === rung);
  }
  const arc = pack.arc.find((a) => a.rung === rung);
  const weeks = arc ? arc.weeks[1] - arc.weeks[0] + 1 : 2;
  return (arc?.steps ?? []).map((text, i) => ({
    id: `${pack.id}-arc-${rung}-${i + 1}`, rung, text, weeks: Math.max(1, Math.ceil(weeks / arc.steps.length)),
    ...audienceFor({ rung, text }, { avoidTags, shareTags }),
  }));
}

// The one line a step says about who sees the work, or null. Held steps say so.
export function audienceLine(step) {
  if (!step.audience) return null;
  if (step.held && step.audience === NOBODY) return "On hold: keep this to yourself for now. Your parent says when.";
  if (step.held) return `On hold: for now you can show it to ${step.audience}. Your parent says when to go wider.`;
  return `Show it to ${step.audience}.`;
}

const avoidTagsOf = (student) => live(student.interests).filter((i) => i.question === "avoids").map((i) => i.tag);
const shareTagsOf = (student) => live(student.interests).filter((i) => i.question === "share").map((i) => i.tag);

// The child's latest tap for one question, or null.
const latestOwn = (student, question) => live(student.interests)
  .filter((i) => i.question === question && i.who === "student")
  .sort((a, b) => Date.parse(b.date) - Date.parse(a.date))[0] ?? null;

// The last time the child did something on this project: a tick, a reflection,
// evidence, or the start. Ticks are finished tasks with no reflection.
export function filmActivity(student, project) {
  const ticks = live(student.tasks)
    .filter((t) => t.projectId === project.id && t.status === "done").map((t) => Date.parse(t.updatedAt));
  return Math.max(lastActive(student, project).getTime(), ...ticks);
}

// A small first bit for the next milestone, or null. It comes from where the
// child said it got hard (F9), or from "make it smaller" (F11), and goes away
// once they finish a step after saying it.
export function smallerStep(student, found) {
  const since = filmActivity(student, found.project);
  const stuck = latestOwn(student, "stuck");
  if (stuck && Date.parse(stuck.date) > since && STUCK_STEPS[stuck.tag]) {
    return { tag: stuck.tag, text: STUCK_STEPS[stuck.tag], kind: "stuck" };
  }
  const status = latestOwn(student, "status");
  if (status?.tag === "status:smaller" && Date.parse(status.date) > since) {
    return { tag: status.tag, text: "Do just ten seconds of it. That counts.", kind: "status" };
  }
  return null;
}

// F11: six weeks with no work, and not asked in that time. True means ask once.
export function filmQuiet(student, found, now = new Date()) {
  const asked = latestOwn(student, "status");
  const last = Math.max(filmActivity(student, found.project), asked ? Date.parse(asked.date) : 0);
  return now.getTime() - last >= QUIET_WEEKS * 7 * 24 * 60 * 60 * 1000;
}

// The strip: five rungs, each done, waiting for a parent, current or locked,
// and the milestones inside each. `current` is the one thing to do next.
export function journey(student, found) {
  const { project, pack, starter } = found;
  const tasks = live(student.tasks).filter((t) => t.projectId === project.id);
  const taskFor = (id) => tasks.find((t) => t.bankId === id) ?? null;
  const reached = rungsReached(student, project.id);
  const waiting = pendingClaim(student, project.id);
  const avoid = avoidTagsOf(student);
  const share = shareTagsOf(student);
  let current = null;

  const rungs = RUNG_KEYS.map((key, i) => {
    const arc = pack.arc.find((a) => a.rung === key);
    const copy = { ...DEFAULT_COPY[key], ...(arc?.title ? { title: arc.title, blurb: arc.blurb } : {}) };
    const state = i < reached ? "done" : i === reached ? (waiting?.rung === key ? "waiting" : "current") : "locked";
    const list = milestonesOf(pack, starter, key, avoid, share);
    let open = true;
    const milestones = list.map((m, j) => {
      const task = taskFor(m.id);
      const last = j === list.length - 1;
      let mState = "later";
      if (state === "done" || task?.status === "done") mState = "done";
      else if (state === "current") {
        if (task?.status === "assigned") mState = "doing";
        else if (open) mState = "next";
        // A light step waits for the ones before it; the last waits for all of them.
      }
      if (mState !== "done" && state === "current") open = false;
      const entry = { ...m, state: mState, kind: last ? "reflect" : "tick", taskId: task?.id ?? null };
      if (!current && state === "current" && (mState === "next" || mState === "doing")) {
        current = { rung: key, milestone: entry, smaller: smallerStep(student, found) };
      }
      return entry;
    });
    const doneCount = milestones.filter((m) => m.state === "done").length;
    return {
      key, index: i, title: copy.title, blurb: copy.blurb, weeks: arc?.weeks ?? null, state, milestones,
      doneCount, rungLabel: RUNGS[i].label,
    };
  });
  return { project, pack, starter, rungs, current, reached, waiting };
}

// One tap on a light milestone: stored as a finished task, no reflection.
export function tickMilestone(student, found, milestoneId, now) {
  const trip = journey(student, found);
  const hit = trip.current;
  if (!hit || hit.milestone.id !== milestoneId || hit.milestone.kind !== "tick") return student;
  const task = createTask({
    projectId: found.project.id, rung: hit.rung, title: hit.milestone.text.slice(0, 200),
    domain: MILESTONE_DOMAIN, bankId: milestoneId, status: "done", updatedAt: now,
  });
  return upsertEntry(student, "tasks", task);
}

// The last milestone of a rung becomes the task on Today, with its reflection.
export function beginReflection(student, found, milestoneId, now) {
  const trip = journey(student, found);
  const hit = trip.current;
  if (!hit || hit.milestone.id !== milestoneId || hit.milestone.kind !== "reflect" || hit.milestone.taskId) return student;
  const task = createTask({
    projectId: found.project.id, rung: hit.rung, title: hit.milestone.text.slice(0, 200),
    prompt: "When you have done it, say what you did.",
    bankId: milestoneId, status: "assigned", updatedAt: now,
  });
  return upsertEntry(student, "tasks", task);
}

// "Stuck? Where?" The tag is the child's own and is kept with their other taps.
// Tapping again starts a fresh record, so the date says when they last felt stuck.
export function saveStuck(student, tag, now) {
  const cleared = { ...student, interests: setAnswer(student, "stuck", [], "student", now) };
  return { ...cleared, interests: setAnswer(cleared, "stuck", [tag], "student", now) };
}

// They did the small bit: the chip clears and the step is the whole step again.
export function finishSmallBit(student, now) {
  return { ...student, interests: setAnswer(student, "stuck", [], "student", now) };
}

// F11: keep going, make it smaller, or try something else. One tap, the child's own.
export function saveStatus(student, tag, now) {
  return { ...student, interests: setAnswer(student, "status", [tag], "student", now) };
}
