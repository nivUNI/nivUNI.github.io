// A child's school results, typed by the parent each term (docs/PRD.md I1),
// with an optional outside measure per subject (K1). Parent only. Pure helpers;
// nothing here touches storage. Any school's grading works: a grade is free text
// ("A*", "7", "Working at", "Secure").

import { live, removeEntry, upsertEntry } from "./entries.js";
import { newId, nowIso } from "./schema.js";

const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

// A starting name for a new term: the month the results come in ("Dec 2026").
// The parent can type their school's own name for it instead.
export const defaultTermName = (date = new Date()) => `${MONTHS[date.getMonth()]} ${date.getFullYear()}`;

// Terms with results, newest first (by the latest date in each).
export function resultTerms(student) {
  const latest = new Map();
  for (const r of live(student.results)) {
    const t = Date.parse(r.date) || 0;
    if (!latest.has(r.term) || latest.get(r.term) < t) latest.set(r.term, t);
  }
  return [...latest.entries()].sort((a, b) => b[1] - a[1]).map(([term]) => term);
}

// One term's results, by subject (the same order as the trend table).
export const resultsFor = (student, term) =>
  live(student.results).filter((r) => r.term === term).sort((a, b) => a.subject.localeCompare(b.subject));

// Rows to start a term's grid from: that term's results if it has any, or else
// the subjects of the latest term with nothing filled in, so a second term is
// a few taps (PRD I1: under 2 minutes).
export function startingRows(student, term) {
  const own = resultsFor(student, term);
  if (own.length > 0) return own.map((r) => ({ ...r }));
  const last = resultTerms(student)[0];
  return last ? resultsFor(student, last).map((r) => blankRow(r.subject)) : [];
}

export const blankRow = (subject = "") => ({
  id: null, subject, grade: "", note: "", otherWhat: "", otherResult: "", otherDate: null,
});

const clean = (v) => String(v ?? "").trim();

// Saves one term's grid: rows with a subject are kept (new or edited), the
// term's other results are removed. Returns the new results list.
export function saveTermResults(student, term, rows, now = nowIso()) {
  const name = clean(term);
  if (!name) throw new Error("Give the term a name.");
  let next = student;
  const kept = new Set();
  for (const row of rows) {
    const subject = clean(row.subject);
    if (!subject) continue;
    const id = row.id ?? newId("res");
    kept.add(id);
    next = upsertEntry(next, "results", {
      id,
      date: row.date ?? now,
      term: name,
      subject,
      grade: clean(row.grade).slice(0, 40),
      note: clean(row.note),
      otherWhat: clean(row.otherWhat),
      otherResult: clean(row.otherResult).slice(0, 40),
      otherDate: row.otherDate || null,
    });
  }
  for (const r of resultsFor(student, name)) {
    if (!kept.has(r.id)) next = removeEntry(next, "results", r.id);
  }
  return next.results;
}

// Subject by term, oldest term first, for seeing a trend: [{ subject, cells }]
// where cells line up with the terms list.
export function resultsTable(student) {
  const terms = resultTerms(student).reverse();
  const subjects = [...new Set(live(student.results).map((r) => r.subject))].sort((a, b) => a.localeCompare(b));
  return {
    terms,
    rows: subjects.map((subject) => ({
      subject,
      cells: terms.map((term) => live(student.results).find((r) => r.term === term && r.subject === subject) ?? null),
    })),
  };
}
