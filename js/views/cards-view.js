// Parent, Child tab: the places a project could be shown or made for, with what
// is and is not known about each. Parent only. A card the child can see is one
// the parent has checked (see js/cards.js). Nothing here is shown to the student.

import { banner, flap, h } from "../dom.js";
import { filmProject, hasParentAnswers, suggestion } from "../film.js";
import { CHOICE_LABELS, packChoice } from "../menu.js";
import { activeProject } from "../profile.js";
import {
  cardsFor, cardsForChildNow, cardsPack, checkCard, childWaitReason, isPastCard, laterStep, pickCard, toCheckCount,
  uncheckCard, unpickCard,
} from "../cards.js";
import { CONTACT_NOTE } from "../../data/guidance.js";
import { isJoinable } from "../../data/packs.js";

const dateText = (iso) =>
  new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });

const STATUS_HELP = {
  Verified: "The rule was read on the organiser's own page.",
  Partly: "The page was read, but it does not give the age or school rule.",
  Unverified: "Not read on an official page. Treat everything here as a lead to check.",
};

// The round's date label as a tag: green when open now, plain otherwise.
const ROUND_TAG = { open: "tag-verified", upcoming: "", ongoing: "", closed: "", unknown: "tag-unverified", past: "" };
function roundTag(card) {
  return h("span", { class: `tag round-tag ${ROUND_TAG[card.round.kind] ?? ""}`.trim(), "data-round": card.round.kind }, card.round.label);
}

const monthText = (iso) => new Date(iso).toLocaleDateString(undefined, { month: "short", year: "numeric" });

// What the parent reads about the child seeing this card: now, later (and when), or not.
function visibilityLine(student, pack, card) {
  const name = student.nickname;
  if (!card.childVisible) return `Hidden from ${name} until you check it.`;
  const wait = childWaitReason(student, pack, card);
  const later = laterStep(student, card);
  const step = later && pack.arc[later - 1]?.title;
  if (!wait) return later ? `${name} can see this now, marked "For later: step ${later}${step ? ` (${step})` : ""}".` : `${name} can see this now.`;
  if (wait.kind === "menu") return `Checked, but you set ${pack.name} to Not now, so ${name} doesn't see it.`;
  if (wait.kind === "project") return `Checked. ${name} sees it once a project from ${pack.name} is going.`;
  if (wait.kind === "over") return `Checked, but this round is over. ${name} sees it again once a new date is added.`;
  return `Checked, but held back by your answer on who ${name} is happy to show work to.`;
}

// One fact: a label over its value. Wrapped so the facts can sit in a grid.
function row(label, value) {
  return h("div", { class: "fact" }, h("dt", {}, label), h("dd", {}, value));
}

// The source as a link, or a plain note when there is none. Only https links are shown.
function sourceLine(card) {
  if (card.source && /^https:\/\//.test(card.source)) {
    const host = new URL(card.source).hostname.replace(/^www\./, "");
    return h("a", { href: card.source, target: "_blank", rel: "noopener", "aria-label": `${card.name}: open the organiser's page (new tab)` }, `${host} ↗`);
  }
  return "No official page found";
}

function cardArticle(student, app, pack, card) {
  const joinable = isJoinable(card);
  const toggle = card.checked
    ? h("button", {
      type: "button", class: "btn", "aria-pressed": "true", "data-card-check": card.id,
      onclick: () => app.saveTerm({ cardChecks: uncheckCard(student, card).cardChecks }),
    }, card.checkedOn ? `Checked ${dateText(card.checkedOn)}. Undo` : "Checked. Undo")
    : h("button", {
      type: "button", class: "btn btn-primary", "aria-pressed": "false", "data-card-check": card.id,
      onclick: () => app.saveTerm({ cardChecks: checkCard(student, pack, card).cardChecks }),
    }, joinable ? "I've checked this" : "Show this example to my child");

  return h("article", { class: "card stack opportunity", "data-card": card.id },
    h("div", { class: "part-head" },
      h("div", { class: "part-title" },
        h("h4", { class: "subhead" }, card.name),
        h("span", { class: "mono" }, card.organiser)),
      h("div", { class: "row-tags" },
        roundTag(card),
        h("span", { class: `tag tag-${card.status.toLowerCase()}`, title: STATUS_HELP[card.status] }, card.status))),
    !joinable && h("p", { class: "hint" }, "A past example. It shows what a good entry looks like. It is not something to join."),
    card.needsCheck && h("p", { class: "hint", "data-warning": "" },
      "Check before you tell them. Open the source and read the rules yourself first."),
    h("p", {}, card.does),
    h("dl", { class: "answers opportunity-facts" },
      row("Age or school rule", card.ageRule),
      row("Open to international-school students", card.international),
      row("Cost", card.cost),
      row("Next date", card.nextDate),
      row("Source", sourceLine(card)),
      row("Last read", !card.lastChecked ? "Not opened yet"
        : card.staleSince ? `Not checked since ${monthText(card.staleSince)}. Dates may be out of date` : dateText(card.lastChecked))),
    card.note && h("p", { class: "hint" }, card.note),
    h("p", { class: "hint", "data-visible": String(card.childVisible) }, visibilityLine(student, pack, card)),
    card.pickedOn && h("p", { class: "tag tag-verified", "data-keen": "" }, `${student.nickname} wants to try this (${dateText(card.pickedOn)})`),
    toggle);
}

// Shown on the Child page while the child's would-be pack is not reviewed, so
// the parent knows why the child sees no idea yet. Null otherwise.
export function packWaitingNote(student) {
  if (filmProject(student) || activeProject(student) || !hasParentAnswers(student)) return null;
  if (suggestion(student)) return null;
  const pack = cardsPack(student);
  // The idea that fits is one the parent has not allowed (PRD B1).
  if (pack && packChoice(student, pack.id) !== "allowed") {
    return banner("info",
      `${pack.name} fits ${student.nickname}'s answers. You set it to ${CHOICE_LABELS[packChoice(student, pack.id)]}, ` +
      `so ${student.nickname} doesn't see it. Change it under "What can show up" below.`);
  }
  return banner("info",
    `${student.nickname}'s first idea is not ready yet. Ideas for ${pack?.name ?? "this interest"} are still being ` +
    `checked by a person before any child sees them. Until then ${student.nickname} sees ` +
    `"Your first idea is being got ready." Nothing for you to do.`);
}

// The pack's filming rules, folded on the Child page, for the parent to read
// with the child. Null when the pack has none.
export function parentFilmRules(student, app) {
  const pack = cardsPack(student);
  if (!pack?.safetyRules?.length) return null;
  return flap(app.ui.open, "parent-film-rules", "Filming rules",
    h("div", { class: "stack" },
      h("p", { class: "hint" }, `${student.nickname} sees these before each new film starts. Read them together.`),
      h("ol", { class: "film-rules" }, pack.safetyRules.map((rule) => h("li", {}, rule)))));
}

// The folded section for the Child tab, or null when no pack applies yet.
export function parentCards(student, app) {
  const pack = cardsPack(student);
  if (!pack) return null;
  const cards = cardsFor(student, pack);
  const waiting = toCheckCount(student, pack);
  const title = cards.length
    ? `Places to show it (${cards.length}${waiting ? `, ${waiting} to check` : ""})`
    : "Places to show it";
  return flap(app.ui.open, "parent-cards", title,
    h("div", { class: "stack", "data-cards-pack": pack.id },
      h("p", { class: "hint" }, `Only you see this list. Check a place and ${student.nickname} sees it straight away, ` +
        "as something to aim for; places for later steps are marked \"For later\". Your answer on who they are happy to show still applies."),
      cards.length === 0
        ? h("p", { "data-no-cards": "" }, pack.partnersNote ?? "We haven't found verified partners for this yet.")
        : cards.filter((c) => !isPastCard(c)).map((card) => cardArticle(student, app, pack, card)),
      cards.some(isPastCard) && h("details", { class: "part-why", "data-past-rounds": "" },
        h("summary", {}, `Past rounds and examples (${cards.filter(isPastCard).length})`),
        h("p", { class: "hint" }, "These have ended. Many come back each year: check the source for a new date."),
        cards.filter(isPastCard).map((card) => cardArticle(student, app, pack, card))),
      pack.checkedNotUsed && h("details", { class: "part-why" },
        h("summary", {}, "Looked at and left out"),
        h("p", { class: "hint" }, pack.checkedNotUsed)),
      pack.review && h("p", { class: "hint" }, pack.review)));
}

// ---- The student's side: only what a parent has checked ----

// One place, as the child sees it: plain facts, the organiser's own page, and a tap
// to tell the parent. A grown-up arranges any contact.
function placeTile(student, app, pack, card, rungTitle, later) {
  const joinable = isJoinable(card);
  const link = card.source && /^https:\/\//.test(card.source)
    ? h("a", { class: "btn film-place-link", href: card.source, target: "_blank", rel: "noopener",
      "aria-label": `${card.name}: open their page (new tab)` }, "Their page ↗")
    : null;
  const action = !joinable
    ? h("p", { class: "hint" }, "An example of a good entry. Not one to join.")
    : card.pickedOn
      ? h("button", {
        type: "button", class: "btn", "data-place-pick": card.id, "aria-pressed": "true",
        onclick: () => app.saveTerm({ cardChecks: unpickCard(student, card).cardChecks }),
      }, "Your parent knows. Undo")
      : h("button", {
        type: "button", class: "btn btn-primary", "data-place-pick": card.id, "aria-pressed": "false",
        onclick: () => app.saveTerm({ cardChecks: pickCard(student, pack, card).cardChecks }),
      }, "I want to try this");
  return h("article", { class: "film-place", "data-place": card.id },
    later && h("span", { class: "tag", "data-later": "" }, `For later: step ${later}${rungTitle ? ` · ${rungTitle}` : ""}`),
    h("span", { class: "mono" }, card.organiser),
    h("h3", { class: "film-place-title" }, card.name),
    h("p", {}, card.does),
    h("dl", { class: "film-place-facts" },
      row("Who can join", card.ageRule),
      row("Cost", card.cost),
      row("When", card.round?.label ?? card.nextDate),
      rungTitle && !later && row("Good for", rungTitle)),
    h("div", { class: "film-place-actions" }, action, link));
}

// "Places to show it" under the film strip. Nothing at all until a parent has checked one,
// so the student never sees a card (or its name) that is still parent-only.
export function studentCards(student, app, pack, trip) {
  const visible = cardsForChildNow(student, pack);
  if (!visible.length) return null;
  return h("section", { class: "stack film-places", "aria-label": "Places to show it" },
    h("h3", { class: "section-title" }, "Places to show it"),
    h("p", { class: "hint" }, `Your parent picked these for you. Some are for later steps: something to aim for. ${CONTACT_NOTE}`),
    visible.map((card) => placeTile(student, app, pack, card, trip.rungs[card.fitsRung - 1]?.title ?? null, laterStep(student, card))));
}
