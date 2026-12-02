// This term: starter questions and the strength guide, for parent and student.

import { field, flap, h, select } from "../dom.js";
import {
  CAVEAT, CHILD_QUESTIONS, CONTACT_NOTE, GOOD_SIGNS, MILESTONES, PARENT_QUESTIONS, REVIEW_NOTE,
  STRENGTHS, THEMES, WHEN_STUCK, WHEN_TO_STOP,
} from "../../data/guidance.js";
import { chooseStrength, currentStrength, guideFor, guideWeek } from "../strengths.js";
import { currentTerm, dayText, planTerm, themeFor } from "../terms.js";
import { profileLink } from "./record-view.js";

const answered = (answers) => Object.values(answers).some((value) => value.trim());

function answerBox(id, value) {
  return h("textarea", { id, class: "control", rows: "2", maxlength: "2000", value });
}

const valuesOf = (boxes) => Object.fromEntries(boxes.map(([key, box]) => [key, box.value.trim()]));

function parentQuestions(student, onSave) {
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
        // "Not sure yet" leaves any earlier guess as it is.
        if (pick.value) fields.strengths = chooseStrength(student, pick.value, own.value);
        onSave(fields);
      },
    },
    field("Early strength to build on", pick, "Your best guess. You can change it at any time."),
    ownField,
    h("p", { class: "hint" }, "Skip any question you like. A line each is enough."),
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

function termSummary(term, heading) {
  const theme = themeFor(term.theme);
  const hours = term.weeklyMinutes / 60;
  return h(
    "section",
    { class: "card stack" },
    h("h2", { class: "subhead" }, heading),
    h("p", {}, h("span", { "aria-hidden": "true" }, `${theme.icon} `), h("strong", {}, theme.label)),
    term.experiments.length > 0 && h("ul", { class: "plain-list" }, term.experiments.map((e) => h("li", {}, e))),
    h("p", { class: "hint" }, `${hours} ${hours === 1 ? "hour" : "hours"} a week, until ${dayText(term.endDate)}.`),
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

export function parentPlanForm(student, { ui, onSave, now = new Date() }) {
  const term = currentTerm(student);
  const draft = term ?? planTerm(student, { theme: THEMES[0].key, experiments: [] }, now).at(-1);
  let chosen = term?.theme ?? null;
  const inputs = [0, 1].map((i) => h("input", {
    id: `term-experiment-${i}`, class: "control", maxlength: "200", value: draft.experiments[i] ?? "",
  }));
  const hours = h("input", {
    id: "term-hours", class: "control", type: "number", min: "0.5", max: "20", step: "0.5",
    value: String(draft.weeklyMinutes / 60),
  });
  const end = h("input", { id: "term-end", class: "control", type: "date", value: draft.endDate.slice(0, 10) });
  const problem = h("p", { class: "banner banner-error", role: "alert", hidden: "" });
  const details = h(
    "div",
    { class: "stack" },
    field("First experiment", inputs[0]),
    flap(ui.open, "term-details", "Second experiment, time and end date",
      field("Second experiment (optional)", inputs[1]),
      h("div", { class: "form-grid" }, field("Hours a week", hours), field("End date", end))),
    h("p", { class: "hint" }, CONTACT_NOTE),
    problem,
    h("div", { class: "actions" }, h("button", { type: "submit", class: "btn btn-primary" }, "Save term plan")),
  );
  const picker = themeCards(chosen, (key) => {
    chosen = key;
    details.hidden = !key;
  });
  picker.choose();
  const refuse = (text) => {
    problem.textContent = text;
    problem.hidden = false;
  };
  return h(
    "form",
    {
      class: "form",
      novalidate: "",
      onsubmit: (event) => {
        event.preventDefault();
        if (!chosen) return undefined;
        const minutes = Math.round(Number(hours.value) * 60);
        if (!(minutes >= 30 && minutes <= 1200)) return refuse("Enter between 0.5 and 20 hours a week.");
        if (!end.value) return refuse("Enter an end date.");
        if (end.value < draft.date.slice(0, 10)) return refuse("The end date is before the term starts.");
        return onSave({
          terms: planTerm(student, {
            theme: chosen,
            experiments: inputs.map((i) => i.value),
            weeklyMinutes: minutes,
            endDate: `${end.value}T00:00:00.000Z`,
          }),
        });
      },
    },
    picker.nodes,
    details,
  );
}

// The theme is chosen in one place only, the Child tab. Home shows one line
// about it, with a way there.
function themeLine(student, term, app) {
  const theme = term && themeFor(term.theme);
  return h("section", { class: "card theme-line", "aria-label": "This term's theme" },
    h("p", {}, term
      ? [h("span", { "aria-hidden": "true" }, `${theme.icon} `), h("strong", {}, theme.label),
        term.experiments[0] ? ` · ${term.experiments[0]}` : ""]
      : `No theme picked yet. Choose one with ${student.nickname} in Child.`),
    app && h("button", {
      type: "button", class: "btn", onclick: () => app.openParent("record"),
    }, term ? "See it in Child" : "Pick a theme"));
}

export function parentTerm(student, { ui, onSave, app, now = new Date() }) {
  const strength = currentStrength(student);
  const term = currentTerm(student);
  const done = answered(student.starter.parent) || strength;
  return h(
    "div",
    { class: "stack term" },
    themeLine(student, term, app),
    strength && parentStep(strength, ui, now),
    !done && h("section", { class: "card stack" },
      h("h2", { class: "section-title" }, "Starter questions"), parentQuestions(student, onSave)),
    done && flap(ui.open, "term-parent", "Strength and starter answers", parentQuestions(student, onSave)),
    answered(student.starter.child) &&
      flap(ui.open, "term-child", "What your child said", childAnswers(student)),
    milestones(),
  );
}

// The child picks a theme from cards and says what they will try.
function themePicker(student, onSave) {
  const term = currentTerm(student);
  let chosen = term?.theme ?? null;
  const trying = h("input", {
    id: "child-experiment", class: "control", maxlength: "200", value: term?.experiments[0] ?? "",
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

export function studentTerm(student, { ui, onSave, app, now = new Date() }) {
  if (!answered(student.starter.child)) {
    return h("div", { class: "stack term" },
      h("section", { class: "card stack" }, childQuestions(student, onSave)));
  }
  const answers = flap(ui.open, "child-answers", "Change my answers", childQuestions(student, onSave));
  const term = currentTerm(student);
  if (!term) {
    return h("div", { class: "stack term" },
      themePicker(student, onSave), answers);
  }
  const strength = currentStrength(student);
  let step = null;
  if (strength) {
    const guide = guideFor(strength.key);
    const number = guideWeek(strength.date, now, guide.weeks.length);
    const week = guide.weeks[number - 1];
    step = h(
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
  return h(
    "div",
    { class: "stack term" },
    step,
    termSummary(term, "My term"),
    app && profileLink(student, app, { forParent: false }),
    flap(ui.open, "child-theme", "Change my theme", themePicker(student, onSave)),
    answers,
  );
}
