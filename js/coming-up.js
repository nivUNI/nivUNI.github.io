// The parent's "Coming up" list: the next steps and dates for one student,
// built from the data files and the student's profile. Nothing here is stored
// except which steps were ticked (the student's doneSteps entries).

import { DECISIONS } from "../data/decisions.js";
import { GUIDE_YEARS } from "../data/parent-guide.js";
import { ACADEMIC_YEAR_START_MONTH, currentSchoolYear, deriveBranch, startYearOfSchoolYear } from "./branch.js";
import { buildRoadmap, AFTER_SCHOOL, schoolYearLabel } from "./roadmap.js";
import { live } from "./entries.js";
import { nowIso } from "./schema.js";

const decisionByItem = new Map(DECISIONS.map((d) => [d.item, d]));

// Calendar year in which a month of a school year falls.
const yearOfMonth = (start, month) => (month >= ACADEMIC_YEAR_START_MONTH ? start : start + 1);

// First and last day of the window in which a step falls, or null when the
// profile does not give enough to date it (no school year or birth month).
export function stepWindow(when, student) {
  if (when.schoolYear !== undefined) {
    const start = startYearOfSchoolYear(student, when.schoolYear);
    if (start === null) return null;
    if (!when.months?.length) {
      return {
        start: new Date(start, ACADEMIC_YEAR_START_MONTH - 1, 1),
        end: new Date(start + 1, ACADEMIC_YEAR_START_MONTH - 1, 0),
        wholeYear: true,
      };
    }
    const first = when.months[0];
    const last = when.months.at(-1);
    return {
      start: new Date(yearOfMonth(start, first), first - 1, 1),
      end: new Date(yearOfMonth(start, last), last, 0),
      wholeYear: false,
    };
  }
  if (when.ageMonths !== undefined) {
    if (!student.birthMonth) return null;
    const [y, m] = student.birthMonth.split("-").map(Number);
    return {
      start: new Date(y, m - 1 + when.ageMonths, 1),
      end: new Date(y, m + when.ageMonths, 0),
      wholeYear: false,
    };
  }
  return null;
}

// The school year a step belongs to, for ordering when it cannot be dated.
function yearOf(when) {
  if (when.schoolYear !== undefined) return when.schoolYear;
  if (when.typicalYear !== undefined) return when.typicalYear;
  return 99;
}

function roadmapSteps(student, today) {
  const rows = buildRoadmap(student, today).groups
    .filter((g) => g.key !== AFTER_SCHOOL)
    .flatMap((g) => g.rows);
  return rows
    .filter((row) => row.action || decisionByItem.has(row.id))
    .map((row) => {
      const decision = decisionByItem.get(row.id);
      return {
        id: row.id,
        title: decision?.heading ?? row.title,
        detail: row.detail,
        kind: decision?.kind ?? "date",
        when: row.when,
        timing: row.timing,
        order: row.order,
        status: row.status,
        lastVerified: row.lastVerified,
        source: row.source,
      };
    });
}

function guideSteps(student) {
  const ns = deriveBranch(student) === "ns";
  return GUIDE_YEARS.flatMap((year) =>
    year.lines
      .filter((line) => line.step)
      .filter((line) => !line.ns || ns)
      .filter((line) => !line.region || student.targetRegions.includes(line.region))
      .map((line) => {
        const when = { schoolYear: year.year, ...(line.months ? { months: line.months } : {}) };
        return {
          id: line.step,
          title: line.text,
          detail: line.who === "Together" ? "Something to do with your child." : "",
          kind: "advice",
          when,
          timing: `Year ${year.year}`,
          order: line.months ? (line.months[0] - ACADEMIC_YEAR_START_MONTH + 12) % 12 : 0,
          status: "advice",
          lastVerified: null,
          source: "Parent guide",
        };
      }),
  );
}

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
const monthText = (d) => `${MONTHS[d.getMonth()]} ${d.getFullYear()}`;

// How the timing reads in the list.
function timingText(step, window, currentYear) {
  if (!window) return step.timing;
  if (window.wholeYear) {
    const year = step.when.schoolYear;
    const label = schoolYearLabel(window.start.getFullYear());
    return year === currentYear ? `This school year (Year ${year})` : `During Year ${year} (${label})`;
  }
  const first = monthText(window.start);
  const last = monthText(window.end);
  return first === last ? first : `${first} – ${last}`;
}

// Every step that applies to this student, with whether it is done, open or
// already past. Steps are sorted by date, or by school year when undated.
export function buildComingUp(student, today = new Date()) {
  const done = new Map(live(student.doneSteps).map((e) => [e.id, e.date]));
  const currentYear = currentSchoolYear(student, today);
  const startOfToday = new Date(today.getFullYear(), today.getMonth(), today.getDate());
  const seen = new Set();

  const steps = [...roadmapSteps(student, today), ...guideSteps(student)]
    .filter((s) => (seen.has(s.id) ? false : seen.add(s.id)))
    .map((s) => {
      const window = stepWindow(s.when, student);
      const doneAt = done.get(s.id) ?? null;
      let state = "open";
      if (doneAt) state = "done";
      else if (window && window.end < startOfToday) state = "past";
      return { ...s, window, timingText: timingText(s, window, currentYear), doneAt, state };
    })
    .sort((a, b) => {
      if (a.window && b.window) {
        return a.window.start - b.window.start || a.window.end - b.window.end || a.id.localeCompare(b.id);
      }
      if (a.window !== b.window && (!a.window || !b.window)) return a.window ? -1 : 1;
      return yearOf(a.when) - yearOf(b.when) || a.order - b.order || a.id.localeCompare(b.id);
    });

  return {
    datesKnown: student.schoolYear !== null,
    open: steps.filter((s) => s.state === "open"),
    done: steps.filter((s) => s.state === "done"),
    past: steps.filter((s) => s.state === "past"),
  };
}

// The entry saved when a step is ticked. Its id is the step's id, so ticking
// the same step on two devices gives one entry when backups are combined.
export function doneStep(id, now = nowIso()) {
  return { id, date: now, updatedAt: now, deletedAt: null };
}
