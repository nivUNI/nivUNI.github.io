import { banner, h, section } from "../dom.js";
import { buildRoadmap } from "../roadmap.js";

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
    h("div", { class: "row-meta" }, statusTag(item), h("span", { class: "mono" }, `Source: ${item.source}`)),
  ];
}

function branchSummary(branch, name) {
  if (branch === "ns") return banner("info", `${name}'s roadmap includes National Service.`);
  if (branch === "direct") {
    return banner("info", `${name}'s roadmap goes straight from school to university.`);
  }
  return banner(
    "warning",
    `Set sex and residency in ${name}'s profile to see the rest of the roadmap.`,
  );
}

export function roadmapSection(student, { onSixthForm }) {
  const roadmap = buildRoadmap(student);
  const name = student.nickname || "This student";
  const chosen = SIXTH_FORM_CHOICES.find(([v]) => v === student.pathway.sixthForm);

  const fork = h(
    "div",
    { class: "field" },
    h("span", { class: "field-label", id: "fork-label" }, "Sixth Form plan"),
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
    h("p", { class: "hint" }, "A planning note only. The choice depends on the course and country."),
  );

  const notes = roadmap.notes.map((note) =>
    h("article", { class: "note", "data-item": note.id }, itemBody(note)),
  );

  const timeline = h(
    "ol",
    { class: "timeline" },
    roadmap.groups.map((group) =>
      h(
        "li",
        { class: `year-card${group.isCurrent ? " is-current" : ""}` },
        h(
          "div",
          { class: "year-head" },
          h("h3", { class: "subhead" }, group.title),
          group.calendar && h("span", { class: "mono" }, group.calendar),
          group.isCurrent && h("span", { class: "tag tag-current" }, "Now"),
          group.key === 12 && chosen[0] && h("span", { class: "tag" }, `Plan: ${chosen[1]}`),
        ),
        group.rows.length === 0 && h("p", { class: "hint" }, "Nothing recorded for this year."),
        group.rows.map((row) =>
          h(
            "article",
            {
              class: "row",
              "data-item": row.id,
              "data-branch": row.branches.length === 1 ? row.branches[0] : "all",
            },
            h("span", { class: "mono row-when" }, row.timing),
            itemBody(row),
          ),
        ),
      ),
    ),
  );

  return section(
    "01",
    "Roadmap",
    branchSummary(roadmap.branch, name),
    roadmap.school.note && banner("info", roadmap.school.note),
    student.schoolYear === null &&
      banner("warning", "Add the school year in the profile to put dates on the timeline."),
    fork,
    notes.length > 0 && h("div", { class: "notes" }, notes),
    timeline,
  );
}
