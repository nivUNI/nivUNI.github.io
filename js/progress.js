// Plan → Results: one progress line per subject across terms, from the grades
// the parent typed. Each subject is drawn on its own scale (the scale of its
// latest graded term); terms graded in words or another scale are listed, not
// plotted, so nothing is converted or guessed. Pure helpers; no storage.

import { gradeValue } from "./next-steps.js";
import { live } from "./entries.js";
import { resultTerms } from "./results.js";

const LETTER_TICKS = [[9, "A*"], [8, "A"], [7, "B"], [6, "C"], [5, "D"], [4, "E"], [3, "F"], [2, "G"], [1, "U"]];

// The y axis for a scale: { min, max, ticks: [[value, label]] }.
export function axisFor(scale, values) {
  if (scale === "percent") return { min: 0, max: 100, ticks: [[0, "0%"], [50, "50%"], [100, "100%"]] };
  if (scale === "letters") {
    const shown = new Set([9, 7, 5, 3, 1]);
    return { min: 1, max: 9, ticks: LETTER_TICKS.filter(([v]) => shown.has(v)) };
  }
  // Numbers: 1-7 (IB) unless a grade above 7 shows a 9-1 scale.
  const max = Math.max(...values) > 7 ? 9 : 7;
  return { min: 1, max, ticks: max === 9 ? [[1, "1"], [5, "5"], [9, "9"]] : [[1, "1"], [4, "4"], [7, "7"]] };
}

// One entry per subject, in name order:
// { subject, scale, axis, points: [{ term, grade, value }], unplotted: [{ term, grade }], change }
// Terms run oldest first. change compares the last two plotted points:
// "up", "down", "same", or null with fewer than two.
export function progressBySubject(student) {
  const terms = resultTerms(student).reverse();
  const order = new Map(terms.map((t, i) => [t, i]));
  const bySubject = new Map();
  for (const r of live(student.results)) {
    if (!r.grade?.trim() || !order.has(r.term)) continue;
    if (!bySubject.has(r.subject)) bySubject.set(r.subject, []);
    bySubject.get(r.subject).push(r);
  }
  return [...bySubject.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([subject, rows]) => {
    rows.sort((a, b) => order.get(a.term) - order.get(b.term));
    const graded = rows.map((r) => ({ term: r.term, grade: r.grade.trim(), g: gradeValue(r.grade) }));
    const latest = [...graded].reverse().find((x) => x.g);
    const scale = latest?.g.scale ?? null;
    const points = graded.filter((x) => x.g?.scale === scale).map((x) => ({ term: x.term, grade: x.grade, value: x.g.value }));
    const unplotted = graded.filter((x) => x.g?.scale !== scale || !scale).map((x) => ({ term: x.term, grade: x.grade }));
    let change = null;
    if (points.length >= 2) {
      const [a, b] = points.slice(-2);
      change = b.value > a.value ? "up" : b.value < a.value ? "down" : "same";
    }
    return { subject, scale, axis: scale ? axisFor(scale, points.map((p) => p.value)) : null, points, unplotted, change, terms };
  });
}
