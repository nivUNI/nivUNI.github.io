import { banner, flap, h, icon } from "../dom.js";
import { TOPICS, WITHOUT_SAT } from "../../data/prepare.js";

function practiceCard(item, number) {
  const feedback = h("div", { "aria-live": "polite" });
  const buttons = item.choices.map((choice, i) =>
    h(
      "button",
      {
        type: "button",
        class: "choice",
        onclick: (event) => {
          const right = i === item.answer;
          for (const b of buttons) b.classList.remove("is-right", "is-wrong");
          event.currentTarget.classList.add(right ? "is-right" : "is-wrong");
          feedback.replaceChildren(
            right
              ? banner("success", `Yes. ${item.why}`)
              : banner("info", "Not this one. Read it again and try another."),
          );
        },
      },
      choice,
    ),
  );
  return h(
    "div",
    { class: "practice" },
    h("p", { class: "practice-prompt" }, h("span", { class: "mono" }, `Try ${number}  `), item.prompt),
    h("div", { class: "choices" }, buttons),
    feedback,
  );
}

function topicPanel(topic, { showSat, openKeys }) {
  const facts = topic.satFacts;
  const wording = showSat ? topic : { ...topic, ...WITHOUT_SAT[topic.id] };
  const factsBody = () => [
    h("p", {}, facts.text),
    facts.list.length > 0 && h("ul", { class: "plain-list" }, facts.list.map((x) => h("li", {}, x))),
    h(
      "div",
      { class: "row-meta" },
      h("span", { class: "tag tag-verified" }, `Verified ${facts.lastVerified}`),
      h("span", { class: "mono" }, `Source: ${facts.source}`),
    ),
  ];
  return h(
    "div",
    { class: `topic-panel topic-${topic.id}`, "data-topic": topic.id },
    h(
      "div",
      { class: "stack" },
      h("h3", { class: "decision-title" }, wording.question),
      h("p", { class: "big-answer" }, wording.answer),
      showSat && topic.showFacts && factsBody(),
      showSat &&
        h("p", { class: "hint" }, "You do not need test practice yet. A first SAT sitting is planned for Year 12."),
      h("h4", { class: "row-title" }, "Start this week"),
      h("ol", { class: "questions" }, topic.habits.map((habit) => h("li", {}, habit))),
      showSat && !topic.showFacts &&
        flap(openKeys, `sat-${topic.id}`, "What the SAT asks", factsBody()),
    ),
    h(
      "div",
      { class: "stack" },
      h("h4", { class: "row-title" }, "Have a go"),
      topic.passage && h("blockquote", { class: "passage" }, topic.passage),
      topic.practice.map((item, i) => practiceCard(item, i + 1)),
      h("p", { class: "hint" }, "These ideas and practice questions were written by Claude. They are not real SAT questions."),
    ),
  );
}

export function prepareSection(student, ui) {
  const context = { showSat: student.targetRegions.includes("US"), openKeys: ui.open };
  const panels = TOPICS.map((topic) => topicPanel(topic, context));
  const tiles = TOPICS.map((topic) =>
    h(
      "button",
      {
        type: "button",
        class: `tile topic-${topic.id}`,
        "data-topic": topic.id,
        onclick: () => choose(topic.id),
      },
      icon(topic.id),
      h("span", {}, topic.name),
    ),
  );

  function choose(id) {
    ui.topic = id;
    for (const panel of panels) panel.hidden = panel.dataset.topic !== id;
    for (const tile of tiles) tile.setAttribute("aria-expanded", String(tile.dataset.topic === id));
  }
  choose(ui.topic ?? TOPICS[0].id);

  return h(
    "section",
    { class: "stack" },
    h("h2", { class: "section-title" }, "What can you start now?"),
    h("div", { class: "tiles" }, tiles),
    panels,
  );
}
