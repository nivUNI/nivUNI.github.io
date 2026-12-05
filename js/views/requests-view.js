// PRD B3: "I'd like to try..." for the child (Project tab), and the parent's
// answer in Needs you. The child sees their own requests and a calm line for
// each answer; a reason for Not now is said in person, never typed here.

import { banner, h } from "../dom.js";
import { CHILD_TRY_OPTIONS } from "../../data/guidance.js";
import { answerRequest, createRequest, MAX_REQUEST, openRequests, requests } from "../requests.js";

const CHILD_ANSWER = {
  allowed: "Your parent said yes. Plan it together.",
  not_now: "Not now. Your parent will tell you why.",
  talk: "Your parent wants to talk about it.",
};

export function childAsk(student, app) {
  const state = (app.ui.tryAsk ??= {});
  const text = h("input", {
    id: "try-text", class: "control", type: "text", maxlength: String(MAX_REQUEST), autocomplete: "off",
    value: state[student.id] ?? "", oninput: (e) => { state[student.id] = e.target.value; },
  });
  const problem = h("div", { role: "alert" });
  const send = (words) => {
    let request;
    try {
      request = createRequest(words);
    } catch (err) {
      problem.replaceChildren(banner("error", err.message));
      text.focus();
      return null;
    }
    state[student.id] = "";
    return app.saveEntry("themeRequests", request, "Sent. Your parent will see it.");
  };
  const mine = requests(student).slice(0, 5);
  return h("details", { class: "flap try-pill", "data-try": "", open: app.ui.open.has("try-ask") ? "open" : null,
    ontoggle: (e) => { if (e.target.open) app.ui.open.add("try-ask"); else app.ui.open.delete("try-ask"); } },
    h("summary", {}, "Want to try something else? Ask your parent"),
    h("div", { class: "stack" },
      h("div", { class: "chip-row", role: "group", "aria-label": "Pick one" },
        CHILD_TRY_OPTIONS.map((label) => h("button", { type: "button", class: "chip", "data-try-option": "", onclick: () => send(label) }, label))),
      h("form", { class: "stack", onsubmit: (e) => { e.preventDefault(); send(text.value); } },
        h("label", { class: "field-label", for: "try-text" }, "Or say it in your own words"),
        text,
        problem,
        h("div", { class: "actions" }, h("button", { type: "submit", class: "btn btn-primary" }, "Send to my parent"))),
      mine.length > 0 && h("ul", { class: "plain-list", "data-my-requests": "" }, mine.map((r) => h("li", { "data-request": r.id },
        h("strong", {}, r.text), " ", h("span", { class: "hint" }, r.answer ? CHILD_ANSWER[r.answer] : "Sent. Waiting for your parent."))))));
}

// Needs you: one line per open request, with the three answers.
export function requestLines(student, app) {
  const answer = (r, choice, message) => app.saveEntry("themeRequests", answerRequest(r, choice), message);
  return openRequests(student).map((r) => h("div", { class: "stack", "data-needs": "theme-request", "data-request": r.id },
    h("p", {}, `${student.nickname} would like to try: "${r.text}".`),
    h("p", { class: "hint" }, `Not now: say why in person. Nothing you type here reaches ${student.nickname}; they see only your answer.`),
    h("div", { class: "actions" },
      h("button", { type: "button", class: "btn", "data-answer": "allowed",
        onclick: () => answer(r, "allowed", `Saved. Plan it together, or allow a matching idea in What can show up.`) }, "Allow"),
      h("button", { type: "button", class: "btn", "data-answer": "not_now",
        onclick: () => answer(r, "not_now", `Saved. Tell ${student.nickname} why in person.`) }, "Not now"),
      h("button", { type: "button", class: "btn", "data-answer": "talk",
        onclick: () => answer(r, "talk", `Saved. Find a time to talk with ${student.nickname}.`) }, "Talk"))));
}
