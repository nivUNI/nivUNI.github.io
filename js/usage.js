// Pilot measures (docs/AUDIT.md, finding 6), with nothing sent anywhere.
//
// The only new things kept are which days the app was open on each side, and
// which days each look-ahead page was on screen, per student, in this device's
// settings. Everything else in the summary is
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

// The look-ahead pages, the pilot's second question ("what universities look
// for"). The key is the page's tab panel id without "-panel" (js/dom.js tabs).
export const LOOK_PAGES = [
  { key: "student-more-universities", side: "student", label: "Universities" },
  { key: "student-more-path", side: "student", label: "My path" },
  { key: "parent-planning-plan", side: "parent", label: "Year plan" },
  { key: "parent-planning-universities", side: "parent", label: "Universities" },
  { key: "parent-planning-guide", side: "parent", label: "Guide" },
];

// The look days after noting that a page was on screen today. Same object back
// when nothing changes. lookDays: { [studentId]: { [pageKey]: ["YYYY-MM-DD"] } }.
export function noteLook(lookDays, studentId, page, now = new Date()) {
  if (!studentId || !LOOK_PAGES.some((p) => p.key === page)) return lookDays;
  const today = dayKey(now);
  const mine = lookDays[studentId] ?? {};
  if ((mine[page] ?? []).includes(today)) return lookDays;
  const days = [...(mine[page] ?? []), today].sort().slice(-MAX_DAYS);
  return { ...lookDays, [studentId]: { ...mine, [page]: days } };
}

const inWeek = (time, start) => time >= start.getTime() && time < start.getTime() + 7 * DAY_MS;
const at = (iso) => Date.parse(iso) || 0;

// One row per week from the first day the app was used for this student.
export function weeklyCounts(student, openDays, now = new Date(), lookDays = {}) {
  const mine = openDays[student.id] ?? { student: [], parent: [] };
  const looked = lookDays[student.id] ?? {};
  const firstDay = [...(mine.student ?? []), ...(mine.parent ?? [])].sort()[0] ?? dayKey(now);
  const first = dayStart(firstDay);
  const stuck = student.interests.filter((i) => i.question === "stuck");
  const ticked = live(student.tasks).filter((t) => t.domain === MILESTONE_DOMAIN && t.status === "done");
  const confirmed = live(student.profileEvents).filter((e) => e.by === "student" && e.confirmed);
  const weeks = [];
  for (let start = first; start.getTime() <= now.getTime(); start = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 7)) {
    const count = (list) => (list ?? []).filter((d) => inWeek(dayStart(d).getTime(), start)).length;
    const days = (side) => count(mine[side]);
    weeks.push({
      start,
      end: new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6),
      childDays: days("student"),
      parentDays: days("parent"),
      stepsTicked: ticked.filter((t) => inWeek(at(t.updatedAt), start)).length,
      workSubmitted: live(student.reflections).filter((r) => inWeek(at(r.date), start)).length,
      stuckTaps: stuck.filter((i) => inWeek(at(i.date), start)).length,
      confirmed: confirmed.filter((e) => inWeek(at(e.updatedAt), start)).length,
      // Days each look-ahead page was on screen this week.
      looks: Object.fromEntries(LOOK_PAGES.map((p) => [p.key, count(looked[p.key])])),
    });
  }
  return weeks;
}

const shortDate = (d) => d.toLocaleDateString("en-GB", { day: "numeric", month: "short" });

// One line per side: "Universities 1, My path 0".
const lookLine = (week, side) =>
  LOOK_PAGES.filter((p) => p.side === side).map((p) => `${p.label} ${week.looks[p.key]}`).join(", ");

export function summaryText(student, openDays, { now = new Date(), appVersion = "", note = "", lookDays = {} } = {}) {
  const weeks = weeklyCounts(student, openDays, now, lookDays);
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
      `- Days the child looked ahead: ${lookLine(w, "student")}`,
      `- Days the parent looked ahead: ${lookLine(w, "parent")}`,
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
