// Turns the data files plus one profile into the timeline to display.

import { ROADMAP_ITEMS, CASE_NOTES } from "../data/pathway.js";
import { getSchool } from "../data/schools/index.js";
import {
  ACADEMIC_YEAR_START_MONTH,
  academicYearStart,
  currentSchoolYear,
  deriveBranch,
  deriveCase,
  startYearOfSchoolYear,
} from "./branch.js";

const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
export const AFTER_SCHOOL = "after";

export function schoolYearLabel(startYear) {
  return `${startYear}–${String((startYear + 1) % 100).padStart(2, "0")}`;
}

function monthLabel(startYear, month) {
  const year = month >= ACADEMIC_YEAR_START_MONTH ? startYear : startYear + 1;
  return `${MONTH_NAMES[month - 1]} ${year}`;
}

function clampGroup(year) {
  if (year > 13) return AFTER_SCHOOL;
  return Math.max(7, year);
}

// Where a row sits and how its timing reads for this student.
function place(item, student) {
  const { when } = item;

  if (when.schoolYear !== undefined) {
    const start = startYearOfSchoolYear(student, when.schoolYear);
    let timing = `Year ${when.schoolYear}`;
    if (start !== null && when.months) {
      timing = when.months.map((m) => monthLabel(start, m)).join(" – ");
    }
    const first = when.months?.[0] ?? ACADEMIC_YEAR_START_MONTH;
    const order = (first - ACADEMIC_YEAR_START_MONTH + 12) % 12;
    return { group: when.schoolYear, timing, order };
  }

  if (when.ageMonths !== undefined) {
    const age = when.ageMonths / 12;
    if (student.birthMonth && student.schoolYear !== null) {
      const [y, m] = student.birthMonth.split("-").map(Number);
      const date = new Date(y, m - 1 + when.ageMonths, 1);
      const group = student.schoolYear + (academicYearStart(date) - student.schoolYearSetFor);
      const order = (date.getMonth() + 1 - ACADEMIC_YEAR_START_MONTH + 12) % 12;
      return {
        group: clampGroup(group),
        timing: `${MONTH_NAMES[date.getMonth()]} ${date.getFullYear()} (age ${age})`,
        order,
      };
    }
    return { group: when.typicalYear, timing: `At age ${age}`, order: 0 };
  }

  const lastStart = startYearOfSchoolYear(student, 13);
  let timing = when.yearsLater === 0 ? "After Year 13" : `About ${when.yearsLater} year(s) after Year 13`;
  if (lastStart !== null) {
    const year = lastStart + 1 + when.yearsLater;
    timing = when.yearsLater === 0 ? `${year} (after Year 13)` : `About ${year}`;
  }
  return { group: AFTER_SCHOOL, timing, order: when.yearsLater * 12 };
}

export function buildRoadmap(student, today = new Date()) {
  const branch = deriveBranch(student);
  const studentCase = deriveCase(student);
  const school = getSchool(student.schoolId);
  const current = currentSchoolYear(student, today);

  const rows = [...school.items, ...ROADMAP_ITEMS]
    .filter((item) => item.branches.includes(branch))
    .filter((item) => !item.cases || item.cases.includes(studentCase))
    .filter((item) => !item.region || student.targetRegions.includes(item.region))
    .map((item) => ({ ...item, ...place(item, student) }))
    .sort((a, b) => a.order - b.order);

  const years = new Set([8, 9, 10, 11, 12, 13]);
  if (current === 7) years.add(7);
  for (const row of rows) if (row.group !== AFTER_SCHOOL) years.add(row.group);

  const groups = [...years]
    .sort((a, b) => a - b)
    .map((year) => {
      const start = startYearOfSchoolYear(student, year);
      return {
        key: year,
        title: `Year ${year}`,
        calendar: start === null ? "" : schoolYearLabel(start),
        isCurrent: year === current,
        rows: rows.filter((r) => r.group === year),
      };
    });
  const after = rows.filter((r) => r.group === AFTER_SCHOOL);
  if (after.length) {
    groups.push({
      key: AFTER_SCHOOL,
      title: "After school",
      calendar: "",
      isCurrent: current !== null && current > 13,
      rows: after,
    });
  }

  const notes = CASE_NOTES.filter(
    (n) => n.cases.includes(studentCase) && (!n.sexes || n.sexes.includes(student.sex)),
  );

  return { branch, studentCase, school, currentYear: current, groups, notes };
}
