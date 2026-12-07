// PRD I3: one or two next steps from the latest term's results. Rules only:
// a term's grades are compared with each other, never with other children,
// and only when they share a scale (letters such as A* to U, or numbers).
// Pure helpers; nothing here touches storage.

import { SUBJECT_FAMILIES } from "../data/next-steps.js";
import { resultsFor, resultTerms } from "./results.js";

const LETTERS = { "A*": 9, A: 8, B: 7, C: 6, D: 5, E: 4, F: 3, G: 2, U: 1 };

// A grade as { scale, value }, or null when it is words ("Working at") or empty.
// Scales: "letters" (A* to U), "percent" ("78%", or a bare number above 9 up
// to 100) and "numbers" (1 to 9, as in (I)GCSE 9-1 or IB 1-7).
export function gradeValue(grade) {
  const g = String(grade ?? "").trim().toUpperCase();
  const letter = g.match(/^(A\*|[A-GU])([+-])?$/);
  if (letter) return { scale: "letters", value: LETTERS[letter[1]] + (letter[2] === "+" ? 0.3 : letter[2] === "-" ? -0.3 : 0) };
  const number = g.match(/^(\d+(?:\.\d+)?)\s*(%)?$/);
  if (!number) return null;
  const value = Number(number[1]);
  if (value > 100) return null;
  if (number[2] || value > 9) return { scale: "percent", value };
  return { scale: "numbers", value };
}

export const familyFor = (subject) => SUBJECT_FAMILIES.find((f) => f.match.test(subject)) ?? null;

// The latest term's highest and lowest subjects, or null when the grades can't
// be compared (fewer than two in one scale, mixed scales, or all the same).
export function compareTerm(student) {
  const term = resultTerms(student)[0];
  if (!term) return null;
  const graded = resultsFor(student, term).map((r) => ({ r, g: gradeValue(r.grade) })).filter((x) => x.g);
  const scales = new Set(graded.map((x) => x.g.scale));
  if (graded.length < 2 || scales.size !== 1) return null;
  const values = graded.map((x) => x.g.value);
  const top = Math.max(...values);
  const low = Math.min(...values);
  if (top === low) return null;
  return {
    term,
    best: graded.filter((x) => x.g.value === top).map((x) => x.r),
    lowest: graded.filter((x) => x.g.value === low).map((x) => x.r),
  };
}

// At most two suggestions: one for a subject going well, one for a subject that
// could use a lift, each only where a rule exists.
export function nextSteps(student) {
  const compared = compareTerm(student);
  if (!compared) return { compared: null, steps: [] };
  const pick = (rows, side) => {
    for (const r of rows) {
      const family = familyFor(r.subject);
      if (family?.[side]) return { side, subject: r.subject, family: family.key, ...family[side] };
    }
    return null;
  };
  return { compared, steps: [pick(compared.best, "stretch"), pick(compared.lowest, "lift")].filter(Boolean) };
}
