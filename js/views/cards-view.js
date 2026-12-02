// Parent, Child tab: the places a project could be shown or made for, with what
// is and is not known about each. Parent only. A card the child can see is one
// the parent has checked (see js/cards.js). Nothing here is shown to the student.

import { flap, h } from "../dom.js";
import { cardsFor, cardsPack, checkCard, toCheckCount, uncheckCard } from "../cards.js";
import { isJoinable } from "../../data/packs.js";

const dateText = (iso) =>
  new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });

const STATUS_HELP = {
  Verified: "The rule was read on the organiser's own page.",
  Partly: "The page was read, but it does not give the age or school rule.",
  Unverified: "Not read on an official page. Treat everything here as a lead to check.",
};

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
      h("span", { class: `tag tag-${card.status.toLowerCase()}`, title: STATUS_HELP[card.status] }, card.status)),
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
      row("Last read", card.lastChecked ? dateText(card.lastChecked) : "Not opened yet")),
    card.note && h("p", { class: "hint" }, card.note),
    h("p", { class: "hint", "data-visible": String(card.childVisible) },
      card.childVisible ? `${student.nickname} can see this.` : `Hidden from ${student.nickname} until you check it.`),
    toggle);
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
      h("p", { class: "hint" }, `Only you see this. ${student.nickname} sees a place only once you have checked it.`),
      cards.length === 0
        ? h("p", { "data-no-cards": "" }, pack.partnersNote ?? "We haven't found verified partners for this yet.")
        : cards.map((card) => cardArticle(student, app, pack, card)),
      pack.checkedNotUsed && h("details", { class: "part-why" },
        h("summary", {}, "Looked at and left out"),
        h("p", { class: "hint" }, pack.checkedNotUsed)),
      pack.review && h("p", { class: "hint" }, pack.review)));
}
