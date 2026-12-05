// Parent "Coming up" tab: the next steps and dates, ticked off as they are done.

import { banner, flap, h, metaInfo } from "../dom.js";
import { buildComingUp, doneStep } from "../coming-up.js";
import { buildCalendar, saveCalendarFile } from "../calendar.js";

// How many open steps show before the rest are folded away.
const FIRST_SHOWN = 5;

const COUNTRY_NAMES = { UK: "the UK", US: "the US", SG: "Singapore" };

function countries(regions) {
  const names = regions.map((r) => COUNTRY_NAMES[r]);
  if (names.length <= 1) return names.join("");
  return `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`;
}

function statusTag(step) {
  if (step.status === "verified") return h("span", { class: "tag tag-verified" }, `Verified ${step.lastVerified}`);
  if (step.status === "advice") return h("span", { class: "tag" }, "Draft advice");
  return h("span", { class: "tag tag-unverified" }, "Unverified");
}

const KIND_LABELS = { decide: "Decision", do: "To do", date: "Date", advice: "Step" };

function stepRow(step, { onTick }) {
  const box = h("input", {
    type: "checkbox",
    checked: step.state === "done",
    "aria-label": `Done: ${step.title}`,
    onchange: () => onTick(step, box.checked),
  });
  return h(
    "li",
    { class: `step step-${step.state}`, "data-step": step.id },
    h("label", { class: "step-check" }, box),
    h(
      "div",
      { class: "step-body" },
      h("span", { class: "mono step-when" }, `${KIND_LABELS[step.kind]} · ${step.timingText}`),
      h("h3", { class: "step-title" }, step.title),
      step.detail && h("p", { class: "row-detail" }, step.detail),
      h("div", { class: "row-meta" }, statusTag(step), metaInfo(h("span", { class: "mono" }, `Source: ${step.source}`))),
    ),
  );
}

const stepList = (steps, handlers) => h("ul", { class: "steps" }, steps.map((s) => stepRow(s, handlers)));

export function comingUpPanel(student, app) {
  const { ui } = app;
  const name = student.nickname || "this student";
  const list = buildComingUp(student);
  const output = h("div", { "aria-live": "polite" });

  const onTick = (step, ticked) => {
    if (ticked) app.saveEntry("doneSteps", doneStep(step.id), "Ticked off.");
    else app.removeEntry("doneSteps", step.id, "Moved back to the list.");
  };

  function addToCalendar() {
    const dated = list.open.filter((s) => s.window);
    if (dated.length === 0) {
      output.replaceChildren(banner("info", "There are no dated steps to add yet."));
      return;
    }
    try {
      saveCalendarFile(buildCalendar(dated, { uidPrefix: student.id }));
      output.replaceChildren(
        banner("success", `Calendar file downloaded with ${dated.length} step(s). Open it to add them to your calendar.`),
      );
    } catch (err) {
      output.replaceChildren(banner("error", `The calendar file could not be made. ${err.message}`));
    }
  }

  const first = list.open.slice(0, FIRST_SHOWN);
  const rest = list.open.slice(FIRST_SHOWN);
  const handlers = { onTick };
  const where = countries(student.targetRegions);

  return h(
    "div",
    { class: "stack coming-up" },
    h(
      "p",
      { class: "hint" },
      `The next steps and dates for ${name}`,
      where ? `, for ${where}` : "",
      ". Tick a step when it is done. Dates come from the Plan and Guide, and change each year.",
    ),
    !list.datesKnown && banner("warning", `Add ${name}'s school year in the profile to put dates on these steps.`),
    student.targetRegions.length === 0 &&
      banner("info", "No countries are chosen in the profile, so country deadlines are not shown."),
    first.length === 0
      ? h("p", { class: "calm" }, "Nothing open right now.")
      : stepList(first, handlers),
    rest.length > 0 && flap(ui.open, `${student.id}-coming-later`, `Later steps (${rest.length})`, stepList(rest, handlers)),
    list.datesKnown &&
      h(
        "div",
        { class: "stack" },
        h("div", { class: "actions" },
          h("button", { type: "button", class: "btn", onclick: addToCalendar }, "Add to my calendar")),
        h(
          "p",
          { class: "hint" },
          "Downloads a calendar file of the open steps. It holds no names. Each step goes on the first day of its month, or of its school year when no month is known.",
        ),
        output,
      ),
    list.done.length > 0 &&
      flap(ui.open, `${student.id}-coming-done`, `Done (${list.done.length})`, stepList(list.done, handlers)),
    list.past.length > 0 &&
      flap(ui.open, `${student.id}-coming-past`, `Dates that have passed (${list.past.length})`, stepList(list.past, handlers)),
  );
}
