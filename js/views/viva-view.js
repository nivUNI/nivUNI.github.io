// Parent: viva review of submitted work. Four scores from 1 to 5 and two
// yes/no checks for each reflection.

import { banner, h } from "../dom.js";
import { SCORE_KEYS } from "../schema.js";
import { createVivaReview, isReviewComplete, live, reviewQueue, vivaAverage } from "../entries.js";

export const CRITERIA = {
  reasoning: ["Reasoning", "Explains the steps and why each one follows."],
  transparency: ["Tool transparency", "Says plainly what help, tools or AI were used, and for what."],
  counterArgs: ["Counter-claims", "Deals with an objection or another way of seeing it."],
  iteration: ["Next iteration", "Has a concrete idea for doing it better next time."],
};

const CHECKS = {
  explainsWithoutNotes: "Can they explain and defend their reasoning without notes?",
  findsErrors: "Can they find and explain errors in their own work or in an AI-written argument?",
};

const dateText = (iso) =>
  new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });

let groupCount = 0;

function radioGroup(legend, hint, options, value) {
  const name = `g${++groupCount}`;
  return h(
    "fieldset",
    { class: "field score-group" },
    h("legend", { class: "field-label" }, legend),
    hint && h("p", { class: "hint" }, hint),
    h(
      "div",
      { class: "score-options" },
      options.map(([v, label, aria]) =>
        h(
          "label",
          { class: "score-option" },
          h("input", { type: "radio", name, value: String(v), checked: value === v, "aria-label": aria ?? label }),
          h("span", {}, label),
        ),
      ),
    ),
  );
}

const picked = (group) => group.querySelector("input:checked")?.value ?? null;

function answers(reflection) {
  return h(
    "dl",
    { class: "answers" },
    h("dt", {}, "What did I actually do?"),
    h("dd", {}, reflection.q1 || "No answer."),
    h("dt", {}, "What help or tools did I use, if any?"),
    h("dd", {}, reflection.q2 || "No answer."),
    h("dt", {}, "What would I do differently next time?"),
    h("dd", {}, reflection.q3 || "No answer."),
  );
}

function reviewForm(student, reflection, review, { saveEntry }) {
  const draft = review ?? createVivaReview(reflection.id);
  const task = student.tasks.find((t) => t.id === reflection.taskId);
  const scoreGroups = Object.fromEntries(
    SCORE_KEYS.map((key) => [
      key,
      radioGroup(
        CRITERIA[key][0],
        CRITERIA[key][1],
        [1, 2, 3, 4, 5].map((n) => [n, String(n), `${CRITERIA[key][0]} ${n} of 5`]),
        draft.scores[key],
      ),
    ]),
  );
  const checkGroups = Object.fromEntries(
    Object.entries(CHECKS).map(([key, question]) => [
      key,
      radioGroup(question, null, [[true, "Yes"], [false, "No"], [null, "Not checked yet"]], draft.checks[key]),
    ]),
  );
  const notes = h("textarea", {
    id: `v-notes-${reflection.id}`, class: "control textarea", rows: "3", maxlength: "20000",
  });
  notes.value = draft.notes;

  async function submit(event) {
    event.preventDefault();
    const scores = Object.fromEntries(
      SCORE_KEYS.map((key) => {
        const v = picked(scoreGroups[key]);
        return [key, v === null ? null : Number(v)];
      }),
    );
    const checks = Object.fromEntries(
      Object.keys(CHECKS).map((key) => {
        const v = picked(checkGroups[key]);
        return [key, v === "true" ? true : v === "false" ? false : null];
      }),
    );
    const next = { ...draft, scores, checks, notes: notes.value.trim(), date: new Date().toISOString() };
    await saveEntry(
      "vivaReviews",
      next,
      isReviewComplete(next) ? "Viva review saved." : "Review saved. It stays in the waiting list until every score and check is filled in.",
    );
  }

  return h(
    "form",
    { class: "form", onsubmit: submit, novalidate: "novalidate", "aria-label": `Viva review: ${reflection.taskTitle || "reflection"}` },
    task?.vivaQuestions.length > 0 &&
      h(
        "div",
        { class: "note" },
        h("p", { class: "field-label" }, "Questions to ask"),
        h("ul", { class: "plain-list" }, task.vivaQuestions.map((q) => h("li", {}, q))),
      ),
    h("p", { class: "hint" }, "Ask them to talk you through the work without notes first, then score."),
    h("div", { class: "score-grid" }, SCORE_KEYS.map((key) => scoreGroups[key])),
    Object.values(checkGroups),
    h(
      "div",
      { class: "field" },
      h("label", { class: "field-label", for: notes.id }, "Notes (optional)"),
      notes,
    ),
    h("div", { class: "actions" }, h("button", { type: "submit", class: "btn btn-primary" }, "Save review")),
  );
}

function reviewSummary(review) {
  const avg = vivaAverage(review);
  const yesNo = (v) => (v === true ? "Yes" : v === false ? "No" : "Not checked");
  return h(
    "div",
    { class: "stack" },
    h(
      "ul",
      { class: "score-summary" },
      SCORE_KEYS.map((key) => h("li", {}, h("span", {}, CRITERIA[key][0]), h("strong", {}, `${review.scores[key] ?? "–"} / 5`))),
    ),
    h(
      "ul",
      { class: "plain-list" },
      Object.entries(CHECKS).map(([key, q]) => h("li", {}, `${q} ${yesNo(review.checks[key])}.`)),
    ),
    review.notes && h("p", { class: "prompt" }, review.notes),
    avg !== null && h("p", { class: "mono" }, `Average ${avg} / 5`),
  );
}

function entryCard(student, { reflection, review }, actions, reviewed) {
  const body = h("div", { class: "stack" });
  const showForm = () => body.replaceChildren(reviewForm(student, reflection, review, actions));
  if (reviewed) {
    body.replaceChildren(
      reviewSummary(review),
      h("div", { class: "actions" }, h("button", { type: "button", class: "btn", onclick: showForm }, "Change review")),
    );
  } else {
    showForm();
  }
  return h(
    "article",
    { class: "card stack", "data-reflection": reflection.id },
    h(
      "div",
      { class: "row-meta" },
      h("span", { class: "mono" }, dateText(reflection.date)),
      review && !reviewed && h("span", { class: "tag tag-unverified" }, "Review started"),
      reflection.audioRef && h("span", { class: "tag" }, "Voice recording"),
    ),
    h("h3", { class: "subhead" }, reflection.taskTitle || "Reflection"),
    answers(reflection),
    body,
  );
}

export function vivaPanel(student, actions) {
  const { waiting, reviewed } = reviewQueue(student);
  // Reviews not tied to a piece of work, such as those brought over from v1.
  const linked = new Set(live(student.reflections).map((r) => r.id));
  const unlinked = live(student.vivaReviews).filter((v) => !linked.has(v.reflectionId));
  return h(
    "div",
    { class: "stack" },
    waiting.length === 0
      ? h("p", {}, `Nothing from ${student.nickname} is waiting for a viva review.`)
      : [
          banner("info", `${waiting.length} piece(s) of work waiting for a viva review.`),
          waiting.map((item) => entryCard(student, item, actions, false)),
        ],
    reviewed.length > 0 &&
      h(
        "details",
        {},
        h("summary", {}, `Reviewed (${reviewed.length})`),
        h("div", { class: "stack" }, reviewed.map((item) => entryCard(student, item, actions, true))),
      ),
    unlinked.length > 0 &&
      h(
        "details",
        {},
        h("summary", {}, `Earlier reviews not linked to a piece of work (${unlinked.length})`),
        h(
          "div",
          { class: "stack" },
          unlinked.map((review) =>
            h("article", { class: "card stack" }, h("span", { class: "mono" }, dateText(review.date)), reviewSummary(review)),
          ),
        ),
      ),
  );
}
