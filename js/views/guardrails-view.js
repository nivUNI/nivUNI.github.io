// Parent: effort check-in (parent versus student time) and the student's
// own answers to the wellbeing question (weekly in the pilot, then termly).

import { banner, field, h, select } from "../dom.js";
import { activeRules, createEffort, effortSummary, lastWellbeingCheck, live, wellbeingDue } from "../entries.js";
import guardrails from "../../data/guardrails.js";

const dateText = (iso) =>
  new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });

const pad = (n) => String(n).padStart(2, "0");
const localDay = (d) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const percent = (x) => `${Math.round(x * 100)}%`;

export const STRESS_LABELS = ["Relaxed", "Fine", "Busy", "Stretched", "Too much"];

function effortMeter(summary) {
  const limit = guardrails.parentEffortLimit;
  if (summary.share === null) {
    return h("p", {}, `No time logged in the last ${guardrails.effortWindowDays} days.`);
  }
  // Set through the style object: the page's security policy blocks style attributes.
  const fill = h("div", { class: `meter-fill ${summary.overLimit ? "is-over" : ""}` });
  fill.style.width = percent(summary.share);
  const mark = h("div", { class: "meter-limit" });
  mark.style.left = percent(limit);
  return h(
    "div",
    { class: "stack" },
    h(
      "div",
      {
        class: "meter",
        role: "img",
        "aria-label": `Parent share ${percent(summary.share)}, limit ${percent(limit)}`,
      },
      fill,
      mark,
    ),
    h(
      "p",
      { class: "effort-figures" },
      `Last ${guardrails.effortWindowDays} days: you ${summary.parentMins} min, student ${summary.studentMins} min. `,
      h("strong", {}, `Your share ${percent(summary.share)}`),
      ` (aim for ${percent(limit)} or less).`,
    ),
    summary.overLimit
      ? banner("warning", "Your share is above the limit. On the next task, try letting them work alone for the first stretch, and answer questions with a question.")
      : banner("success", "Your share is within the limit."),
  );
}

function effortForm(student, { saveEntry }) {
  const tasks = live(student.tasks);
  const day = h("input", { id: "e-date", class: "control", type: "date", value: localDay(new Date()), max: localDay(new Date()) });
  const task = select("e-task", "", [["", "General / not one task"], ...tasks.map((t) => [t.id, t.title])]);
  const parentMins = h("input", { id: "e-parent", class: "control", type: "number", inputmode: "numeric", min: "0", max: "600" });
  const studentMins = h("input", { id: "e-student", class: "control", type: "number", inputmode: "numeric", min: "0", max: "600" });
  const problem = h("div", { role: "alert" });

  async function submit(event) {
    event.preventDefault();
    problem.replaceChildren();
    const p = parentMins.value.trim() === "" ? 0 : Number(parentMins.value);
    const s = studentMins.value.trim() === "" ? 0 : Number(studentMins.value);
    const valid = (n) => Number.isInteger(n) && n >= 0 && n <= 600;
    let error = null;
    if (!/^\d{4}-\d{2}-\d{2}$/.test(day.value)) error = [day, "Choose the day."];
    else if (!valid(p)) error = [parentMins, "Your minutes should be a whole number from 0 to 600."];
    else if (!valid(s)) error = [studentMins, "Their minutes should be a whole number from 0 to 600."];
    else if (p + s === 0) error = [parentMins, "Enter some minutes for you, the student or both."];
    if (error) {
      problem.append(banner("error", error[1]));
      error[0].focus();
      return;
    }
    // Midday local time, so the day does not shift across time zones.
    const date = new Date(`${day.value}T12:00:00`).toISOString();
    await saveEntry("effort", createEffort({ date, parentMins: p, studentMins: s, source: task.value }), "Time logged.");
  }

  return h(
    "form",
    { class: "card form", onsubmit: submit, novalidate: "novalidate", "aria-label": "Log time" },
    h("h3", { class: "subhead" }, "Log time on a task"),
    h("p", { class: "hint" }, "Count your time honestly: explaining, prompting, checking, and reading ahead all count."),
    h(
      "div",
      { class: "form-grid" },
      field("Day", day),
      field("Task", task),
      field("Your minutes", parentMins),
      field(`${student.nickname}'s minutes`, studentMins),
    ),
    problem,
    h("div", { class: "actions" }, h("button", { type: "submit", class: "btn btn-primary" }, "Log time")),
  );
}

function effortList(student, summary, { removeEntry }) {
  if (!summary.entries.length) return null;
  const titles = new Map(student.tasks.map((t) => [t.id, t.title]));
  return h(
    "details",
    {},
    h("summary", {}, `Logged entries (${summary.entries.length})`),
    h(
      "ul",
      { class: "task-list" },
      summary.entries.map((e) =>
        h(
          "li",
          { class: "task-row effort-row" },
          h("span", {}, `${dateText(e.date)} · ${titles.get(e.source) ?? "General"} · you ${e.parentMins} min, student ${e.studentMins} min`),
          h("button", {
            type: "button", class: "btn btn-quiet",
            "aria-label": `Delete entry from ${dateText(e.date)}`,
            onclick: () => removeEntry("effort", e.id, "Entry deleted."),
          }, "Delete"),
        ),
      ),
    ),
  );
}

function wellbeingPanel(student, { askWellbeing, wellbeingAskedAt, wellbeingLater }) {
  const last = lastWellbeingCheck(student);
  const due = wellbeingDue(student, new Date(), activeRules, wellbeingAskedAt);
  const earlier = live(student.wellbeingChecks).filter((c) => c !== last);
  const shown = (check) =>
    h(
      "div",
      { class: "stack" },
      h("p", { class: "mono" }, `${dateText(check.date)} · school year ${check.term}`),
      h("p", { class: "field-label" }, "Is there anything you want to stop doing?"),
      h("blockquote", { class: "student-words" }, check.stopDoing || "Nothing right now."),
      check.stress && h("p", {}, `How things feel: ${STRESS_LABELS[check.stress - 1]} (${check.stress} of 5)`),
    );
  return h(
    "div",
    { class: "card stack" },
    h("h3", { class: "subhead" }, "Wellbeing check-in"),
    h("p", { class: "hint" }, "These are their own words. Talk about them together rather than marking them."),
    last ? shown(last) : h("p", {}, `${student.nickname} has not answered yet.`),
    due && !wellbeingLater && h("p", { class: "hint" }, "The question is waiting in the student view."),
    due && wellbeingLater && h("p", { class: "hint" }, `${student.nickname} tapped "Not now" today. It shows again tomorrow.`),
    (!due || wellbeingLater) &&
      h("div", { class: "actions" },
          h("button", { type: "button", class: "btn", onclick: askWellbeing }, "Ask again now")),
    earlier.length > 0 &&
      h("details", {}, h("summary", {}, `Earlier answers (${earlier.length})`),
        h("div", { class: "stack" }, earlier.map(shown))),
  );
}

export function guardrailsPanel(student, actions) {
  const summary = effortSummary(student);
  return h(
    "div",
    { class: "stack" },
    h("div", { class: "card stack" }, h("h3", { class: "subhead" }, "Parent effort"), effortMeter(summary), effortList(student, summary, actions)),
    effortForm(student, actions),
    wellbeingPanel(student, actions),
  );
}
