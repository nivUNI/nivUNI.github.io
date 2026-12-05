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
import { isAllowed } from "./menu.js";

// ---- Dates: is this round open, coming up, or over? (4 Dec 2026) ----
// Each card's `round` in data/packs.js holds YYYY-MM-DD dates the app can read:
// opens, closes (entries), happens (the event), ends, plus repeats ("yearly")
// or ongoing (a service that runs all year). The words in nextDate stay as the
// detail; the label below is worked out from the dates.

// A card nobody has re-read for this many days says so.
export const STALE_DAYS = 90;
// Kinds of round, in the order a parent sees them.
export const ROUND_ORDER = ["open", "upcoming", "ongoing", "closed", "unknown", "past"];

const todayIso = () => new Date().toISOString().slice(0, 10);
const dayOf = (iso) => Date.parse(`${iso}T00:00:00Z`);
const fmt = (iso, opts) => new Date(dayOf(iso)).toLocaleDateString("en-GB", { ...opts, timeZone: "UTC" });
const dmy = (iso) => fmt(iso, { day: "numeric", month: "short", year: "numeric" });
const my = (iso) => fmt(iso, { month: "short", year: "numeric" });

// Where a card's round stands today: { kind, label }.
export function roundOf(card, today = todayIso()) {
  const r = card.round ?? {};
  const t = dayOf(today);
  const ahead = (iso) => iso && dayOf(iso) >= t;
  if (r.ongoing) return { kind: "ongoing", label: "Runs all year" };
  if (r.opens && dayOf(r.opens) > t) return { kind: "upcoming", label: `Opens ${dmy(r.opens)}` };
  if (ahead(r.closes)) return { kind: "open", label: `Open now · closes ${dmy(r.closes)}` };
  if (ahead(r.happens) || ahead(r.ends)) {
    const when = ahead(r.happens) ? `event ${dmy(r.happens)}` : `ends ${dmy(r.ends)}`;
    return r.closes
      ? { kind: "closed", label: `Entries closed · ${when}` }
      : { kind: "upcoming", label: `Coming up · ${when}` };
  }
  const latest = [r.opens, r.closes, r.happens, r.ends].filter(Boolean).sort().pop();
  if (latest) {
    return { kind: "past", label: `Last round ended ${my(latest)}${r.repeats === "yearly" ? " · usually yearly" : ""}` };
  }
  return { kind: "unknown", label: "Date not known" };
}

// The date it was last read, when that is longer ago than STALE_DAYS; else null.
export function staleSince(card, today = todayIso()) {
  if (!card.lastChecked) return null;
  return dayOf(today) - dayOf(card.lastChecked) > STALE_DAYS * 86400000 ? card.lastChecked : null;
}

const checksFor = (student, cardId) => live(student.cardChecks).filter((c) => c.cardId === cardId);

// The pack whose cards a parent should look at: the one in the project that is
// going, or else the one the matcher would suggest. Null when there is neither.
export function cardsPack(student) {
  const found = filmProject(student);
  if (found) return found.pack;
  return hasParentAnswers(student) ? suggestion(student, undefined, { reviewedOnly: false })?.pack ?? null : null;
}

// A card with what this family has done to it.
export function cardState(student, card, today = todayIso()) {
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
    round: roundOf(card, today),
    staleSince: staleSince(card, today),
  };
}

// The pack's cards with their state: open rounds first, then coming up, all
// year, entries closed, date unknown, rounds that are over, and past examples last.
export function cardsFor(student, pack, today = todayIso()) {
  const list = (pack?.cards ?? []).map((card) => cardState(student, card, today));
  const rank = (c) => (isJoinable(c) ? ROUND_ORDER.indexOf(c.round.kind) : ROUND_ORDER.length);
  return list.map((c, i) => [c, i]).sort((a, b) => rank(a[0]) - rank(b[0]) || a[1] - b[1]).map(([c]) => c);
}

// A card for "Past rounds" on the parent's page: its round is over, or it is a past example.
export const isPastCard = (card) => !isJoinable(card) || card.round?.kind === "past";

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

// The step a card is for, while the project has not got near it yet; else null.
// The child still sees a checked card early, labelled "For later" (owner, 4 Dec
// 2026: the child should see the inspiration before building).
export const laterStep = (student, card) => (isNear(card, stepsDone(student)) ? null : card.fitsRung);

// What the child sees now, on top of the parent's check: every checked place, the
// ones for later steps marked as such, but never a place to show work that the
// parent's "who are they happy to show" answer holds back (the same rule the steps
// follow, matcher.js audienceFor). A joinable card whose round is over is not
// shown: there is nothing to join now.
export function cardsForChildNow(student, pack, today = todayIso()) {
  return cardsFor(student, pack, today).filter((c) => c.childVisible && !childWaitReason(student, pack, c, today));
}

// Why a card the parent checked is not on the child's screen now, or null when it
// is. kind: "menu" (the parent set the pack to Not now or Hidden, PRD B1),
// "project" (no project from this pack is going), "over" (the round is over),
// "audience" (held back by "who are they happy to show").
export function childWaitReason(student, pack, card, today = todayIso()) {
  const state = card.childVisible === undefined ? cardState(student, card, today) : card;
  if (!state.childVisible) return null;
  if (pack && !isAllowed(student, pack.id)) return { kind: "menu" };
  if (filmProject(student)?.pack.id !== pack?.id) return { kind: "project" };
  if (!isJoinable(state)) return null;
  if (state.round?.kind === "past") return { kind: "over" };
  const tags = { avoidTags: tagsOf(student, "avoids"), shareTags: tagsOf(student, "share") };
  if (audienceFor({ rung: RUNG_KEYS[(state.fitsRung ?? 3) - 1], shares: true }, tags).held) return { kind: "audience" };
  return null;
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
