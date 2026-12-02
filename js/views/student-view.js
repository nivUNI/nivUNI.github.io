import { banner, h, tabs } from "../dom.js";
import { createWellbeingCheck, currentTask, live, wellbeingDue } from "../entries.js";
import { STRESS_LABELS } from "./guardrails-view.js";
import { prepareSection } from "./prepare-view.js";
import { studentPath } from "./student-path.js";
import { chosenUniversities, studentUniversities } from "./university-view.js";
import { studentAnswers, studentStarter, studentStep } from "./term-view.js";
import { formatClock } from "../recorder.js";
import { QUESTIONS } from "../reflection.js";
import { agreePanel } from "./agree-view.js";
import { studentNextStep, studentProfile, studentProject, taskProjectLine } from "./record-view.js";

// One playable address per recording while the app is open.
const playable = new Map();

function playButton(entry, getAudio) {
  const ref = entry.audioRef;
  const holder = h("div", { class: "stack" });
  const label = `Play recording${entry.durationSec ? ` · ${formatClock(entry.durationSec)}` : ""}`;

  function showPlayer(url, autoplay) {
    const player = h("audio", { class: "player", controls: "", preload: "metadata", src: url });
    holder.replaceChildren(player);
    if (autoplay) {
      player.play().catch(() => {
        // Playback blocked until another tap; the controls are there for that.
      });
    }
  }

  async function load() {
    if (playable.has(ref.key)) {
      showPlayer(playable.get(ref.key), true);
      return;
    }
    button.disabled = true;
    try {
      const audio = await getAudio(ref.key);
      if (!audio) {
        holder.replaceChildren(
          banner("info", "This recording is not on this device. Recordings stay on the device they were made on."),
        );
        return;
      }
      const url = URL.createObjectURL(new Blob([audio.data], { type: audio.mimeType || ref.mimeType }));
      playable.set(ref.key, url);
      showPlayer(url, true);
    } catch (err) {
      button.disabled = false;
      holder.replaceChildren(button, banner("error", `The recording could not be opened. ${err.message}`));
    }
  }

  const button = h("button", { type: "button", class: "btn", onclick: load }, h("span", { class: "tri", "aria-hidden": "true" }), label);
  if (playable.has(ref.key)) showPlayer(playable.get(ref.key), false);
  else holder.append(button);
  return holder;
}

const dateText = (iso) =>
  new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });

function taskCard(task, student) {
  if (!task) {
    return h(
      "section",
      { class: "card stack" },
      h("h2", { class: "section-title" }, "Your challenge"),
      h("p", {}, "You have no challenge right now."),
    );
  }
  return h(
    "section",
    { class: "card stack" },
    h("span", { class: "mono" }, task.durationMin ? `Your challenge · ${task.durationMin} minutes` : "Your challenge"),
    h("h2", { class: "section-title" }, task.title),
    taskProjectLine(student, task),
    h("p", { class: "prompt" }, task.prompt),
    task.hints.length > 0 &&
      h(
        "details",
        {},
        h("summary", {}, "Need a starting hint?"),
        h("ul", {}, task.hints.map((hint) => h("li", {}, hint))),
      ),
  );
}

// The termly question. Answering is optional, and "Not now" puts it off.
function wellbeingCard({ answerWellbeing, wellbeingNotNow }) {
  const words = h("textarea", { id: "w-stop", class: "control textarea", rows: "3", maxlength: "20000" });
  let stress = null;
  const buttons = STRESS_LABELS.map((label, i) =>
    h("button", {
      type: "button",
      class: "toggle",
      "aria-pressed": "false",
      onclick: (event) => {
        stress = stress === i + 1 ? null : i + 1;
        for (const b of buttons) b.setAttribute("aria-pressed", String(b === event.currentTarget && stress !== null));
      },
    }, label),
  );
  const problem = h("div", { role: "alert" });
  async function submit(event) {
    event.preventDefault();
    problem.replaceChildren();
    try {
      await answerWellbeing(createWellbeingCheck({ stopDoing: words.value.trim(), stress }));
    } catch (err) {
      problem.append(banner("error", err.message));
    }
  }
  // Folded at first, so the question waits calmly until the student opens it.
  const form = h(
    "form",
    { class: "stack", onsubmit: submit, "aria-label": "Check-in" },
    h("label", { class: "section-title", for: words.id }, "Is there anything you want to stop doing?"),
    h("p", { class: "hint" }, "Anything at all, big or small. It's fine to leave it empty. Your parent will read what you write."),
    words,
    h(
      "div",
      { class: "field" },
      h("p", { class: "field-label", id: "w-stress-label" }, "How do things feel right now? (optional)"),
      h("div", { class: "toggle-group", role: "group", "aria-labelledby": "w-stress-label" }, buttons),
    ),
    problem,
    h(
      "div",
      { class: "actions" },
      h("button", { type: "submit", class: "btn btn-primary" }, "Save my answer"),
      h("button", { type: "button", class: "btn", onclick: wellbeingNotNow }, "Not now"),
    ),
  );
  const card = h(
    "section",
    { class: "card stack wellbeing", "aria-label": "A quick check-in" },
    h("span", { class: "mono" }, "A quick check-in"),
    h("p", {}, "There's one question for you this term."),
    h(
      "div",
      { class: "actions" },
      h("button", {
        type: "button",
        class: "btn btn-primary",
        onclick: () => {
          card.replaceChildren(h("span", { class: "mono" }, "A quick check-in"), form);
          words.focus();
        },
      }, "Answer it"),
      h("button", { type: "button", class: "btn", onclick: wellbeingNotNow }, "Not now"),
    ),
  );
  return card;
}

export function reflectionCard(entry, getAudio) {
  return h(
    "article",
    { class: "card stack" },
    h("span", { class: "mono" }, dateText(entry.date)),
    h("h3", { class: "subhead" }, entry.taskTitle || "Reflection"),
    h(
      "dl",
      { class: "answers" },
      QUESTIONS.map((q) => [h("dt", {}, q.label), h("dd", {}, entry[q.key])]),
    ),
    entry.audioRef && getAudio && playButton(entry, getAudio),
  );
}

export function studentView(app) {
  const { student, ui, onSave, composer, getAudio } = app;
  if (!student) {
    return h(
      "main",
      { class: "student" },
      h("section", { class: "card stack" }, h("p", {}, "Ask a parent to set up your profile first.")),
    );
  }
  const task = currentTask(student);
  const entries = live(student.reflections);
  const askWellbeing = !app.wellbeingLater && wellbeingDue(student, new Date(), undefined, app.wellbeingAskedAt);
  const portfolio = h(
    "section",
    { class: "stack" },
    h("h2", { class: "section-title" }, "Your portfolio"),
    entries.length === 0
      ? h("p", { class: "hint" }, "Nothing saved yet.")
      : h("div", { class: "split" }, entries.map((entry) => reflectionCard(entry, getAudio))),
  );
  // Four daily tabs. The look-ahead pages sit together under More.
  const more = [
    { key: "path", label: "My path", content: studentPath(student, ui) },
    { key: "start", label: "Start now", content: prepareSection(student, ui) },
    {
      key: "agree",
      label: "Do we agree?",
      content: h("section", { class: "stack" }, h("h2", { class: "section-title" }, "Do we agree?"), agreePanel(student, app, "student")),
    },
    chosenUniversities(student).length > 0 && {
      key: "universities",
      label: "Universities",
      content: studentUniversities(student, ui),
    },
  ].filter(Boolean);
  const items = [
    {
      key: "today",
      label: "Today",
      content: h("div", { class: "stack" }, taskCard(task, student), composer && composer.node(), studentNextStep(student, app)),
    },
    {
      key: "project",
      label: "My project",
      content: studentProject(student, app, {
        starter: studentStarter(student, onSave),
        step: studentStep(student, ui),
        answers: studentAnswers(student, ui, onSave),
      }),
    },
    { key: "record", label: "My profile", content: studentProfile(student, app) },
    { key: "portfolio", label: "Portfolio", content: portfolio },
    { key: "more", label: "More", content: tabs(ui, "student-more", more, { className: "subtabs", label: "More" }) },
  ];
  return h("main", { class: "student" }, askWellbeing && wellbeingCard(app), tabs(ui, "student", items));
}
