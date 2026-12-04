// "Here's what we noticed": the strengths step (docs/SPEC_DISCOVERY.md, 4 Dec 2026).
// The child and the parent answer the same tap questions apart; the parent sees
// both side by side, picks one strength and one area worth growing, and shares
// them; the child says "Sounds like me" or "That's not me". Pure helpers; nothing
// here touches storage.

import { CHILD_TAP_PROMPTS, INTEREST_PROMPTS, OPPORTUNITIES } from "../data/guidance.js";
import { live } from "./entries.js";
import { tagsFor } from "./interests.js";
import { newId, nowIso } from "./schema.js";
import { currentStrength } from "./strengths.js";

export const opportunityFor = (key) => OPPORTUNITIES.find((o) => o.key === key) ?? null;

export function currentOpportunity(student) {
  const kept = live(student.opportunities ?? []).filter((o) => o.status !== "dropped");
  kept.sort((a, b) => Date.parse(b.date) - Date.parse(a.date) || b.id.localeCompare(a.id));
  return kept[0] ?? null;
}

// The opportunities list after a parent picks one ("" = none). The same key
// keeps its record (and whether it was shared); another retires the old one.
export function chooseOpportunity(student, key, now = nowIso()) {
  const list = student.opportunities ?? [];
  const current = currentOpportunity(student);
  if ((current?.key ?? "") === key) return list;
  const kept = list.map((o) => (o.id === current?.id ? { ...o, status: "dropped", updatedAt: now } : o));
  if (!key) return kept;
  return [
    ...kept,
    { id: newId("opp"), date: now, key, status: "guess", sharedAt: null, childSays: null, updatedAt: now, deletedAt: null },
  ];
}

// The areas worth growing that match what the parent said the child avoids, in
// the fixed order of the OPPORTUNITIES list (saved tags have no stable order).
export function suggestedOpportunities(student) {
  const avoids = new Set(tagsFor(student, "avoids"));
  return OPPORTUNITIES.filter((o) => avoids.has(`avoid:${o.key}`));
}

// Whether the child has answered the starter: any written answer or any tap of their own.
export function childHasAnswered(student) {
  const written = Object.values(student.starter.child).some((v) => v.trim());
  return written || CHILD_TAP_PROMPTS.some((q) => tagsFor(student, q.key, "student").length > 0);
}

const labelOf = (question, tag) =>
  INTEREST_PROMPTS.find((q) => q.key === question)?.options.find((o) => o.tag === tag)?.label ?? tag;

// One row per question both of them can answer: what each picked, and whether
// they agree ("same": at least one pick in common; "different": both answered,
// nothing in common; "one": only one of them answered; "none": neither).
export function compareAnswers(student) {
  return CHILD_TAP_PROMPTS.map((q) => {
    const parent = tagsFor(student, q.key, "parent");
    const child = tagsFor(student, q.key, "student");
    let match = "none";
    if (parent.length && child.length) match = parent.some((t) => child.includes(t)) ? "same" : "different";
    else if (parent.length || child.length) match = "one";
    return {
      key: q.key,
      label: INTEREST_PROMPTS.find((p) => p.key === q.key).label,
      parent: parent.map((t) => labelOf(q.key, t)),
      child: child.map((t) => labelOf(q.key, t)),
      match,
    };
  });
}

// What the parent has picked and whether it is shared yet.
export function noticedState(student) {
  const strength = currentStrength(student);
  const opportunity = currentOpportunity(student);
  const parts = [strength, opportunity].filter(Boolean);
  return {
    strength,
    opportunity,
    // Something picked that the child has not been shown in its current form.
    unshared: parts.some((p) => !p.sharedAt),
    anything: parts.length > 0,
  };
}

// Marks the current strength and opportunity shared now, and clears any earlier
// answer so the child is asked again. Returns the fields to save.
export function shareNoticed(student, now = nowIso()) {
  const { strength, opportunity } = noticedState(student);
  const mark = (list, id) => list.map((x) => (x.id === id ? { ...x, sharedAt: now, childSays: null, updatedAt: now } : x));
  const fields = {};
  if (strength) fields.strengths = mark(student.strengths, strength.id);
  if (opportunity) fields.opportunities = mark(student.opportunities, opportunity.id);
  return fields;
}

// What the child may see: the shared strength, and the shared area worth growing
// only once its text has been reviewed by the owner.
export function noticedForChild(student) {
  const { strength, opportunity } = noticedState(student);
  const growth = opportunity && opportunityFor(opportunity.key);
  return {
    strength: strength?.sharedAt ? strength : null,
    opportunity: opportunity?.sharedAt && growth?.reviewed ? opportunity : null,
  };
}

// True while something shared is waiting for the child's answer.
export function childToAnswer(student) {
  const { strength, opportunity } = noticedForChild(student);
  return [strength, opportunity].some((p) => p && !p.childSays);
}

// The child's answer to one shared part. kind is "strengths" or "opportunities".
export function answerNoticed(student, kind, id, says, now = nowIso()) {
  return { [kind]: student[kind].map((x) => (x.id === id ? { ...x, childSays: says, updatedAt: now } : x)) };
}

// For the parent's Needs you: the parts the child said "That's not me" to.
export function notMe(student) {
  const { strength, opportunity } = noticedForChild(student);
  const out = [];
  if (strength?.childSays === "not_me") out.push(strength.label);
  if (opportunity?.childSays === "not_me") out.push(opportunityFor(opportunity.key).label);
  return out;
}
