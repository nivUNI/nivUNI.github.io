// "Do we agree?": each side's latest answers, and the side-by-side view once
// both have answered. Nothing is scored.

import { AGREE_QUESTIONS } from "../data/agree.js";
import { deriveBranch } from "./branch.js";
import { live } from "./entries.js";
import { nowIso } from "./schema.js";

export const AGREE_SIDES = ["parent", "student"];

// One entry per side; answering again replaces it.
export const agreeEntryId = (who) => `agree-${who}`;

export function agreeQuestions(student) {
  const ns = deriveBranch(student) === "ns";
  return AGREE_QUESTIONS.filter((q) => !q.ns || ns);
}

export function agreeAnswers(student, who) {
  return live(student.agreeAnswers).find((e) => e.id === agreeEntryId(who)) ?? null;
}

// Answered means every question shown to this student has an answer.
export function isComplete(student, entry) {
  return Boolean(entry) && agreeQuestions(student).every((q) => entry.answers[q.key]);
}

export function createAgreeEntry(who, answers, now = nowIso()) {
  return { id: agreeEntryId(who), who, date: now, answers: { ...answers }, updatedAt: now, deletedAt: null };
}

const labelOf = (question, value) => question.options.find(([key]) => key === value)?.[1] ?? "No answer";

export function compareAnswers(student) {
  const parent = agreeAnswers(student, "parent");
  const child = agreeAnswers(student, "student");
  const ready = isComplete(student, parent) && isComplete(student, child);
  const rows = ready
    ? agreeQuestions(student).map((q) => {
        const p = parent.answers[q.key];
        const s = child.answers[q.key];
        return {
          key: q.key,
          question: q.short,
          parent: labelOf(q, p),
          student: labelOf(q, s),
          same: p === s,
          unsure: p === "unsure" || s === "unsure",
        };
      })
    : [];
  return {
    ready,
    parentDone: isComplete(student, parent),
    studentDone: isComplete(student, child),
    rows,
  };
}
