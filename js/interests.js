// The parent's tap answers as interest tags. Pure helpers; nothing here touches
// storage. One record per tag, so the existing merge and delete rules apply.

import { MAX_PICKS } from "../data/guidance.js";
import { live, removeEntry, upsertEntry } from "./entries.js";
import { newId, nowIso } from "./schema.js";

// Only the parent ever sees answers to these questions.
export const PARENT_ONLY_QUESTIONS = ["avoids", "share"];

const mine = (student, question, who) =>
  live(student.interests).filter((i) => i.question === question && i.who === who);

// Tags currently saved for one question, by one person.
export function tagsFor(student, question, who = "parent") {
  return mine(student, question, who).map((i) => i.tag);
}

// Replaces one person's answer to one question. Keeps what is unchanged, marks
// dropped tags deleted, adds new ones. At most MAX_PICKS tags. Returns the new
// interests list.
export function setAnswer(student, question, tags, who = "parent", now = nowIso()) {
  const wanted = [...new Set(tags)].slice(0, MAX_PICKS);
  const current = mine(student, question, who);
  let next = student;
  for (const record of current) {
    if (!wanted.includes(record.tag)) next = removeEntry(next, "interests", record.id);
  }
  const have = new Set(current.map((i) => i.tag));
  for (const tag of wanted) {
    if (!have.has(tag)) next = upsertEntry(next, "interests", { id: newId("int"), date: now, tag, question, who });
  }
  return next.interests;
}

// What a student may see: everything except the parent-only questions.
export function visibleToStudent(student) {
  return live(student.interests).filter((i) => !PARENT_ONLY_QUESTIONS.includes(i.question));
}
