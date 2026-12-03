// Pilot measures (docs/AUDIT.md, finding 6), with nothing sent anywhere.
//
// The only new thing kept is which days the app was open on each side, per
// student, in this device's settings. Everything else in the summary is
// counted from records the app already keeps: steps ticked, work submitted,
// "stuck" taps and steps a parent confirmed. The summary holds counts only:
// no names, answers or recordings. The parent chooses whether to share it.

import { live } from "./entries.js";
import { MILESTONE_DOMAIN } from "./film.js";
import { currentSchoolYear } from "./branch.js";

export const MAX_DAYS = 400;
export const SIDES = ["student", "parent"];
const DAY_MS = 24 * 60 * 60 * 1000;

const pad = (n) => String(n).padStart(2, "0");
// The local calendar day, so a day matches the family's own clock.
export const dayKey = (date) => `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
const dayStart = (key) => {
  const [y, m, d] = key.split("-").map(Number);
  return new Date(y, m - 1, d);
};

// The open days after noting today. Returns the same object when today is
// already there, so callers can skip saving.
export function noteOpen(openDays, studentId, side, now = new Date()) {
  if (!studentId || !SIDES.includes(side)) return openDays;
  const today = dayKey(now);
  const mine = openDays[studentId] ?? { student: [], parent: [] };
  if ((mine[side] ?? []).includes(today)) return openDays;
  const days = [...(mine[side] ?? []), today].sort().slice(-MAX_DAYS);
  return { ...openDays, [studentId]: { student: [], parent: [], ...mine, [side]: days } };
}

const inWeek = (time, start) => time >= start.getTime() && time < start.getTime() + 7 * DAY_MS;
const at = (iso) => Date.parse(iso) || 0;

// One row per week from the first day the app was used for this student.
export function weeklyCounts(student, openDays, now = new Date()) {
  const mine = openDays[student.id] ?? { student: [], parent: [] };
  const firstDay = [...(mine.student ?? []), ...(mine.parent ?? [])].sort()[0] ?? dayKey(now);
  const first = dayStart(firstDay);
  const stuck = student.interests.filter((i) => i.question === "stuck");
  const ticked = live(student.tasks).filter((t) => t.domain === MILESTONE_DOMAIN && t.status === "done");
  const confirmed = live(student.profileEvents).filter((e) => e.by === "student" && e.confirmed);
  const weeks = [];
  for (let start = first; start.getTime() <= now.getTime(); start = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 7)) {
    const days = (side) => (mine[side] ?? []).filter((d) => inWeek(dayStart(d).getTime(), start)).length;
    weeks.push({
      start,
      end: new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6),
      childDays: days("student"),
      parentDays: days("parent"),
      stepsTicked: ticked.filter((t) => inWeek(at(t.updatedAt), start)).length,
      workSubmitted: live(student.reflections).filter((r) => inWeek(at(r.date), start)).length,
      stuckTaps: stuck.filter((i) => inWeek(at(i.date), start)).length,
      confirmed: confirmed.filter((e) => inWeek(at(e.updatedAt), start)).length,
    });
  }
  return weeks;
}

const shortDate = (d) => d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });

export function summaryText(student, openDays, { now = new Date(), appVersion = "", note = "" } = {}) {
  const weeks = weeklyCounts(student, openDays, now);
  const year = currentSchoolYear(student, now);
  const waiting = live(student.profileEvents).filter((e) => !e.confirmed).length;
  const lines = [
    "NivUNI pilot summary",
    [appVersion && `App ${appVersion}`, year && `Year ${year}`,
      `${shortDate(weeks[0].start)} to ${shortDate(now)} ${now.getFullYear()}`].filter(Boolean).join(" · "),
    "",
  ];
  weeks.forEach((w, i) => {
    lines.push(
      `Week ${i + 1} (${shortDate(w.start)} to ${shortDate(w.end)})`,
      `- Days opened on the child's side: ${w.childDays}`,
      `- Days opened on the parent's side: ${w.parentDays}`,
      `- Film steps ticked: ${w.stepsTicked}`,
      `- Work submitted: ${w.workSubmitted}`,
      `- "Stuck" taps: ${w.stuckTaps}`,
      `- Steps a parent confirmed: ${w.confirmed}`,
      "",
    );
  });
  lines.push(`Waiting for a parent to confirm now: ${waiting}`);
  const words = note.trim();
  if (words) lines.push("", "Parent's note:", words);
  lines.push("",
    "Counts only: no names, answers or recordings. A day on the child's side means the app showed the child's " +
    "screens that day; it cannot tell who opened it or whether anyone reminded them.");
  return lines.join("\n");
}
