// "Do we agree?" for both views: answer by tapping, then see both side by side.

import { banner, choiceGrid, h } from "../dom.js";
import { AGREE_INTRO } from "../../data/agree.js";
import { agreeAnswers, agreeQuestions, compareAnswers, createAgreeEntry } from "../agree.js";

// The tap form. Answers are kept in the form until saved.
function answerForm(student, who, onSave, onCancel) {
  const saved = agreeAnswers(student, who)?.answers ?? {};
  const chosen = { ...saved };
  const message = h("div", { "aria-live": "polite" });

  const groups = agreeQuestions(student).map((q) => {
    const id = `agree-${who}-${q.key}`;
    const buttons = q.options.map(([key, label]) =>
      h("button", {
        type: "button",
        class: "toggle",
        "data-option": key,
        "aria-pressed": String(chosen[q.key] === key),
        onclick: (event) => {
          chosen[q.key] = key;
          for (const b of event.currentTarget.parentElement.children) {
            b.setAttribute("aria-pressed", String(b.dataset.option === key));
          }
        },
      }, label));
    return h(
      "div",
      { class: "field agree-question", "data-question": q.key },
      h("span", { class: "field-label", id }, who === "parent" ? q.parent : q.student),
      h("div", { class: choiceGrid(buttons.length), role: "group", "aria-labelledby": id }, buttons),
    );
  });

  const form = h(
    "form",
    { class: "stack", "aria-label": who === "parent" ? "Your answers" : "My answers" },
    groups,
    h("div", { class: "actions" },
      h("button", { type: "submit", class: "btn btn-primary" }, "Save my answers"),
      onCancel && h("button", { type: "button", class: "btn", onclick: onCancel }, "Cancel")),
    message,
  );
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const missing = agreeQuestions(student).filter((q) => !chosen[q.key]);
    if (missing.length) {
      message.replaceChildren(banner("warning", `Pick an answer for every question (${missing.length} left).`));
      return;
    }
    onSave(createAgreeEntry(who, chosen));
  });
  return form;
}

function sideBySide(comparison, { childName, parentName }) {
  return h(
    "div",
    { class: "agree-table", role: "table", "aria-label": "Answers side by side" },
    h("div", { class: "agree-row agree-head", role: "row" },
      h("span", { role: "columnheader" }, "Topic"),
      h("span", { role: "columnheader" }, childName),
      h("span", { role: "columnheader" }, parentName),
      h("span", { role: "columnheader" }, "")),
    comparison.rows.map((row) =>
      h("div", { class: `agree-row ${row.same ? "agree-same" : "agree-differ"}`, role: "row", "data-question": row.key },
        h("span", { role: "cell", class: "agree-q" }, row.question),
        h("span", { role: "cell" }, row.student),
        h("span", { role: "cell" }, row.parent),
        h("span", { role: "cell", class: "mono" }, row.same ? "Same" : "Talk about it"))),
  );
}

// who: "parent" or "student". app.saveEntry stores the answers.
export function agreePanel(student, app, who) {
  const name = student.nickname || "your child";
  const comparison = compareAnswers(student);
  const mine = who === "parent" ? comparison.parentDone : comparison.studentDone;
  const theirs = who === "parent" ? comparison.studentDone : comparison.parentDone;
  const editing = app.ui.open.has(`agree-edit-${who}-${student.id}`);
  const save = (entry) => {
    app.ui.open.delete(`agree-edit-${who}-${student.id}`);
    app.saveEntry("agreeAnswers", entry, "Your answers are saved.");
  };
  const startEdit = () => {
    app.ui.open.add(`agree-edit-${who}-${student.id}`);
    app.redraw();
  };
  const stopEdit = () => {
    app.ui.open.delete(`agree-edit-${who}-${student.id}`);
    app.redraw();
  };

  const intro = h("p", { class: "hint" }, AGREE_INTRO[who]);
  if (!mine || editing) {
    return h("div", { class: "stack agree" }, intro, answerForm(student, who, save, mine ? stopEdit : null));
  }

  const waiting = who === "parent"
    ? `Waiting for ${name} to answer in the student view. Their answers stay hidden until then.`
    : "Waiting for your parent to answer. Their answers stay hidden until then.";
  const talk = comparison.rows.filter((r) => !r.same).length;

  return h(
    "div",
    { class: "stack agree" },
    intro,
    !theirs
      ? h("p", { class: "calm" }, waiting)
      : [
          sideBySide(comparison, {
            childName: who === "parent" ? student.nickname || "Child" : "You",
            parentName: who === "parent" ? "You" : "Parent",
          }),
          h("p", {}, talk === 0
            ? "You gave the same answers. Worth asking why, too."
            : who === "parent"
              ? `${talk} to talk about. Start by asking what ${name} knows or feels that you don't.`
              : `${talk} to talk about. Tell your parent why you chose your answers.`),
        ],
    h("div", { class: "actions" },
      h("button", { type: "button", class: "btn", onclick: startEdit }, "Change my answers")),
  );
}
