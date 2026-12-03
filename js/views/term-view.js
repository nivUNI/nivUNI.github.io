// This term: starter questions and the strength guide, for parent and student.

import { field, flap, h, select } from "../dom.js";
import {
  CAVEAT, CHILD_QUESTIONS, GOOD_SIGNS, INTEREST_PROMPTS, MAX_PICKS, MILESTONES, PARENT_QUESTIONS,
  REVIEW_NOTE, STRENGTHS, THEMES, WHEN_STUCK, WHEN_TO_STOP,
} from "../../data/guidance.js";
import { live } from "../entries.js";
import { setAnswer, tagsFor } from "../interests.js";
import { chooseStrength, currentStrength, guideFor, guideWeek } from "../strengths.js";
import { currentTerm, planTerm, themeFor } from "../terms.js";
import { exampleCard } from "./example-view.js";
import { shown } from "../../data/pilot.js";

const answered = (answers) => Object.values(answers).some((value) => value.trim());

function answerBox(id, value) {
  return h("textarea", { id, class: "control", rows: "2", maxlength: "2000", value });
}

const valuesOf = (boxes) => Object.fromEntries(boxes.map(([key, box]) => [key, box.value.trim()]));

// One tap question: up to MAX_PICKS option buttons. picks maps a question key to a Set of tags.
function tapQuestion(prompt, picks) {
  const chosen = picks[prompt.key];
  const note = h("p", { class: "hint", role: "status" });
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
    },
  }, option.label));
  return h("fieldset", { class: "field", "data-question": prompt.key },
    h("legend", { class: "field-label" }, prompt.label),
    prompt.hint && h("p", { class: "hint" }, prompt.hint),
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
  const problem = h("p", { class: "banner banner-error", role: "alert", hidden: "" });
  const showOwn = () => { ownField.hidden = pick.value !== "own"; };
  pick.addEventListener("change", showOwn);
  showOwn();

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
        onSave(fields);
      },
    },
    h("p", { class: "hint" }, "Tap up to three for each, or skip any. Describe what you have seen them do, not what they are."),
    INTEREST_PROMPTS.map((q) => tapQuestion(q, picks)),
    shown("strength") && field("Early strength to build on", pick, "Your best guess. You can change it at any time."),
    shown("strength") && ownField,
    h("h3", { class: "row-title" }, "Anything else"),
    h("p", { class: "hint" }, "In your own words. These stay on this device."),
    boxes.map(([key, box]) => field(PARENT_QUESTIONS.find((q) => q.key === key).label, box)),
    problem,
    h("div", { class: "actions" }, h("button", { type: "submit", class: "btn btn-primary" }, "Save answers")),
  );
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
    strength && shown("strength") && parentStep(strength, ui, now),
    !done && h("section", { class: "card stack" },
      h("h2", { class: "section-title" }, "Starter questions"), parentQuestions(student, onSave)),
    done && flap(ui.open, "term-parent", shown("strength") ? "Strength and starter answers" : "Starter answers", parentQuestions(student, onSave)),
    answered(student.starter.child) &&
      flap(ui.open, "term-child", "What your child said", childAnswers(student)),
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
  const boxes = CHILD_QUESTIONS.map((q) => [q.key, answerBox(`child-${q.key}`, student.starter.child[q.key])]);
  const steps = boxes.map(([, box], i) => field(CHILD_QUESTIONS[i].label, box));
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
    if (focus) boxes[at][1].focus();
  }
  show(0, false);
  return h(
    "form",
    {
      class: "form",
      onsubmit: (event) => {
        event.preventDefault();
        if (at < steps.length - 1) show(at + 1, true);
        else onSave({ starter: { ...student.starter, child: valuesOf(boxes) } });
      },
    },
    count,
    steps,
    h("p", { class: "hint" }, "You can leave one empty. Your parent can read your answers."),
    h("div", { class: "actions" }, back, next),
  );
}

// Student, first run: the starter questions, until they are answered.
export function studentStarter(student, onSave) {
  if (answered(student.starter.child)) return null;
  return h("section", { class: "card stack" }, childQuestions(student, onSave));
}

// Student: change the starter answers, folded away.
export function studentAnswers(student, ui, onSave) {
  return answered(student.starter.child)
    ? flap(ui.open, "child-answers", "Change my answers", childQuestions(student, onSave))
    : null;
}

// Student: this week's step for the strength being built.
export function studentStep(student, ui, now = new Date()) {
  const strength = currentStrength(student);
  if (!shown("strength") || !strength || !answered(student.starter.child)) return null;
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
