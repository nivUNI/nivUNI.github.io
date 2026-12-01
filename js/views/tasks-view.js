// Parent: set tasks for the student, and edit, archive or delete them.

import { banner, field, h, select } from "../dom.js";
import { assignedTasks, createTask, currentTask, lines, live } from "../entries.js";
import guardrails from "../../data/guardrails.js";

const domainName = (id) => guardrails.taskDomains.find(([v]) => v === id)?.[1] ?? "Other";

function taskForm(student, task, { onSave, onCancel }) {
  const isNew = !live(student.tasks).some((t) => t.id === task.id);
  const title = h("input", {
    id: "t-title", class: "control", type: "text", maxlength: "200", value: task.title, autocomplete: "off",
  });
  const domain = select("t-domain", task.domain, guardrails.taskDomains);
  const duration = h("input", {
    id: "t-duration", class: "control", type: "number", inputmode: "numeric", min: "1", max: "600",
    value: task.durationMin ?? "",
  });
  const prompt = h("textarea", { id: "t-prompt", class: "control textarea", rows: "6", maxlength: "20000" });
  prompt.value = task.prompt;
  const hints = h("textarea", { id: "t-hints", class: "control textarea", rows: "3" });
  hints.value = task.hints.join("\n");
  const questions = h("textarea", { id: "t-questions", class: "control textarea", rows: "3" });
  questions.value = task.vivaQuestions.join("\n");
  const guardrail = h("textarea", { id: "t-guardrail", class: "control textarea", rows: "2", maxlength: "20000" });
  guardrail.value = task.parentGuardrail;
  const problem = h("div", { role: "alert" });

  async function submit(event) {
    event.preventDefault();
    problem.replaceChildren();
    const minutes = duration.value.trim() === "" ? null : Number(duration.value);
    let error = null;
    if (!title.value.trim()) error = [title, "Give the task a short title."];
    else if (!prompt.value.trim()) error = [prompt, "Write what the student should do."];
    else if (minutes !== null && (!Number.isInteger(minutes) || minutes < 1 || minutes > 600)) {
      error = [duration, "Time should be a whole number of minutes from 1 to 600, or left empty."];
    }
    if (error) {
      problem.append(banner("error", error[1]));
      error[0].focus();
      return;
    }
    await onSave({
      ...task,
      title: title.value.trim(),
      domain: domain.value,
      durationMin: minutes,
      prompt: prompt.value.trim(),
      hints: lines(hints.value),
      vivaQuestions: lines(questions.value),
      parentGuardrail: guardrail.value.trim(),
    });
  }

  return h(
    "form",
    { class: "card form", onsubmit: submit, novalidate: "novalidate", "aria-label": isNew ? "New task" : "Edit task" },
    h("h3", { class: "subhead" }, isNew ? `Set a task for ${student.nickname}` : `Edit “${task.title}”`),
    h(
      "div",
      { class: "form-grid" },
      field("Task title", title),
      field("Kind of task", domain),
      field("Suggested time in minutes (optional)", duration),
    ),
    field("What to do", prompt, "This is what the student sees. Keep it to the task itself, with no personal details."),
    field("Starting hints (optional, one per line)", hints, "Hidden until the student asks for one."),
    field("Viva questions (one per line)", questions, "Shown to you during the viva review, not to the student."),
    field("Note to yourself (optional)", guardrail, "For example, how you will step back while they work. Not shown to the student."),
    problem,
    h(
      "div",
      { class: "actions" },
      h("button", { type: "submit", class: "btn btn-primary" }, isNew ? "Assign task" : "Save task"),
      onCancel && h("button", { type: "button", class: "btn", onclick: onCancel }, "Cancel"),
    ),
  );
}

function taskRow(task, { isCurrent, onEdit, onArchive, onRestore, onDelete }) {
  const confirmArea = h("div", { class: "confirm-area" });
  const askDelete = () =>
    confirmArea.replaceChildren(
      banner(
        "error",
        h("p", {}, `Delete “${task.title}”? This cannot be undone.`),
        h(
          "div",
          { class: "actions" },
          h("button", { type: "button", class: "btn btn-danger", onclick: onDelete }, "Yes, delete task"),
          h("button", { type: "button", class: "btn", onclick: () => confirmArea.replaceChildren() }, "Keep"),
        ),
      ),
    );
  const statusTag =
    task.status === "assigned"
      ? h("span", { class: `tag ${isCurrent ? "tag-current" : ""}` }, isCurrent ? "Showing now" : "Up next")
      : h("span", { class: "tag" }, task.status === "done" ? "Submitted" : "Archived");

  return h(
    "li",
    { class: "task-row", "data-task": task.id },
    h(
      "div",
      { class: "row-meta" },
      statusTag,
      h("span", { class: "mono" }, domainName(task.domain)),
      task.durationMin && h("span", { class: "mono" }, `${task.durationMin} min`),
    ),
    h("p", { class: "row-title" }, task.title),
    h("p", { class: "row-detail prompt" }, task.prompt),
    h(
      "div",
      { class: "actions" },
      task.status === "assigned" && h("button", { type: "button", class: "btn", onclick: onEdit }, "Edit"),
      task.status === "assigned"
        ? h("button", { type: "button", class: "btn", onclick: onArchive }, "Archive")
        : h("button", { type: "button", class: "btn", onclick: onRestore }, "Set again"),
      h("button", { type: "button", class: "btn btn-quiet", onclick: askDelete }, "Delete"),
    ),
    confirmArea,
  );
}

export function tasksPanel(student, { saveEntry, removeEntry }) {
  const formArea = h("div", {});
  const showNewForm = () =>
    formArea.replaceChildren(
      taskForm(student, createTask(), {
        onSave: (task) => saveEntry("tasks", task, `Task assigned to ${student.nickname}.`),
      }),
    );
  showNewForm();

  const current = currentTask(student);
  const open = assignedTasks(student);
  const finished = live(student.tasks).filter((t) => t.status !== "assigned");

  const row = (task) =>
    taskRow(task, {
      isCurrent: task.id === current?.id,
      onEdit: () => {
        formArea.replaceChildren(
          taskForm(student, task, {
            onSave: (next) => saveEntry("tasks", next, "Task saved."),
            onCancel: showNewForm,
          }),
        );
        formArea.querySelector("input")?.focus();
      },
      onArchive: () => saveEntry("tasks", { ...task, status: "archived" }, "Task archived."),
      onRestore: () => saveEntry("tasks", { ...task, status: "assigned" }, "Task set again."),
      onDelete: () => removeEntry("tasks", task.id, "Task deleted."),
    });

  return h(
    "div",
    { class: "stack" },
    h("p", { class: "hint" },
      `${student.nickname} sees one task at a time, the oldest one still set. The next one appears when it is submitted or archived.`),
    open.length === 0
      ? h("p", {}, `No task is set for ${student.nickname} right now.`)
      : h("ul", { class: "task-list", "aria-label": "Tasks set" }, open.map(row)),
    formArea,
    finished.length > 0 &&
      h(
        "details",
        {},
        h("summary", {}, `Submitted and archived (${finished.length})`),
        h("ul", { class: "task-list" }, finished.map(row)),
      ),
  );
}
