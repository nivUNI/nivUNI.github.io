// This term: starter questions and the strength guide, for parent and student.

import { field, flap, h, select } from "../dom.js";
import {
  CAVEAT, CHILD_QUESTIONS, CHILD_TAP_PROMPTS, GOOD_SIGNS, OPPORTUNITIES, INTEREST_PROMPTS, MAX_PICKS, MILESTONES, PARENT_QUESTIONS,
  REVIEW_NOTE, STRENGTHS, THEMES, WHEN_STUCK, WHEN_TO_STOP,
} from "../../data/guidance.js";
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

function parentQuestions(student, onSave) {
  const picks = Object.fromEntries(INTEREST_PROMPTS.map((q) => [q.key, new Set(tagsFor(student, q.key))]));
  const boxes = PARENT_QUESTIONS.map((q) => [q.key, answerBox(`start-${q.key}`, student.starter.parent[q.key])]);
  const current = currentStrength(student);
  const pick = select("start-pick", current?.key ?? "", [
    ["", "Not sure yet"],
    ...STRENGTHS.map((s) => [s.key, s.label]),
  ]);
  const own = h("input", {
    id: "start-own", class: "control", maxlength: "200", value: current?.key === "own" ? current.label : "",
  });
  const ownField = field("Name the strength", own);
  // Worth growing next: chosen from what they avoid (the question above), kept
  // in step as the parent taps, so the same list is never asked twice.
  const growthPick = select("start-growth", currentOpportunity(student)?.key ?? "", []);
  const growthField = field("Worth growing next", growthPick,
    "Pick one of the things they avoid to share as something to grow gently. Your child sees why it matters and one small step.");
  const growthNone = h("p", { class: "hint", "data-growth-none": "" },
    "Worth growing next: tap what they avoid above, then pick one here to share.");
  const refreshGrowth = () => {
    const keep = growthPick.value || currentOpportunity(student)?.key || "";
    const avoided = OPPORTUNITIES.filter((o) => picks.avoids.has(`avoid:${o.key}`) || o.key === keep);
    growthPick.replaceChildren(...[["", "None for now"], ...avoided.map((o) => [o.key, o.label])]
      .map(([v, label]) => h("option", { value: v }, label)));
    growthPick.value = avoided.some((o) => o.key === keep) ? keep : "";
    growthField.hidden = avoided.length === 0;
    growthNone.hidden = avoided.length > 0;
  };
  refreshGrowth();
  const problem = h("p", { class: "banner banner-error", role: "alert", hidden: "" });
  const showOwn = () => { ownField.hidden = pick.value !== "own"; };
  pick.addEventListener("change", showOwn);
  showOwn();

  // Questions about the child first, then the parent-only ones, numbered 1..n
  // in that order so the parent always knows how many there are.
  const shared = INTEREST_PROMPTS.filter((q) => !q.parentOnly);
  const privateOnes = INTEREST_PROMPTS.filter((q) => q.parentOnly);
  const ordered = [...shared, ...privateOnes];
  const progress = h("span", { class: "q-progress mono", role: "status" });
  const showProgress = () => {
    const done = ordered.filter((q) => picks[q.key].size > 0).length;
    progress.textContent = `${done} of ${ordered.length} answered`;
  };
  showProgress();
  const ask = (q) => tapQuestion(q, picks, null, () => {
    showProgress();
    if (q.key === "avoids") refreshGrowth();
  }, { n: ordered.indexOf(q) + 1, of: ordered.length });
  // The free-text questions are optional, so they stay folded unless already answered.
  const extra = h("details", { class: "q-extra", open: answered(valuesOf(boxes)) || null },
    h("summary", {}, "Add notes in your own words (optional)"),
    h("div", { class: "stack" },
      h("p", { class: "hint" }, "These stay on this device."),
      boxes.map(([key, box]) => field(PARENT_QUESTIONS.find((q) => q.key === key).label, box))));

  return h(
    "form",
    {
      class: "form",
      onsubmit: (event) => {
        event.preventDefault();
        if (pick.value === "own" && !own.value.trim()) {
          problem.textContent = "Name the strength, or choose another option.";
          problem.hidden = false;
          return;
        }
        const fields = { starter: { ...student.starter, parent: valuesOf(boxes) } };
        // Each tap question replaces the parent's earlier answer to it.
        let withTags = student;
        for (const q of INTEREST_PROMPTS) {
          withTags = { ...withTags, interests: setAnswer(withTags, q.key, [...picks[q.key]], "parent") };
        }
        fields.interests = withTags.interests;
        // "Not sure yet" leaves any earlier guess as it is.
        if (shown("strength") && pick.value) fields.strengths = chooseStrength(student, pick.value, own.value);
        if (shown("strength")) fields.opportunities = chooseOpportunity(student, growthPick.value);
        onSave(fields);
      },
    },
    h("div", { class: "q-intro" },
      h("p", {}, `${ordered.length} quick questions. Tap up to ${MAX_PICKS} for each, or skip any.`),
      progress),
    h("p", { class: "hint" }, "Describe what you have seen them do, not what they are."),
    part("What you see them do", null, shared.map(ask)),
    part("Only you see these", "Never shown to your child. Nothing leaves the family without your yes.", privateOnes.map(ask)),
    shown("strength") && part("Your read", "Your best guess. You can change it at any time.", [
      field("Early strength to build on", pick),
      ownField,
      growthField,
      growthNone,
    ]),
    extra,
    problem,
    h("div", { class: "actions" }, h("button", { type: "submit", class: "btn btn-primary" }, "Save answers")),
  );
}

// A titled group of questions inside the starter form.
function part(title, hint, children) {
  return h("section", { class: "q-part" },
    h("h3", { class: "q-part-title" }, title),
    hint && h("p", { class: "hint" }, hint),
    children);
}

function parentStep(strength, ui, now) {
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
      { class: "card stack step-card" },
      h("span", { class: "mono step-when" }, `Week ${number} of ${guide.weeks.length}`),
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
  const growth = opportunity && opportunityFor(opportunity.key);
  const childTapped = compareAnswers(student).some((r) => r.child.length > 0);
  const said = (part) => part.sharedAt && h("span", { class: "mono", "data-says": part.childSays ?? "none" },
    ` · ${student.nickname}: ${part.childSays ? SAYS[part.childSays] : "no answer yet"}`);
  const sharedOn = [strength, opportunity].filter((p) => p?.sharedAt).map((p) => p.sharedAt).sort().pop();
  const anyNotMe = [strength, opportunity].some((p) => p?.childSays === "not_me");
  return h("section", { class: "card stack", "data-noticed": "", "aria-label": "What we noticed" },
    h("h2", { class: "section-title" }, "What we noticed"),
    h("p", { class: "hint" }, `Your answers and ${student.nickname}'s, side by side. Where they differ is often the most useful part to talk about.`),
    sideBySide(student),
    !childTapped && h("p", { class: "hint" }, `${student.nickname} hasn't answered yet. They see the questions in My project.`),
    !anything && h("p", {}, "Pick a strength, and if you like something worth growing, in the answers below. Then share them."),
    strength && h("p", {}, h("strong", {}, "Strength to build on: "), strength.label, said(strength)),
    opportunity && h("p", {}, h("strong", {}, "Worth growing next: "), growth.label, said(opportunity)),
    opportunity && !growth.reviewed && h("p", { class: "hint" },
      `${student.nickname} won't see "worth growing" yet: its wording is still being checked.`),
    sharedOn && !unshared && h("p", { class: "hint" }, `Shared with ${student.nickname} on ${dateText(sharedOn)}.`),
    anything && (unshared || anyNotMe) && h("div", { class: "actions" },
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

function milestones() {
  return h(
    "section",
    { class: "card stack" },
    h("h2", { class: "subhead" }, "No-pressure milestones"),
    h("dl", { class: "milestones" }, MILESTONES.map((m) => [h("dt", {}, m.ages), h("dd", {}, m.focus)])),
  );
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
  return h("section", { class: "card theme-line", "aria-label": "This term's theme" },
    h("p", {}, term
      ? [h("span", { "aria-hidden": "true" }, `${theme.icon} `), h("strong", {}, theme.label),
        term.experiments[0] ? ` · ${term.experiments[0]}` : ""]
      : `No theme yet. ${student.nickname} picks one in their own view.`),
    app && h("button", {
      type: "button", class: "btn", onclick: () => app.openParent("record"),
    }, "See it in Child"));
}

// Right after a student is added (and from Needs you): the starter questions on
// their own screen, so the child's first thing to make is ready (MoSCoW Must,
// docs/AUDIT.md). The same form as in This term; nothing is asked twice.
export function firstQuestions(student, { onSave, onSkip }) {
  return h("section", { class: "card stack first-questions", "data-onboard": "questions", "aria-label": "First questions" },
    h("span", { class: "mono" }, "One minute"),
    h("h2", { class: "section-title" }, `What does ${student.nickname} like doing?`),
    h("p", {}, `Your answers pick ${student.nickname}'s first thing to make. ` +
      "Answers marked \"Only you see this\" are never shown to your child. You can change everything later in Home → This term."),
    parentQuestions(student, onSave),
    h("div", { class: "actions" }, h("button", { type: "button", class: "btn", onclick: onSkip }, "Skip for now")));
}

export function parentTerm(student, { ui, onSave, app, now = new Date() }) {
  const strength = currentStrength(student);
  const term = currentTerm(student);
  const done = answered(student.starter.parent) || strength || live(student.interests).length > 0;
  return h(
    "div",
    { class: "stack term" },
    themeLine(student, term, app),
    shown("strength") && noticedCard(student, onSave),
    strength && shown("strength") && parentStep(strength, ui, now),
    !done && h("section", { class: "card stack" },
      h("h2", { class: "section-title" }, "Starter questions"), parentQuestions(student, onSave)),
    done && flap(ui.open, "term-parent", shown("strength") ? "Strength and starter answers" : "Starter answers", parentQuestions(student, onSave)),
    answered(student.starter.child) &&
      flap(ui.open, "term-child", "What your child wrote", childAnswers(student)),
    milestones(),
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
    example.replaceChildren(...[app && key && exampleCard(student, app, key, { forParent: false })].filter(Boolean));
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
  if (childHasAnswered(student)) return null;
  return h("section", { class: "card stack" }, childQuestions(student, onSave));
}

// Student, Today: a pointer to the starter questions until they are answered
// (they live in My project, which a child may not open first).
export function studentQuestionsNudge(student, app) {
  if (childHasAnswered(student)) return null;
  return h("section", { class: "card stack", "data-nudge": "child-questions", "aria-label": "Questions about you" },
    h("span", { class: "mono" }, "One minute"),
    h("p", {}, "A few quick taps about what you like doing."),
    h("div", { class: "actions" },
      h("button", { type: "button", class: "btn btn-primary", onclick: () => app.openStudent("project") }, "Answer them")));
}

// Student: change the starter answers, folded away.
export function studentAnswers(student, ui, onSave) {
  return childHasAnswered(student)
    ? flap(ui.open, "child-answers", "Change my answers", childQuestions(student, onSave))
    : null;
}

// Student: this week's step for the strength being built.
export function studentStep(student, ui, now = new Date()) {
  const strength = currentStrength(student);
  // The weekly step starts once the parent has shared the strength with the child.
  if (!shown("strength") || !strength?.sharedAt || !childHasAnswered(student)) return null;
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
    h("p", { class: "hint" }, "From your answers and your parent's. You know yourself best, so say if it's not you."),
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
