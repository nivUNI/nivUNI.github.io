// Parent: set tasks for the student, and edit, archive or delete them.

import { banner, draftTag, field, h, icon } from "../dom.js";
import { assignedTasks, createTask, currentTask, lines, live } from "../entries.js";
import { partIdeas, projectById, rungFor, taskFromIdea } from "../profile.js";
import { THEMES } from "../../data/guidance.js";
import { PROFILE_PARTS } from "../../data/profile.js";
import { stretchPicker } from "./record-view.js";
import { bankIdsUsed, bankTasks, taskFromBank } from "../task-bank.js";

function taskForm(student, task, { onSave, onCancel }) {
  const isNew = !live(student.tasks).some((t) => t.id === task.id);
  const title = h("input", {
    id: "t-title", class: "control", type: "text", maxlength: "200", value: task.title, autocomplete: "off",
  });
  const duration = h("input", {
    id: "t-duration", class: "control", type: "number", inputmode: "numeric", min: "1", max: "600",
    value: task.durationMin ?? "",
  });
  const prompt = h("textarea", { id: "t-prompt", class: "control textarea", rows: "6", maxlength: "20000" });
  prompt.value = task.prompt;
  const hints = h("textarea", { id: "t-hints", class: "control textarea", rows: "3" });
  hints.value = task.hints.join("\n");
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
      durationMin: minutes,
      prompt: prompt.value.trim(),
      hints: lines(hints.value),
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
      field("Suggested time in minutes (optional)", duration),
    ),
    field("What to do", prompt, "This is what the student sees. Keep it to the task itself, with no personal details."),
    field("Starting hints (optional, one per line)", hints, "Hidden until the student asks for one."),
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

function taskRow(student, task, { isCurrent, onEdit, onArchive, onRestore, onDelete }) {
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
      task.durationMin && h("span", { class: "mono" }, `${task.durationMin} min`),
      task.projectId && projectById(student, task.projectId) &&
        h("span", { class: "mono" }, `${projectById(student, task.projectId).name}${task.rung ? ` · ${rungFor(task.rung).label}` : ""}`),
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

// Ready-made tasks the parent can set with one tap, or copy into the form to
// edit first. They come from app/data/task-bank.js. Laid out to scan (UI pass,
// 6 Dec 2026): a card per task with its time, a two-line preview, and one tap
// to read the whole task, its hints and the answer before setting it.
function starterTasks(student, { onSet, onEdit }) {
  const used = bankIdsUsed(student);
  const items = bankTasks();
  const row = (item) => {
    const wasSet = used.has(item.id);
    return h(
      "li",
      { class: "starter-card", "data-bank": item.id },
      h("div", { class: "starter-head" },
        h("p", { class: "row-title" }, item.title),
        h("div", { class: "row-meta" },
          item.durationMin && h("span", { class: "peek-fact" }, icon("clock"), `${item.durationMin} min`),
          !item.reviewed && draftTag(),
          wasSet && h("span", { class: "tag" }, "Set before"))),
      h("p", { class: "starter-preview" }, item.prompt),
      h(
        "details",
        { class: "starter-more" },
        h("summary", {}, "Read the task and answer"),
        h("div", { class: "starter-body" },
          h("span", { class: "value-label" }, "What the student sees"),
          h("p", { class: "row-detail prompt" }, item.prompt),
          item.hints?.length > 0 && h("div", {},
            h("span", { class: "value-label" }, "Hints, if they ask"),
            h("ul", { class: "plain-list" }, item.hints.map((hint) => h("li", {}, hint)))),
          item.parentNote && h("div", { class: "starter-answer" },
            h("span", { class: "value-label" }, "Answer and what to listen for · only you see this"),
            h("p", {}, item.parentNote)))),
      h(
        "div",
        { class: "actions" },
        h("button", { type: "button", class: "btn btn-primary", onclick: () => onSet(item) },
          wasSet ? "Set it again" : "Set this task"),
        h("button", { type: "button", class: "btn", onclick: () => onEdit(item) }, "Edit first"),
      ),
    );
  };
  return h(
    "details",
    { class: "flap starter-tasks" },
    h("summary", {}, `Starter tasks (${items.length})`),
    h("div", { class: "flap-body" },
      h("p", { class: "hint" },
        "Puzzles, short readings and find-the-mistake arguments for about Year 8. " +
        "Read each task and its answer before you set it; the answer goes into your private note."),
      h("ul", { class: "starter-grid", "aria-label": "Starter tasks" }, items.map(row))),
  );
}

// Ideas for a task, by theme. This is the only place the theme ideas are
// offered; each one joins the going project with that theme, if there is one.
function themeIdeas(student, { onSet }) {
  const panel = h("div", { class: "idea-panel", "aria-live": "polite" });
  const chips = THEMES.map((theme) => h("button", {
    type: "button", class: "idea-chip", "aria-pressed": "false", "data-theme-key": theme.key,
    onclick: () => show(theme),
  }, h("span", { "aria-hidden": "true" }, theme.icon), theme.label));
  function show(theme) {
    const again = chips.find((c) => c.dataset.themeKey === theme.key).getAttribute("aria-pressed") === "true";
    chips.forEach((c) => c.setAttribute("aria-pressed", String(!again && c.dataset.themeKey === theme.key)));
    if (again) {
      panel.replaceChildren();
      return;
    }
    panel.replaceChildren(h("ul", { class: "idea-list" }, PROFILE_PARTS.flatMap((part) =>
      partIdeas(part.key, theme.key).map((idea) => h("li", {},
        h("p", { class: "mono" }, part.label),
        h("p", {}, idea.text),
        idea.then && h("p", { class: "hint" }, idea.then),
        h("button", {
          type: "button", class: "btn",
          onclick: () => onSet(taskFromIdea(student, { themeKey: theme.key, themeLabel: theme.label, partLabel: part.label, idea })),
        }, "Set as a task"))))));
  }
  return h("div", { class: "stack" },
    h("p", { class: "field-label" }, "Ideas by theme"),
    h("div", { class: "idea-chips", role: "group", "aria-label": "Ideas by theme" }, chips),
    panel);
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
  const stretches = stretchPicker(student, (task) => {
    formArea.replaceChildren(
      taskForm(student, task, {
        onSave: (next) => saveEntry("tasks", next, `Task assigned to ${student.nickname}.`),
        onCancel: showNewForm,
      }),
    );
    formArea.querySelector("input")?.focus();
  });

  const starters = starterTasks(student, {
    onSet: (item) => saveEntry("tasks", taskFromBank(item), `“${item.title}” set for ${student.nickname}.`),
    onEdit: (item) => {
      // Not saved yet: the form shows it as a new task until "Assign task".
      formArea.replaceChildren(
        taskForm(student, taskFromBank(item), {
          onSave: (task) => saveEntry("tasks", task, `Task assigned to ${student.nickname}.`),
          onCancel: showNewForm,
        }),
      );
      formArea.scrollIntoView?.({ block: "start", behavior: "smooth" });
      formArea.querySelector("input")?.focus();
    },
  });

  const ideas = themeIdeas(student, {
    onSet: (task) => saveEntry("tasks", task, `Task set for ${student.nickname}.`),
  });

  const current = currentTask(student);
  const open = assignedTasks(student);
  // A milestone tick is a task with no reflection; it shows in the strip, not here.
  const finished = live(student.tasks).filter((t) => t.status !== "assigned" && t.domain !== "milestone");

  const row = (task) =>
    taskRow(student, task, {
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
      `${student.nickname} sees one task at a time: the newest one set. When it is submitted or archived, the next newest appears.`),
    open.length === 0
      ? h("p", {}, `No task is set for ${student.nickname} right now.`)
      : h("ul", { class: "task-list", "aria-label": "Tasks set" }, open.map(row)),
    stretches,
    formArea,
    h("details", { class: "flap ideas-flap" },
      h("summary", {}, "Ideas to start from"),
      h("div", { class: "flap-body stack" }, ideas, starters)),
    finished.length > 0 &&
      h(
        "details",
        {},
        h("summary", {}, `Submitted and archived (${finished.length})`),
        h("ul", { class: "task-list" }, finished.map(row)),
      ),
  );
}
