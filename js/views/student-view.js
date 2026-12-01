import { banner, h, tabs } from "../dom.js";
import { createWellbeingCheck, currentTask, live, wellbeingDue } from "../entries.js";
import { STRESS_LABELS } from "./guardrails-view.js";
import { prepareSection } from "./prepare-view.js";
import { studentPath } from "./student-path.js";
import { chosenUniversities, studentUniversities } from "./university-view.js";
import { studentTerm } from "./term-view.js";

const dateText = (iso) =>
  new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });

function taskCard(task) {
  if (!task) {
    return h(
      "section",
      { class: "card stack" },
      h("h2", { class: "section-title" }, "Your challenge"),
      h("p", {}, "You have no challenge right now."),
    );
  }
  return h(
    "section",
    { class: "card stack" },
    h("span", { class: "mono" }, task.durationMin ? `Your challenge · ${task.durationMin} minutes` : "Your challenge"),
    h("h2", { class: "section-title" }, task.title),
    h("p", { class: "prompt" }, task.prompt),
    task.hints.length > 0 &&
      h(
        "details",
        {},
        h("summary", {}, "Need a starting hint?"),
        h("ul", {}, task.hints.map((hint) => h("li", {}, hint))),
      ),
  );
}

// The termly question. Answering is optional, and "Not now" puts it off.
function wellbeingCard({ answerWellbeing, wellbeingNotNow }) {
  const words = h("textarea", { id: "w-stop", class: "control textarea", rows: "3", maxlength: "20000" });
  let stress = null;
  const buttons = STRESS_LABELS.map((label, i) =>
    h("button", {
      type: "button",
      class: "toggle",
      "aria-pressed": "false",
      onclick: (event) => {
        stress = stress === i + 1 ? null : i + 1;
        for (const b of buttons) b.setAttribute("aria-pressed", String(b === event.currentTarget && stress !== null));
      },
    }, label),
  );
  const problem = h("div", { role: "alert" });
  async function submit(event) {
    event.preventDefault();
    problem.replaceChildren();
    try {
      await answerWellbeing(createWellbeingCheck({ stopDoing: words.value.trim(), stress }));
    } catch (err) {
      problem.append(banner("error", err.message));
    }
  }
  // Folded at first, so the question waits calmly until the student opens it.
  const form = h(
    "form",
    { class: "stack", onsubmit: submit, "aria-label": "Check-in" },
    h("label", { class: "section-title", for: words.id }, "Is there anything you want to stop doing?"),
    h("p", { class: "hint" }, "Anything at all, big or small. It's fine to leave it empty. Your parent will read what you write."),
    words,
    h(
      "div",
      { class: "field" },
      h("p", { class: "field-label", id: "w-stress-label" }, "How do things feel right now? (optional)"),
      h("div", { class: "toggle-group", role: "group", "aria-labelledby": "w-stress-label" }, buttons),
    ),
    problem,
    h(
      "div",
      { class: "actions" },
      h("button", { type: "submit", class: "btn btn-primary" }, "Save my answer"),
      h("button", { type: "button", class: "btn", onclick: wellbeingNotNow }, "Not now"),
    ),
  );
  const card = h(
    "section",
    { class: "card stack wellbeing", "aria-label": "A quick check-in" },
    h("span", { class: "mono" }, "A quick check-in"),
    h("p", {}, "There's one question for you this term."),
    h(
      "div",
      { class: "actions" },
      h("button", {
        type: "button",
        class: "btn btn-primary",
        onclick: () => {
          card.replaceChildren(h("span", { class: "mono" }, "A quick check-in"), form);
          words.focus();
        },
      }, "Answer it"),
      h("button", { type: "button", class: "btn", onclick: wellbeingNotNow }, "Not now"),
    ),
  );
  return card;
}

function reflectionCard(entry) {
  return h(
    "article",
    { class: "card stack" },
    h("span", { class: "mono" }, dateText(entry.date)),
    h("h3", { class: "subhead" }, entry.taskTitle || "Reflection"),
    h(
      "dl",
      { class: "answers" },
      h("dt", {}, "What did I actually do?"),
      h("dd", {}, entry.q1),
      h("dt", {}, "What help or tools did I use, if any?"),
      h("dd", {}, entry.q2),
      h("dt", {}, "What would I do differently next time?"),
      h("dd", {}, entry.q3),
    ),
  );
}

export function studentView(app) {
  const { student, ui, onSave } = app;
  if (!student) {
    return h(
      "main",
      { class: "student" },
      h("section", { class: "card stack" }, h("p", {}, "Ask a parent to set up your profile first.")),
    );
  }
  const task = currentTask(student);
  const entries = live(student.reflections);
  const askWellbeing = !app.wellbeingLater && wellbeingDue(student, new Date(), undefined, app.wellbeingAskedAt);
  const portfolio = h(
    "section",
    { class: "stack" },
    h("h2", { class: "section-title" }, "Your portfolio"),
    entries.length === 0
      ? h("p", { class: "hint" }, "Nothing saved yet.")
      : h("div", { class: "split" }, entries.map(reflectionCard)),
  );
  const items = [
    { key: "term", label: "This term", content: studentTerm(student, { ui, onSave }) },
    {
      key: "path",
      label: "My path",
      // A challenge that is waiting comes first.
      content: h("div", { class: "stack" }, task && taskCard(task), studentPath(student, ui)),
    },
    { key: "start", label: "Start now", content: prepareSection(student, ui) },
    chosenUniversities(student).length > 0 && {
      key: "universities",
      label: "Universities",
      content: studentUniversities(student, ui),
    },
    {
      key: "portfolio",
      label: "Portfolio",
      content: h("div", { class: "stack" }, !task && taskCard(task), portfolio),
    },
  ].filter(Boolean);
  return h("main", { class: "student" }, askWellbeing && wellbeingCard(app), tabs(ui, "student", items));
}
