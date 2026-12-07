// The student's profile: projects, the rungs they reach, the evidence for each
// part of the profile, and the one nudge to show next. Pure helpers only;
// nothing here touches storage.

import {
  EVIDENCE_KINDS as EVIDENCE_TEXT, GAP_NUDGES, PART_IDEAS, PROFILE_PARTS, PROFILE_RULES, RUNGS, THEME_EXAMPLES,
} from "../data/profile.js";
import { createTask, live } from "./entries.js";
import { newId, nowIso, RUNG_KEYS } from "./schema.js";

const DAY_MS = 24 * 60 * 60 * 1000;
const WEEK_MS = 7 * DAY_MS;
const time = (iso) => Date.parse(iso);
const newestFirst = (a, b) => time(b.date) - time(a.date) || a.id.localeCompare(b.id);

export const rungFor = (key) => RUNGS.find((r) => r.key === key) ?? RUNGS[0];
export const rungIndex = (key) => RUNG_KEYS.indexOf(key);

// ---- Projects ----

export function createProject({ name, theme, subject, pack = null, starter = null }, now = nowIso()) {
  return {
    id: newId("proj"),
    date: now,
    name: String(name ?? "").trim().slice(0, 200),
    theme,
    subject: String(subject ?? "").trim().slice(0, 200),
    status: "going",
    pack: pack || null,
    starter: starter || null,
    updatedAt: now,
    deletedAt: null,
  };
}

export function projects(student) {
  return live(student.projects).sort(newestFirst);
}

// The newest project still going, or null.
export function activeProject(student) {
  return projects(student).find((p) => p.status === "going") ?? null;
}

// One active project at a time (docs/SPEC_LIBRARY_PACK.md): the projects list
// after setting one project's status. Making one "going" pauses any other
// that is going, so it waits on the shelf instead of being lost.
export function withStatus(student, projectId, status, now = nowIso()) {
  return student.projects.map((p) => {
    if (p.deletedAt) return p;
    if (p.id === projectId) return { ...p, status, updatedAt: now };
    if (status === "going" && p.status === "going") return { ...p, status: "paused", updatedAt: now };
    return p;
  });
}

// The shelf: projects paused or stopped, newest first. Stopping is fine; a
// stopped project waits here, not on a "failed" list.
export function shelfProjects(student) {
  return projects(student).filter((p) => p.status !== "going");
}

export function projectById(student, id) {
  return live(student.projects).find((p) => p.id === id) ?? null;
}

function projectEvents(student, projectId) {
  return live(student.profileEvents).filter((e) => e.projectId === projectId);
}

// How many rungs are confirmed: 0 before "Try", 5 once "Last" is confirmed.
export function rungsReached(student, projectId) {
  const indexes = projectEvents(student, projectId)
    .filter((e) => e.kind === "rung" && e.confirmed)
    .map((e) => rungIndex(e.rung));
  return indexes.length ? Math.max(...indexes) + 1 : 0;
}

// A rung the student says they reached, waiting for a parent to confirm.
export function pendingClaim(student, projectId) {
  return projectEvents(student, projectId).find((e) => e.kind === "rung" && !e.confirmed) ?? null;
}

// Dates of everything done on a project: its start, evidence, and reflections
// submitted for its tasks.
function activityDates(student, project) {
  const taskIds = new Set(live(student.tasks).filter((t) => t.projectId === project.id).map((t) => t.id));
  return [
    time(project.date),
    ...projectEvents(student, project.id).map((e) => time(e.date)),
    ...live(student.reflections).filter((r) => r.taskId && taskIds.has(r.taskId)).map((r) => time(r.date)),
  ];
}

export function lastActive(student, project) {
  return new Date(Math.max(...activityDates(student, project)));
}

// Weeks between the start and the last piece of work: how long it was kept going.
export function weeksKeptGoing(student, project) {
  return Math.max(0, Math.floor((lastActive(student, project) - time(project.date)) / WEEK_MS));
}

// Weeks since the project started.
export function weeksSinceStart(project, now = new Date()) {
  return Math.max(0, Math.floor((now.getTime() - time(project.date)) / WEEK_MS));
}

// ---- Evidence ----

export function createEvidence(fields, now = nowIso()) {
  return {
    id: newId("ev"),
    date: now,
    projectId: null,
    kind: "beyond",
    rung: null,
    text: "",
    who: "",
    by: "parent",
    // A parent's own entry needs no second confirmation.
    confirmed: fields.by !== "student",
    updatedAt: now,
    deletedAt: null,
    ...fields,
  };
}

// The student says they reached the next rung. Waits for a parent to confirm.
export function claimRung(project, rung, text, now = nowIso()) {
  return createEvidence({ projectId: project.id, kind: "rung", rung, text, by: "student", confirmed: false }, now);
}

export function confirm(event, now = nowIso()) {
  return { ...event, confirmed: true, updatedAt: now };
}

// Submitting a reflection for a stretch task claims that task's rung, unless it
// is already confirmed or waiting. Returns the claim or null.
export function claimFromReflection(student, reflection) {
  const task = live(student.tasks).find((t) => t.id === reflection.taskId);
  if (!task?.projectId || !task.rung) return null;
  const project = projectById(student, task.projectId);
  if (!project) return null;
  if (pendingClaim(student, project.id)) return null;
  if (rungsReached(student, project.id) > rungIndex(task.rung)) return null;
  return claimRung(project, task.rung, reflection.q1, reflection.date);
}

const evidenceKindLabel = (key) => EVIDENCE_TEXT.find((k) => k.key === key)?.label ?? key;

function eventLine(student, event) {
  const project = event.projectId ? projectById(student, event.projectId) : null;
  const where = project ? `${project.name}: ` : "";
  const who = event.who ? ` (${event.who})` : "";
  const what = event.kind === "rung" ? `reached ${rungFor(event.rung).label}. ` : "";
  return `${where}${what}${event.text}${who}`.trim();
}

// Each part of the profile with its evidence, newest first. Only confirmed
// evidence counts.
export function profileParts(student, rules = PROFILE_RULES) {
  const confirmed = live(student.profileEvents).filter((e) => e.confirmed);
  const item = (date, text) => ({ date: typeof date === "string" ? date : date.toISOString(), text });
  const fromEvents = (test) => confirmed.filter(test).map((e) => item(e.date, eventLine(student, e)));
  const evidence = {
    depth: projects(student)
      .filter((p) => weeksKeptGoing(student, p) >= rules.depthWeeks)
      .map((p) => {
        const reached = rungsReached(student, p.id);
        const rung = reached ? `, reached ${RUNGS[reached - 1].label}` : "";
        return item(lastActive(student, p), `${p.name}: kept going for ${weeksKeptGoing(student, p)} weeks${rung}`);
      }),
    beyond: fromEvents((e) => e.kind === "beyond"),
    impact: fromEvents((e) => e.kind === "duty" ||
      (e.kind === "rung" && rungIndex(e.rung) >= rungIndex("use") && e.rung !== "prove")),
    proof: fromEvents((e) => e.kind === "proof" || (e.kind === "rung" && e.rung === "prove")),
    voice: live(student.reflections)
      .filter((r) => r.audioRef)
      .map((r) => item(r.date, `Recording: ${r.taskTitle || "Reflection"}`)),
    teacher: fromEvents((e) => e.kind === "teacher"),
  };
  return PROFILE_PARTS.map((part) => ({
    ...part,
    evidence: evidence[part.key].sort((a, b) => time(b.date) - time(a.date)),
  }));
}

// Which step of a project first fills a part (see profileParts above).
const PART_RUNG = { impact: "use", proof: "prove" };

// The part a nudge builds, so the student's map can light it. Steps before Use
// build depth (keeping a project going); "start" builds no part yet.
const NUDGE_PART = { quiet: "depth", voice: "voice", teacher: "teacher", beyond: "beyond" };
export function nudgePart(nudge) {
  if (!nudge) return null;
  if (nudge.kind === "rung") {
    return Object.keys(PART_RUNG).find((part) => PART_RUNG[part] === nudge.rung) ?? "depth";
  }
  return NUDGE_PART[nudge.kind] ?? null;
}

// For a part with nothing in it yet: how the project now going is on its way
// to filling it, in words. No dot is ever given before the work is done (and,
// for steps, confirmed). Null when there is no project going or nothing to say.
export function partOnItsWay(student, partKey, rules = PROFILE_RULES) {
  const project = activeProject(student);
  if (!project) return null;
  if (partKey === "depth") {
    const weeks = weeksKeptGoing(student, project);
    return `On its way: ${project.name}, kept going ${weeks} ${weeks === 1 ? "week" : "weeks"} so far. ` +
      `About ${rules.depthWeeks} weeks counts as depth.`;
  }
  const at = PART_RUNG[partKey];
  if (!at || rungsReached(student, project.id) > rungIndex(at)) return null;
  return `${project.name} fills this at the ${rungFor(at).label} step (step ${rungIndex(at) + 1} of ${RUNGS.length}).`;
}

// ---- The next nudge ----

function skippedKeys(student, now, rules) {
  const since = now.getTime() - rules.skipDays * DAY_MS;
  return new Set(live(student.skippedNudges).filter((s) => time(s.date) >= since).map((s) => s.key));
}

export function createSkip(key, now = nowIso()) {
  return { id: newId("skip"), date: now, key, updatedAt: now, deletedAt: null };
}

const gap = (key, kind, project, extra = {}) => ({
  key,
  kind,
  projectId: project?.id ?? null,
  ...GAP_NUDGES[kind],
  ...extra,
});

// Every nudge that applies now, most useful first.
export function candidateNudges(student, now = new Date(), rules = PROFILE_RULES) {
  const project = activeProject(student);
  if (!project) return [gap("start", "start", null)];
  const list = [];
  const ageWeeks = weeksSinceStart(project, now);
  const since = (days) => now.getTime() - days * DAY_MS;

  if (now - lastActive(student, project) >= rules.quietDays * DAY_MS) {
    list.push(gap(`quiet:${project.id}`, "quiet", project));
  }
  const recorded = live(student.reflections).some((r) => r.audioRef && time(r.date) >= since(rules.voiceDays));
  if (ageWeeks >= 2 && !recorded) list.push(gap("voice", "voice", project));

  const events = projectEvents(student, project.id).filter((e) => e.confirmed);
  const teacherSeen = events.some((e) => e.kind === "teacher" && time(e.date) >= since(rules.teacherDays));
  if (ageWeeks >= rules.teacherAfterWeeks && !teacherSeen) list.push(gap(`teacher:${project.id}`, "teacher", project));
  if (ageWeeks >= rules.beyondAfterWeeks && !events.some((e) => e.kind === "beyond")) {
    list.push(gap(`beyond:${project.id}`, "beyond", project));
  }

  const reached = rungsReached(student, project.id);
  if (reached < RUNGS.length && !pendingClaim(student, project.id)) {
    const rung = RUNGS[reached];
    const example = THEME_EXAMPLES[project.theme]?.[rung.key] ?? THEME_EXAMPLES.own[rung.key];
    rung.child.forEach((question, i) => {
      list.push({
        key: `rung:${project.id}:${rung.key}:${i}`,
        kind: "rung",
        projectId: project.id,
        rung: rung.key,
        child: question,
        example,
        parent: rung.parent,
      });
    });
  }
  return list;
}

// The one nudge to show, or null when every nudge was put off or none applies.
export function nextNudge(student, now = new Date(), rules = PROFILE_RULES) {
  const skipped = skippedKeys(student, now, rules);
  return candidateNudges(student, now, rules).find((n) => !skipped.has(n.key)) ?? null;
}

// A task for the project's next rung, for the parent to edit and set.
export function stretchTask(student, project) {
  const reached = rungsReached(student, project.id);
  const rung = RUNGS[Math.min(reached, RUNGS.length - 1)];
  const example = THEME_EXAMPLES[project.theme]?.[rung.key] ?? THEME_EXAMPLES.own[rung.key];
  return createTask({
    projectId: project.id,
    rung: rung.key,
    title: `${project.name}: ${rung.label}`.slice(0, 200),
    prompt: `${rung.stretch} ${rung.child[0]}\n\nFor example: ${example}`,
  });
}

// ---- This term and the profile ----

// How the current term plan ties to the profile: the project that carries its
// theme (or null), and how much evidence each part gained since the term began.
export function termLink(student, term) {
  if (!term) return null;
  const going = projects(student).filter((p) => p.status === "going");
  const project = going.find((p) => p.theme === term.theme) ?? null;
  const since = time(term.date);
  const thisTerm = Object.fromEntries(profileParts(student).map((part) => [
    part.key,
    part.evidence.filter((e) => time(e.date) >= since).length,
  ]));
  return { project, thisTerm };
}

// A project started from the term plan: it is named in the child's own words
// (what they said they will try), and takes the term's theme. The theme's
// idea sentence is never used as a name.
export function projectFromTerm(term, now = nowIso()) {
  return createProject({ name: term.experiments[0]?.trim() || "My project", theme: term.theme }, now);
}

// ---- Quick ideas in each part ----

// One or two ideas for a part under a theme, each with the rung it climbs.
export function partIdeas(partKey, themeKey) {
  const plan = PART_IDEAS[partKey];
  if (!plan) return [];
  const examples = THEME_EXAMPLES[themeKey] ?? THEME_EXAMPLES.own;
  const then = plan.then ? GAP_NUDGES[plan.then].child : "";
  return plan.rungs.map((rung) => ({ rung, text: examples[rung], then }));
}

// A task from an idea. It joins the going project with the same theme, if
// there is one, so finishing it can climb that project's rung.
export function taskFromIdea(student, { themeKey, themeLabel, partLabel, idea }) {
  const project = projects(student).find((p) => p.status === "going" && p.theme === themeKey) ?? null;
  return createTask({
    title: `${themeLabel}: ${partLabel}`.slice(0, 200),
    prompt: idea.then ? `${idea.text}\n\n${idea.then}` : idea.text,
    projectId: project?.id ?? null,
    rung: project ? idea.rung : null,
  });
}
