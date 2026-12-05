import { banner, flap, h, icon, metaInfo } from "../dom.js";
import { buildRoadmap } from "../roadmap.js";
import { buildFocus, whenText } from "../focus.js";
import { yearPath } from "./year-path.js";

const SIXTH_FORM_CHOICES = [
  [null, "Undecided"],
  ["IB", "IB Diploma"],
  ["ALevel", "A Levels"],
];

function statusTag(item) {
  return item.status === "verified"
    ? h("span", { class: "tag tag-verified" }, `Verified ${item.lastVerified}`)
    : h("span", { class: "tag tag-unverified" }, "Unverified");
}

function itemBody(item) {
  return [
    h("h4", { class: "row-title" }, item.title),
    h("p", { class: "row-detail" }, item.detail),
    h("div", { class: "row-meta" }, statusTag(item), metaInfo(h("span", { class: "mono" }, `Source: ${item.source}`))),
  ];
}

const rowAttributes = (row, className) => ({
  class: className,
  "data-item": row.id,
  "data-branch": row.branches.length === 1 ? row.branches[0] : "all",
});

function sixthFormToggle(student, onSixthForm) {
  return h(
    "div",
    { class: "field" },
    h("span", { class: "field-label", id: "fork-label" }, "Current leaning"),
    h(
      "div",
      { class: "toggle-group", role: "group", "aria-labelledby": "fork-label" },
      SIXTH_FORM_CHOICES.map(([value, label]) =>
        h(
          "button",
          {
            type: "button",
            class: "toggle",
            "aria-pressed": String(student.pathway.sixthForm === value),
            onclick: () => onSixthForm(value),
          },
          label,
        ),
      ),
    ),
  );
}

function decisionCard(decision, { student, openKeys, onSixthForm }) {
  const { row, kind } = decision;
  return h(
    "article",
    rowAttributes(row, `decision decision-${kind}`),
    h(
      "div",
      { class: "decision-head" },
      h("span", { class: "decision-icon" }, icon(kind)),
      h(
        "div",
        {},
        h("span", { class: "mono" }, `${kind === "decide" ? "Decision" : "To do"} · ${row.timing}`),
        h("h4", { class: "decision-title" }, decision.heading),
      ),
    ),
    h(
      "ol",
      { class: "questions" },
      decision.questions.map((q) => h("li", {}, q)),
    ),
    h("div", { class: "decision-foot" },
      decision.sixthForm && sixthFormToggle(student, onSixthForm),
      statusTag(row)),
    flap(openKeys, `${student.id}-${row.id}`, "What we know", ...itemBody(row)),
  );
}

function yearPanel(year, context) {
  const when = whenText(year.key, context.currentYear);
  return h(
    "div",
    { class: `year-panel phase-${year.phase.id}`, "data-year": String(year.key) },
    h(
      "div",
      { class: "year-banner" },
      icon(year.phase.id),
      h(
        "div",
        {},
        h("h3", { class: "year-title" }, year.title),
        h("p", { class: "mono" }, [year.phase.label, year.calendar, when].filter(Boolean)
          .filter((v, i, all) => all.indexOf(v) === i && !(i === 0 && v === year.title))
          .join(" · ")),
      ),
    ),
    year.decisions.length === 0
      ? h("p", { class: "calm" }, "Nothing to decide this year.")
      : h("div", { class: "decisions" }, year.decisions.map((d) => decisionCard(d, context))),
    year.others.length > 0 &&
      flap(
        context.openKeys,
        `${context.student.id}-year-${year.key}`,
        `Other dates and facts (${year.others.length})`,
        h("div", { class: "row-grid" }, year.others.map((row) =>
          h(
            "article",
            rowAttributes(row, "row"),
            h("span", { class: "mono row-when" }, row.timing),
            itemBody(row),
          ),
        )),
      ),
  );
}

function branchSummary(branch, name) {
  if (branch === "ns") return h("p", { class: "hint" }, `${name}'s roadmap includes National Service.`);
  if (branch === "direct") {
    return h("p", { class: "hint" }, `${name}'s roadmap goes straight from school to university.`);
  }
  return banner(
    "warning",
    `Set gender and residency in ${name}'s profile to see the rest of the roadmap.`,
  );
}

// ui holds the open flaps and the year being viewed for each student.
export function roadmapSection(student, { ui, onSixthForm }) {
  const roadmap = buildRoadmap(student);
  const focus = buildFocus(roadmap);
  const name = student.nickname || "This student";
  const context = {
    student,
    onSixthForm,
    openKeys: ui.open,
    currentYear: roadmap.currentYear,
  };

  const panels = focus.years.map((year) => yearPanel(year, context));
  const next = h("div", { class: "next" });
  const path = yearPath(focus.years, panels, {
    onSelect: (key) => {
      ui.years.set(student.id, key);
      // Points to the following year that needs attention.
      const index = focus.years.findIndex((y) => y.key === key);
      const following = focus.upcoming.find((y) => focus.years.indexOf(y) > index);
      next.replaceChildren(
        ...(following
          ? [h(
              "button",
              { type: "button", class: "btn next-button", onclick: () => path.choose(following.key) },
              `After that: ${following.decisions.map((d) => d.short).join(", ")} · ${following.title} →`,
            )]
          : []),
      );
    },
  });

  const saved = ui.years.get(student.id);
  path.choose(focus.years.some((y) => y.key === saved) ? saved : focus.startYear);

  return h(
    "div",
    { class: "stack" },
    branchSummary(roadmap.branch, name),
    student.schoolYear === null &&
      banner("warning", "Add the school year in the profile to put dates on the path."),
    path.element,
    panels,
    next,
    (roadmap.notes.length > 0 || roadmap.school.note) &&
      flap(
        ui.open,
        `${student.id}-notes`,
        `Good to know for ${name}`,
        roadmap.school.note && h("p", {}, roadmap.school.note),
        h("div", { class: "split" }, roadmap.notes.map((note) =>
          h("article", { class: "note", "data-item": note.id }, itemBody(note)))),
      ),
    h(
      "p",
      { class: "hint" },
      "The questions are conversation starters drafted by Claude. They are not school or university rules.",
    ),
  );
}
