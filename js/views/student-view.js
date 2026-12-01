import { h, tabs } from "../dom.js";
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

export function studentView({ student, ui, onSave }) {
  if (!student) {
    return h(
      "main",
      { class: "student" },
      h("section", { class: "card stack" }, h("p", {}, "Ask a parent to set up your profile first.")),
    );
  }
  const task = student.tasks.find((t) => !t.deletedAt && t.status === "assigned");
  const entries = student.reflections.filter((r) => !r.deletedAt);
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
  return h("main", { class: "student" }, tabs(ui, "student", items));
}
