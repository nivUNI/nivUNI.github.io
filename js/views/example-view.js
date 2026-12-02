// One real, sourced example for a theme. This is the only place examples are
// shown: under the theme the student picks, and under a project for the parent.

import { field, h } from "../dom.js";
import { EXAMPLE_PROMPT, EXAMPLE_STATUS_LABELS, THEME_EXAMPLES_SOURCED } from "../../data/examples.js";
import { createEvidence } from "../profile.js";

// The student reads it and says what they would do differently; that answer
// goes to the parent as "Beyond the syllabus" evidence to confirm.
export function exampleCard(student, app, themeKey, { forParent }) {
  const ex = THEME_EXAMPLES_SOURCED[themeKey];
  if (!ex) return null;
  const answer = !forParent && ex.status !== "none" && h("form", {
    class: "stack",
    onsubmit: (event) => {
      event.preventDefault();
      const text = event.target.elements.differently.value.trim();
      if (!text) return;
      app.saveEntry("profileEvents",
        createEvidence({ kind: "beyond", text: `Read "${ex.title}" (${ex.source}). I would: ${text}`, by: "student", confirmed: false }),
        "Sent to your parent to confirm.");
    },
  },
  field(EXAMPLE_PROMPT, h("textarea", { id: `example-${themeKey}`, name: "differently", class: "control", rows: "3" })),
  h("div", { class: "actions" }, h("button", { type: "submit", class: "btn btn-primary" }, "Send")));
  return h("article", { class: `example-card is-${ex.status}`, "data-example": themeKey, "aria-label": "What a good idea looks like" },
    h("span", { class: `example-status is-${ex.status}` }, EXAMPLE_STATUS_LABELS[ex.status]),
    h("h4", { class: "subhead" }, ex.title),
    h("p", {}, ex.summary),
    ex.why && h("p", { class: "hint" }, ex.status === "none" ? ex.why : `Why it worked: ${ex.why}`),
    h("p", { class: "example-source" }, "Source: ",
      h("a", { href: ex.url, target: "_blank", rel: "noopener noreferrer" }, ex.source)),
    forParent && ex.status !== "none" && h("p", { class: "hint" }, `${student.nickname} is asked: "${EXAMPLE_PROMPT}"`),
    answer);
}
