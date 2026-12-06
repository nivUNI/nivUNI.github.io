// This term: starter questions and the strength guide, for parent and student.

import { field, flap, h, select } from "../dom.js";
import {
  CAVEAT, CHILD_QUESTIONS, CHILD_TAP_PROMPTS, FIRST_CARDS, FIRST_CARDS_REVIEWED, FIRST_MAX_PICKS, FIRST_OWN_WORDS, GOOD_SIGNS,
  GROW_OPTIONS, INTEREST_PROMPTS, MAX_PICKS, MILESTONES, NOT_SURE, REACH_AREAS, REVIEW_NOTE, THEMES, WHEN_STUCK, WHEN_TO_STOP,
} from "../../data/guidance.js";
import { menuControl } from "./menu-view.js";
import { live } from "../entries.js";
import { setAnswer, tagsFor } from "../interests.js";
import { chooseStrength, currentStrength, guideFor, guideWeek } from "../strengths.js";
import {
  answerNoticed, childHasAnswered, childToAnswer, chooseOpportunity, compareAnswers, currentOpportunity,
  noticedForChild, noticedState, opportunityFor, shareNoticed,
} from "../noticed.js";
import { currentTerm, planTerm, themeFor } from "../terms.js";
import { exampleCard } from "./example-view.js";
import { shown } from "../../data/pilot.js";
import { canSeeUniversities } from "../branch.js";

const answered = (answers) => Object.values(answers).some((value) => value.trim());

const dateText = (iso) =>
  new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });

function answerBox(id, value) {
  return h("textarea", { id, class: "control", rows: "2", maxlength: "2000", value });
}

const valuesOf = (boxes) => Object.fromEntries(boxes.map(([key, box]) => [key, box.value.trim()]));

// One tap question: up to MAX_PICKS option buttons. picks maps a question key to a Set of tags.
// With place ({ n, of }) the question is numbered and shows how many are picked.
function tapQuestion(prompt, picks, legendId = null, onChange = null, place = null) {
  const chosen = picks[prompt.key];
  const note = h("p", { class: "hint", role: "status" });
  const count = place && h("span", { class: "q-count", "aria-hidden": "true" });
  const showCount = () => {
    if (!count) return;
    count.textContent = chosen.size ? `${chosen.size} of ${MAX_PICKS}` : "";
  };
  showCount();
  const buttons = prompt.options.map((option) => h("button", {
    type: "button", class: "toggle", "data-tag": option.tag, "aria-pressed": String(chosen.has(option.tag)),
    onclick: () => {
      if (chosen.has(option.tag)) chosen.delete(option.tag);
      else if (chosen.size >= MAX_PICKS) {
        note.textContent = `Pick up to ${MAX_PICKS}. Tap one to remove it first.`;
        return;
      } else chosen.add(option.tag);
      note.textContent = "";
      buttons.forEach((b) => b.setAttribute("aria-pressed", String(chosen.has(b.dataset.tag))));
      showCount();
      onChange?.();
    },
  }, option.label));
  const legend = place
    ? h("legend", { class: "field-label q-legend", id: legendId },
      h("span", { class: "q-num" }, `${place.n}`), h("span", {}, prompt.label), count)
    : h("legend", { class: "field-label", id: legendId }, prompt.label);
  return h("fieldset", { class: place ? "field q-block" : "field", "data-question": prompt.key },
    legend,
    prompt.hint && !place && h("p", { class: "hint" }, prompt.hint),
    h("div", { class: "toggle-group" }, buttons),
    note);
}

// ---- The 4-card first questions (PRD A1, 5 Dec 2026) ----
// One card per screen: big tap tiles, "2 of 4", Back, Skip and Next. Up to two
// picks a card, with "Not sure yet" on its own. Answers are saved together at
// the end, with one optional line in the parent's own words. Card 4 shows the
// menu control from Child → What can show up (its one home), on a draft that is
// saved with the rest.

// Tap tiles for one card. set holds the picked tags; options may carry a
// `notice` line under the label. "Not sure yet" clears the others, and the
// others clear it.
// other ({ id, value }) adds a "Something else?" line for the parent's own words;
// typing in it clears "Not sure yet".
function tiles(name, options, set, onChange, { max = FIRST_MAX_PICKS, other = null, extra = null, grid = false } = {}) {
  const note = h("p", { class: "hint", role: "status" });
  const all = [...options, NOT_SURE];
  // grid: equal boxes, four to a row on wide screens (questions 2 and 3).
  const buttons = all.map((o) => h("button", {
    type: "button", class: o.tag === NOT_SURE.tag ? "toggle tile tile-unsure" : "toggle tile",
    "data-tag": o.tag, "aria-pressed": String(set.has(o.tag)),
    onclick: () => {
      note.textContent = "";
      if (set.has(o.tag)) set.delete(o.tag);
      else if (o.tag === NOT_SURE.tag) { set.clear(); set.add(o.tag); }
      else {
        set.delete(NOT_SURE.tag);
        if (set.size >= max) {
          note.textContent = `Pick up to ${max}. Tap one to remove it first.`;
          return;
        }
        set.add(o.tag);
      }
      buttons.forEach((b) => b.setAttribute("aria-pressed", String(set.has(b.dataset.tag))));
      onChange?.();
    },
  }, h("span", { class: "tile-label" }, o.label), o.notice && h("span", { class: "tile-sub" }, o.notice)));
  const otherBox = other && h("input", {
    id: other.id, class: "control", maxlength: "200", value: other.value,
    placeholder: "Something else? Type it here (optional)", "aria-label": `${name} Something else`,
    oninput: () => {
      if (!otherBox.value.trim() || !set.has(NOT_SURE.tag)) return;
      set.delete(NOT_SURE.tag);
      buttons.forEach((b) => b.setAttribute("aria-pressed", String(set.has(b.dataset.tag))));
      onChange?.();
    },
  });
  return {
    node: h("div", { class: "stack tiles-first" },
      h("div", { class: grid ? "tile-grid-first is-grid" : "tile-grid-first", role: "group", "aria-label": name }, buttons),
      note, extra, otherBox),
    other: otherBox,
  };
}

const areaOf = (tag) => REACH_AREAS.find((a) => a.tag === tag);

function firstCards(student, onSave) {
  const name = student.nickname;
  const picks = {
    longTime: new Set(tagsFor(student, "longTime").filter((t) => t.startsWith("area:") || t === NOT_SURE.tag)),
    makes: new Set(tagsFor(student, "makes")),
    goodAt: new Set(tagsFor(student, "goodAt")),
    avoids: new Set(tagsFor(student, "avoids").filter((t) => GROW_OPTIONS.some((o) => o.tag === t) || t === NOT_SURE.tag)),
  };
  // The narrowing picks that belong to an area still picked; single-kind areas add theirs.
  const narrowed = () => {
    const areas = [...picks.longTime].map(areaOf).filter(Boolean);
    const offered = new Set(areas.flatMap((a) => (a.narrow.length > 1 ? a.narrow.map((o) => o.tag) : [])));
    const auto = areas.filter((a) => a.narrow.length === 1).map((a) => a.narrow[0].tag);
    return [...new Set([...[...picks.makes].filter((t) => offered.has(t)), ...auto])];
  };
  const withPicks = (base) => {
    let next = base;
    const set = (q, tags) => { next = { ...next, interests: setAnswer(next, q, tags, "parent") }; };
    set("longTime", [...picks.longTime]);
    set("makes", narrowed());
    set("goodAt", [...picks.goodAt]);
    set("avoids", [...picks.avoids]);
    return next;
  };

  // Card 1: areas, then "Which kind?" for each area picked that has more than one kind.
  const narrowBox = h("div", { class: "stack", "data-narrow": "" });
  const drawNarrow = () => {
    const areas = [...picks.longTime].map(areaOf).filter((a) => a && a.narrow.length > 1);
    narrowBox.replaceChildren(...areas.map((a) => h("div", { class: "stack", "data-narrow-area": a.tag },
      h("p", { class: "field-label" }, `${a.label}: which kind?`),
      h("div", { class: "toggle-group", role: "group", "aria-label": `${a.label}: which kind?` },
        a.narrow.map((o) => {
          const b = h("button", {
            type: "button", class: "toggle", "data-tag": o.tag, "aria-pressed": String(picks.makes.has(o.tag)),
            onclick: () => {
              if (picks.makes.has(o.tag)) picks.makes.delete(o.tag);
              else if (narrowed().filter((t) => a.narrow.some((n) => n.tag === t)).length < FIRST_MAX_PICKS) picks.makes.add(o.tag);
              b.setAttribute("aria-pressed", String(picks.makes.has(o.tag)));
            },
          }, o.label);
          return b;
        })))));
  };
  drawNarrow();
  const saved = student.starter.parent;
  const reach = tiles(FIRST_CARDS[0].title, REACH_AREAS, picks.longTime, drawNarrow,
    { extra: narrowBox, other: { id: "first-reach-other", value: saved.reachOther } });
  const good = tiles(FIRST_CARDS[1].title, (INTEREST_PROMPTS.find((q) => q.key === "goodAt")?.options ?? [])
    .filter((o) => o.tag !== NOT_SURE.tag), picks.goodAt, null, { grid: true, other: { id: "first-good-other", value: saved.goodAtOther } });
  const growTiles = tiles(FIRST_CARDS[2].title, GROW_OPTIONS, picks.avoids, null, { grid: true, other: { id: "first-grow-other", value: saved.growOther } });
  const cardReach = [reach.node];
  const cardGood = [good.node];
  const cardGrow = [growTiles.node];
  // Card 4: the menu, on a draft. Its "Fits your answers" tags use the picks so far.
  let draft = student;
  const menuBox = h("div", { "data-first-menu": "" });
  const drawMenu = () => menuBox.replaceChildren(menuControl(draft, (next) => {
    draft = next;
    drawMenu();
  }, { compact: true }));
  const own = h("textarea", { id: "first-own", class: "control", rows: "2", maxlength: "2000", value: student.starter.parent.unprompted });
  const cardMenu = [menuBox, field(FIRST_OWN_WORDS, own)];

  const bodies = [cardReach, cardGood, cardGrow, cardMenu];
  const cards = FIRST_CARDS.map((c, i) => h("section", { class: "first-card stack", "data-first-card": c.key, hidden: true },
    h("h3", { class: "section-title" }, c.key === "menu" ? `Which ideas can show up for ${name}?` : c.title),
    h("p", { class: "hint" }, c.why),
    bodies[i]));
  const count = h("span", { class: "mono", role: "status", "data-first-count": "" });
  const dots = cards.map(() => h("span"));
  const back = h("button", { type: "button", class: "btn", onclick: () => show(at - 1) }, "Back");
  const skip = h("button", { type: "button", class: "btn btn-quiet-ink first-skip", "data-first-skip": "", onclick: () => (at < cards.length - 1 ? show(at + 1) : save()) }, "Skip");
  const next = h("button", { type: "submit", class: "btn btn-primary" });
  let at = 0;
  function show(index) {
    at = Math.max(0, Math.min(cards.length - 1, index));
    if (FIRST_CARDS[at].key === "menu") {
      draft = { ...draft, interests: withPicks(student).interests };
      drawMenu();
    }
    cards.forEach((c, i) => { c.hidden = i !== at; });
    count.textContent = `${at + 1} of ${cards.length}`;
    dots.forEach((d, i) => d.classList.toggle("on", i <= at));
    back.hidden = at === 0;
    next.textContent = at === cards.length - 1 ? "Save answers" : "Next";
  }
  function save() {
    const answered = withPicks(student);
    const fields = {
      interests: answered.interests,
      packChoices: draft.packChoices,
      projects: draft.projects,
      starter: {
        ...student.starter,
        parent: {
          ...student.starter.parent,
          unprompted: own.value.trim(),
          reachOther: reach.other.value.trim(),
          goodAtOther: good.other.value.trim(),
          growOther: growTiles.other.value.trim(),
        },
      },
    };
    // Card 2's first skill is the first strength guess; card 3's first pick the area
    // worth growing. Both wait in "What we noticed" for the parent to share.
    const skill = [...picks.goodAt].find((t) => t.startsWith("skill:"))?.slice(6);
    if (shown("strength") && skill) fields.strengths = chooseStrength(student, skill, "");
    const grow = [...picks.avoids].find((t) => t.startsWith("avoid:"))?.slice(6);
    if (shown("strength") && grow) fields.opportunities = chooseOpportunity(student, grow);
    onSave(fields);
  }
  show(0);
  return h("form", {
    class: "form stack first-cards", "data-first-cards": "",
    onsubmit: (event) => {
      event.preventDefault();
      if (at < cards.length - 1) show(at + 1);
      else save();
    },
  },
  h("div", { class: "first-progress" },
    h("div", { class: "first-dots", "aria-hidden": "true" }, dots), count,
    h("span", { class: "hint" }, "About two minutes · tap what you have seen")),
  cards,
  // One footer row: Back, the draft note, then Skip and Next on the right.
  h("div", { class: "actions first-actions" }, back,
    !FIRST_CARDS_REVIEWED && h("span", { class: "hint first-draft", "data-first-draft": "" }, "Drafted by Claude · check first"),
    skip, next));
}

function parentStep(strength, ui, now, { quiet = false } = {}) {
  const guide = guideFor(strength.key);
  const number = guideWeek(strength.date, now, guide.weeks.length);
  const week = guide.weeks[number - 1];
  const later = guide.weeks.slice(number);
  return h(
    "section",
    { class: "stack" },
    h("h2", { class: "section-title" }, strength.label),
    h("p", { class: "hint" }, CAVEAT),
    h(
      "div",
      { class: quiet ? "quiet-section stack step-card" : "card stack step-card" },
      h("span", { class: "mono step-when" }, `Week ${number} of ${guide.weeks.length}`),
      guide.draft && h("span", { class: "tag tag-unverified", "data-draft": "" }, "Drafted by Claude · check first"),
      h("p", { class: "step-task" }, week.step),
      h("p", {}, `Ask: "${week.ask}"`),
    flap(
      ui.open, "term-more", "More",
      later.length > 0 && h("div", {}, h("h3", { class: "row-title" }, "Next"),
        h("ul", { class: "plain-list" }, later.map((w) => h("li", {}, w.step)))),
      h("p", {}, h("strong", {}, "When stuck: "), WHEN_STUCK),
      h("p", {}, h("strong", {}, "Good signs: "), GOOD_SIGNS),
      h("p", {}, h("strong", {}, "Not yet known: "), guide.notKnown),
      h("p", {}, h("strong", {}, "Change or stop: "), WHEN_TO_STOP),
      h("p", { class: "hint" }, REVIEW_NOTE),
    )),
  );
}

// Parent: the child's and the parent's tap answers side by side, then what the
// parent picked and a button to share it (docs/SPEC_DISCOVERY.md, 4 Dec 2026).
function sideBySide(student) {
  const rows = compareAnswers(student).filter((r) => r.match !== "none");
  const marks = { same: "Same", different: "Different" };
  const list = (items) => (items.length ? items.join(", ") : "No answer yet");
  if (!rows.length) return null;
  return h("dl", { class: "answers side-by-side" }, rows.map((r) => [
    h("dt", {}, r.label, " ", marks[r.match] && h("span", { class: "tag", "data-match": r.match }, marks[r.match])),
    h("dd", {}, h("span", { class: "mono" }, "You: "), list(r.parent)),
    h("dd", {}, h("span", { class: "mono" }, `${student.nickname}: `), list(r.child)),
  ]));
}

const SAYS = { yes: "Sounds like me", not_me: "That's not me" };

function noticedCard(student, onSave) {
  const { strength, opportunity, unshared, anything } = noticedState(student);
  // Hidden until there is a guess (owner, 6 Dec 2026): before that it only
  // pointed at the four questions under it.
  if (!anything) return null;
  const growth = opportunity && opportunityFor(opportunity.key);
  const childTapped = compareAnswers(student).some((r) => r.child.length > 0);
  const said = (part) => part.sharedAt && h("span", { class: "mono", "data-says": part.childSays ?? "none" },
    ` · ${student.nickname}: ${part.childSays ? SAYS[part.childSays] : "no answer yet"}`);
  const sharedOn = [strength, opportunity].filter((p) => p?.sharedAt).map((p) => p.sharedAt).sort().pop();
  const anyNotMe = [strength, opportunity].some((p) => p?.childSays === "not_me");
  return h("section", { class: "card stack", "data-noticed": "", "aria-label": "What we noticed" },
    h("h2", { class: "section-title" }, "What we noticed"),
    shown("childQuestions")
      ? [h("p", { class: "hint" }, `Your answers and ${student.nickname}'s, side by side. Where they differ is often the most useful part to talk about.`),
        sideBySide(student),
        !childTapped && h("p", { class: "hint" }, `${student.nickname} hasn't answered yet. They see the questions in My project.`)]
      : h("p", { class: "hint" }, `A first guess from your answers, not a verdict: ${student.nickname} can say "That's not me", and what they pick and finish will tell you more.`),
    strength && h("p", {}, h("strong", {}, "Strength to build on: "), strength.label, said(strength)),
    opportunity && h("p", {}, h("strong", {}, "Worth growing next: "), growth.label, said(opportunity)),
    opportunity && !growth.reviewed && h("p", { class: "hint" },
      `${student.nickname} won't see "worth growing" yet: its wording is still being checked.`),
    sharedOn && !unshared && h("p", { class: "hint" }, `Shared with ${student.nickname} on ${dateText(sharedOn)}.`),
    (unshared || anyNotMe) && h("div", { class: "actions" },
      h("button", {
        type: "button", class: "btn btn-primary", onclick: () => onSave(shareNoticed(student)),
      }, unshared ? `Share with ${student.nickname}` : "Ask again")));
}

function childAnswers(student) {
  const given = CHILD_QUESTIONS.filter((q) => student.starter.child[q.key]);
  return h(
    "dl",
    { class: "answers" },
    given.map((q) => [h("dt", {}, q.label), h("dd", {}, student.starter.child[q.key])]),
  );
}

// Reference, so folded (rule C3) and unboxed (rule C4).
function milestones(ui) {
  return flap(ui.open, "term-milestones", "No-pressure milestones",
    h("dl", { class: "milestones" }, MILESTONES.map((m) => [h("dt", {}, m.ages), h("dd", {}, m.focus)])));
}

// Theme cards. Tapping one shows an idea and reveals the fields under it.
function themeCards(selected, onChoose) {
  const idea = h("p", { class: "hint", "aria-live": "polite" });
  const cards = THEMES.map((theme) => h(
    "button",
    { type: "button", class: "theme-card", "data-theme-key": theme.key, onclick: () => choose(theme.key) },
    h("span", { class: "theme-icon", "aria-hidden": "true" }, theme.icon),
    theme.label,
  ));
  function choose(key) {
    cards.forEach((card, i) => card.setAttribute("aria-pressed", String(THEMES[i].key === key)));
    idea.textContent = key ? `Idea: ${themeFor(key).idea}` : "Tap a card to see an idea.";
    onChoose(key);
  }
  return { choose: () => choose(selected), nodes: [h("div", { class: "theme-grid" }, cards), idea] };
}

// The student picks the theme (in their own view); the parent sees it here as
// one line, with a way to the Child tab.
function themeLine(student, term, app) {
  const theme = term && themeFor(term.theme);
  return h("section", { class: "quiet-section theme-line", "aria-label": "This term's theme" },
    h("p", {}, term
      ? [h("span", { "aria-hidden": "true" }, `${theme.icon} `), h("strong", {}, theme.label),
        term.experiments[0] ? ` · ${term.experiments[0]}` : ""]
      : `No theme yet. ${student.nickname} picks one in their own view.`),
    app && h("button", {
      type: "button", class: "btn", onclick: () => app.openParent("record"),
    }, "See it in Child"));
}

// Right after a student is added (and from Needs you): the 4-card first
// questions on their own screen, so the child's first ideas are ready (MoSCoW
// Must, docs/AUDIT.md). The same cards as in This term; nothing is asked twice.
export function firstQuestions(student, { onSave, onSkip }) {
  return h("section", { class: "card stack first-questions", "data-onboard": "questions", "aria-label": "First questions" },
    h("h2", { class: "section-title" }, `What does ${student.nickname} like doing?`),
    h("p", {}, `Your answers pick ${student.nickname}'s first ideas. Only you answer; ${student.nickname} can say "That's not me" later. ` +
      "You can change everything in Child, under What we noticed."),
    firstCards(student, onSave),
    h("div", { class: "actions" }, h("button", { type: "button", class: "btn", onclick: onSkip }, "Skip for now")));
}

// Parent, Home: this week's step for the strength being built, or null. It is
// the primary card when nothing waits in Needs you, and quiet otherwise.
export function parentWeekly(student, { ui, quiet = false, now = new Date() }) {
  const strength = currentStrength(student);
  return strength && shown("strength") ? parentStep(strength, ui, now, { quiet }) : null;
}

// Parent, Home (below the fold): the term's theme as one line, then the
// milestones, folded. Context only, so neither is a card.
export function homeContext(student, { ui, app }) {
  return [themeLine(student, currentTerm(student), app), milestones(ui)];
}

// Parent, Child (top): understanding the child (SPEC_V1 step 1). "What we
// noticed", the four questions (open until answered, then folded) and what the
// child wrote. Moved off Home in the UI audit, 5 Dec 2026.
export function parentUnderstand(student, { ui, onSave }) {
  const strength = currentStrength(student);
  const done = answered(student.starter.parent) || strength || live(student.interests).length > 0;
  return h(
    "div",
    { class: "stack", "data-understand": "" },
    shown("strength") && noticedCard(student, onSave),
    !done && h("section", { class: "card stack" },
      h("h2", { class: "section-title" }, "Four quick questions"), firstCards(student, onSave)),
    done && flap(ui.open, "term-parent", "Your answers to the four questions", firstCards(student, onSave)),
    shown("childQuestions") && answered(student.starter.child) &&
      flap(ui.open, "term-child", "What your child wrote", childAnswers(student)),
  );
}

// The child picks a theme from cards and says what they will try.
export function themePicker(student, onSave, prefix = "child", app = null) {
  const term = currentTerm(student);
  let chosen = term?.theme ?? null;
  // The one place a theme's real example is shown, under the card picked.
  const example = h("div", { class: "stack", "aria-live": "polite" });
  const trying = h("input", {
    id: `${prefix}-experiment`, class: "control", maxlength: "200", value: term?.experiments[0] ?? "",
  });
  const problem = h("p", { class: "banner banner-error", role: "alert", hidden: "" });
  const details = h(
    "div",
    { class: "stack" },
    field("What will you try?", trying),
    problem,
    h("div", { class: "actions" }, h("button", { type: "submit", class: "btn btn-primary" }, "Save my choice")),
  );
  const picker = themeCards(chosen, (key) => {
    chosen = key;
    details.hidden = !key;
    // The examples come from university admissions pages, so a child sees them
    // only once universities are shown to them (PRD J1).
    example.replaceChildren(...[app && key && canSeeUniversities(student) && exampleCard(student, app, key, { forParent: false })].filter(Boolean));
  });
  picker.choose();
  return h(
    "form",
    {
      class: "form",
      onsubmit: (event) => {
        event.preventDefault();
        if (!chosen || !trying.value.trim()) {
          problem.textContent = "Say what you will try.";
          problem.hidden = false;
          return;
        }
        // A second experiment added by a parent is kept.
        const experiments = [trying.value, term?.experiments[1] ?? ""];
        onSave({ terms: planTerm(student, { theme: chosen, experiments }) });
      },
    },
    h("h2", { class: "section-title" }, "Pick a theme"),
    picker.nodes,
    example,
    details,
  );
}

// One question on screen at a time. Answers are saved together at the end.
function childQuestions(student, onSave) {
  const picks = Object.fromEntries(CHILD_TAP_PROMPTS.map((q) => [q.key, new Set(tagsFor(student, q.key, "student"))]));
  const taps = CHILD_TAP_PROMPTS.map((q) => tapQuestion({ ...q, hint: "Tap up to three, or none." }, picks, `child-tap-${q.key}`));
  const boxes = CHILD_QUESTIONS.map((q) => [q.key, answerBox(`child-${q.key}`, student.starter.child[q.key])]);
  const steps = [...taps, ...boxes.map(([, box], i) => field(CHILD_QUESTIONS[i].label, box))];
  const focusOn = (i) => (i < taps.length ? taps[i].querySelector("button") : boxes[i - taps.length][1]);
  const count = h("span", { class: "mono" });
  let at = 0;
  const back = h("button", { type: "button", class: "btn", onclick: () => show(at - 1, true) }, "Back");
  const next = h("button", { type: "submit", class: "btn btn-primary" });
  function show(index, focus) {
    at = index;
    steps.forEach((step, i) => { step.hidden = i !== at; });
    count.textContent = `Question ${at + 1} of ${steps.length}`;
    back.hidden = at === 0;
    next.textContent = at === steps.length - 1 ? "Save" : "Next";
    if (focus) focusOn(at).focus();
  }
  show(0, false);
  return h(
    "form",
    {
      class: "form",
      onsubmit: (event) => {
        event.preventDefault();
        if (at < steps.length - 1) show(at + 1, true);
        else {
          // Each tap question replaces the child's earlier answer to it.
          let withTags = student;
          for (const q of CHILD_TAP_PROMPTS) {
            withTags = { ...withTags, interests: setAnswer(withTags, q.key, [...picks[q.key]], "student") };
          }
          onSave({ starter: { ...student.starter, child: valuesOf(boxes) }, interests: withTags.interests });
        }
      },
    },
    count,
    steps,
    h("p", { class: "hint" }, "You can skip any. Your parent can read your answers."),
    h("div", { class: "actions" }, back, next),
  );
}

// Student, first run: the starter questions, until they are answered.
export function studentStarter(student, onSave) {
  if (!shown("childQuestions") || childHasAnswered(student)) return null;
  return h("section", { class: "card stack" }, childQuestions(student, onSave));
}

// Student, Today: a pointer to the starter questions until they are answered
// (they live in My project, which a child may not open first).
export function studentQuestionsNudge(student, app) {
  if (!shown("childQuestions") || childHasAnswered(student)) return null;
  return h("section", { class: "card stack", "data-nudge": "child-questions", "aria-label": "Questions about you" },
    h("span", { class: "mono" }, "One minute"),
    h("p", {}, "A few quick taps about what you like doing."),
    h("div", { class: "actions" },
      h("button", { type: "button", class: "btn btn-primary", onclick: () => app.openStudent("project") }, "Answer them")));
}

// Student: change the starter answers, folded away.
export function studentAnswers(student, ui, onSave) {
  return shown("childQuestions") && childHasAnswered(student)
    ? flap(ui.open, "child-answers", "Change my answers", childQuestions(student, onSave))
    : null;
}

// Student: this week's step for the strength being built.
export function studentStep(student, ui, now = new Date()) {
  const strength = currentStrength(student);
  // The weekly step starts once the parent has shared the strength with the child.
  if (!shown("strength") || !strength?.sharedAt || (shown("childQuestions") && !childHasAnswered(student))) return null;
  const guide = guideFor(strength.key);
  const number = guideWeek(strength.date, now, guide.weeks.length);
  const week = guide.weeks[number - 1];
  return h(
    "section",
    { class: "card stack step-card" },
    h("span", { class: "mono step-when" },
      `Week ${number} of ${guide.weeks.length} · Building: ${strength.label}`),
    h("h2", { class: "step-task" }, week.task),
    h("p", {}, week.question),
    flap(ui.open, "child-stuck", "Stuck?",
      h("p", {}, "Breathe, say what you know, try one small step, then ask.")),
  );
}

// Student: "Here's what we noticed", once a parent has shared it. On Today
// while an answer is waiting (today: true), and always in My project.
export function studentNoticed(student, onSave, { today = false } = {}) {
  if (!shown("strength")) return null;
  const { strength, opportunity } = noticedForChild(student);
  if (!strength && !opportunity) return null;
  if (today && !childToAnswer(student)) return null;
  const answer = (kind, part) => h("div", { class: "toggle-group" }, Object.entries(SAYS).map(([says, label]) => h("button", {
    type: "button", class: "toggle", "data-says": says, "aria-pressed": String(part.childSays === says),
    onclick: () => onSave(answerNoticed(student, kind, part.id, says)),
  }, label)));
  const growth = opportunity && opportunityFor(opportunity.key);
  const notMe = [strength, opportunity].some((p) => p?.childSays === "not_me");
  return h("section", { class: "card stack", "data-noticed-child": "", "aria-label": "Here's what we noticed" },
    h("h2", { class: "section-title" }, "Here's what we noticed"),
    h("p", { class: "hint" }, shown("childQuestions")
      ? "From your answers and your parent's. You know yourself best, so say if it's not you."
      : "Your parent's first guess. You know yourself best, so say if it's not you."),
    strength && h("div", { class: "stack" },
      h("span", { class: "mono" }, "Something you're good at"),
      h("h3", { class: "row-title" }, strength.label),
      answer("strengths", strength)),
    opportunity && h("div", { class: "stack" },
      h("span", { class: "mono" }, "Worth growing next"),
      h("h3", { class: "row-title" }, growth.label),
      h("ul", { class: "plain-list" }, growth.why.map((line) => h("li", {}, line))),
      h("p", {}, h("strong", {}, "One small step: "), growth.step),
      answer("opportunities", opportunity)),
    notMe && h("p", { class: "hint" }, "Thanks for saying. Talk about it with your parent. They can change it."));
}
