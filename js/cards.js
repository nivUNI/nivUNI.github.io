// Opportunity cards and the parent's "Checked" tap. Pure helpers; nothing here
// touches storage. The cards are in app/data/packs.js; what a family has
// checked is one record per card in student.cardChecks, so it syncs and
// exports like everything else (docs/SPEC_LIBRARY_PACK.md, "Statuses").
//
// A child sees a card only when its status is Verified, or after the parent has
// opened the source and tapped Checked. A past example is shown but is never
// something to join, even when checked.

import { isJoinable } from "../data/packs.js";
import { filmProject, hasParentAnswers, suggestion } from "./film.js";
import { live, removeEntry, upsertEntry } from "./entries.js";
import { audienceFor } from "./matcher.js";
import { rungsReached } from "./profile.js";
import { newId, nowIso, RUNG_KEYS } from "./schema.js";

const checksFor = (student, cardId) => live(student.cardChecks).filter((c) => c.cardId === cardId);

// The pack whose cards a parent should look at: the one in the project that is
// going, or else the one the matcher would suggest. Null when there is neither.
export function cardsPack(student) {
  const found = filmProject(student);
  if (found) return found.pack;
  return hasParentAnswers(student) ? suggestion(student, undefined, { reviewedOnly: false })?.pack ?? null : null;
}

// A card with what this family has done to it.
export function cardState(student, card) {
  const check = checksFor(student, card.id)[0] ?? null;
  const checked = Boolean(check) || card.parentVouched === true;
  const verified = card.status === "Verified";
  return {
    ...card,
    checked,
    checkedOn: check?.date ?? null,
    // When the child said they want to try it, or null.
    pickedOn: check?.pickedAt ?? null,
    // The child sees it: the rule was read on the organiser's page, or the parent checked it.
    childVisible: verified || checked,
    // The child may pick it: the parent has vouched, and it is not a past example.
    childCanPick: checked && isJoinable(card),
    needsCheck: !checked,
  };
}

// The pack's cards, live ones first and past examples last, each with its state.
export function cardsFor(student, pack) {
  const list = (pack?.cards ?? []).map((card) => cardState(student, card));
  return [...list.filter((c) => isJoinable(c)), ...list.filter((c) => !isJoinable(c))];
}

// What a child may see: only cards that are Verified or that a parent has checked.
// Nothing about the others (not even their names) reaches the student's screens.
export const cardsForChild = (student, pack) => cardsFor(student, pack).filter((c) => c.childVisible);

// Confirmed steps of the film project going now (0 when there is none).
const stepsDone = (student) => {
  const found = filmProject(student);
  return found ? rungsReached(student, found.project.id) : 0;
};

// A card's step is near: the project has done every step before the one it fits.
const isNear = (card, reached) => !card.fitsRung || reached >= card.fitsRung - 1;

const tagsOf = (student, question) => live(student.interests).filter((i) => i.question === question).map((i) => i.tag);

// What the child sees now, on top of the parent's check: only places whose step
// is near, and never a place to show work that the parent's "who are they happy
// to show" answer holds back (the same rule the steps follow, matcher.js
// audienceFor). A past example shows nothing to anyone, so only its step counts.
export function cardsForChildNow(student, pack) {
  const reached = stepsDone(student);
  const tags = { avoidTags: tagsOf(student, "avoids"), shareTags: tagsOf(student, "share") };
  return cardsForChild(student, pack).filter((c) => {
    if (!isNear(c, reached)) return false;
    if (!isJoinable(c)) return true;
    return !audienceFor({ rung: RUNG_KEYS[(c.fitsRung ?? 3) - 1], shares: true }, tags).held;
  });
}

// True when at least one card's step is near, so checking cards is worth the parent's time now.
export const cardsDue = (student, pack) => (pack?.cards ?? []).some((c) => isNear(c, stepsDone(student)));

// How many cards still wait for a parent to check them.
export const toCheckCount = (student, pack) => cardsFor(student, pack).filter((c) => c.needsCheck).length;

// The parent opened the source and confirmed the rules. Saving it twice changes nothing.
export function checkCard(student, pack, card, now = nowIso()) {
  if (!pack?.cards.some((c) => c.id === card.id) || checksFor(student, card.id).length) return student;
  return upsertEntry(student, "cardChecks", { id: newId("chk"), date: now, cardId: card.id, packId: pack.id, pickedAt: null });
}

// The child says they want to try a place. Only a card they may pick; the parent is
// told through the Home feed. Saving it twice changes nothing.
export function pickCard(student, pack, card, now = nowIso()) {
  const state = cardState(student, card);
  if (!state.childCanPick || state.pickedOn) return student;
  const check = checksFor(student, card.id)[0];
  if (check) return upsertEntry(student, "cardChecks", { ...check, pickedAt: now });
  // A card the data marks parent-vouched has no check record yet; make one to hold the pick.
  return upsertEntry(student, "cardChecks", { id: newId("chk"), date: now, cardId: card.id, packId: pack.id, pickedAt: now });
}

// Changes their mind. The parent's check stays.
export function unpickCard(student, card) {
  const check = checksFor(student, card.id)[0];
  return check?.pickedAt ? upsertEntry(student, "cardChecks", { ...check, pickedAt: null }) : student;
}

// Takes the check back: the card goes back to parent-only.
export function uncheckCard(student, card) {
  return checksFor(student, card.id).reduce((next, c) => removeEntry(next, "cardChecks", c.id), student);
}
