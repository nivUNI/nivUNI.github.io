// Derived values. Nothing here is stored or manually toggled.

// Month in which a new school year begins (1 = January).
export const ACADEMIC_YEAR_START_MONTH = 8;

export function academicYearStart(date) {
  const year = date.getFullYear();
  return date.getMonth() + 1 >= ACADEMIC_YEAR_START_MONTH ? year : year - 1;
}

// "ns" | "direct" | "unset". NS applies only to a male citizen or PR.
export function deriveBranch(student) {
  const { sex, residency } = student;
  if (sex === "female") return "direct";
  if (residency === "other") return "direct";
  if (sex === "male" && residency === "citizen_or_PR") return "ns";
  return "unset";
}

// Which notes of PATHWAY_INFO apply: "A", "B1", "B2" or null when unknown.
export function deriveCase(student) {
  if (deriveBranch(student) === "ns") return "A";
  if (student.residency === "other") return "B2";
  if (student.sex === "female" && student.residency === "citizen_or_PR") return "B1";
  return null;
}

// The school year the student is in on a given date. May fall outside 7-13.
export function currentSchoolYear(student, date) {
  if (student.schoolYear === null || student.schoolYearSetFor === null) return null;
  return student.schoolYear + (academicYearStart(date) - student.schoolYearSetFor);
}

// PRD J1 (5 Dec 2026): university names, rankings and requirements reach the
// child only from the school year the parent set (Year 10 unless changed).
// With no school year set, the app cannot tell, so it keeps them hidden.
export function canSeeUniversities(student, date = new Date()) {
  const year = currentSchoolYear(student, date);
  if (year === null) return false;
  return year >= (student.showUnisFrom ?? 10);
}

// Words that mark a line as being about universities or admissions, for screens
// that drop such lines for a child who does not see universities yet.
export const UNIVERSITY_WORDS = /universit|ucas|admission/i;

// Calendar year in which the given school year starts.
export function startYearOfSchoolYear(student, schoolYear) {
  if (student.schoolYear === null || student.schoolYearSetFor === null) return null;
  return student.schoolYearSetFor + (schoolYear - student.schoolYear);
}
