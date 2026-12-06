import { banner, choiceGrid, h, tabs } from "../dom.js";
import { createWellbeingCheck, currentTask, live, wellbeingDue, wellbeingPeriod } from "../entries.js";
import { STRESS_LABELS } from "./guardrails-view.js";
import { prepareSection } from "./prepare-view.js";
import { studentPath } from "./student-path.js";
import { chosenUniversities, studentUniversities } from "./university-view.js";
import { studentAnswers, studentNoticed, studentQuestionsNudge, studentStarter, studentStep } from "./term-view.js";
import { formatClock } from "../recorder.js";
import { feelingLabel } from "../feelings.js";
import { QUESTIONS } from "../reflection.js";
import { agreePanel } from "./agree-view.js";
import { studentNextStep, studentProject, taskProjectLine } from "./record-view.js";
import { filmTab, filmToday, tabLabelFor } from "./film-view.js";
import { shown } from "../../data/pilot.js";
import { canSeeUniversities } from "../branch.js";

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

// With no task there is nothing to do. With one, it is shown inside the
// reflection card (see composer-view.js), once, so nothing repeats.
function noTaskCard() {
  return h(
    "section",
    { class: "card stack" },
    h("h2", { class: "section-title" }, "Your challenge"),
    h("p", {}, "You have no challenge right now."),
  );
}

// The lines around the task's title in that card: where it comes from, and hints.
function taskAround(task, student, film) {
  if (!task) return {};
  return {
    kicker: h("div", { class: "stack" },
      h("span", { class: "mono" }, task.durationMin ? `Your challenge · ${task.durationMin} minutes` : "Your challenge"),
      taskProjectLine(student, task),
      film.strip),
    below: task.hints.length > 0 &&
      h("details", {},
        h("summary", {}, "Need a starting hint?"),
        h("ul", {}, task.hints.map((hint) => h("li", {}, hint)))),
  };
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
      h("div", { class: choiceGrid(buttons.length), role: "group", "aria-labelledby": "w-stress-label" }, buttons),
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
    h("p", {}, `There's one question for you ${wellbeingPeriod()}.`),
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

// Safari only, until put away: the app is safer and opens like an app from the
// Home Screen (Safari can clear a website's saved data after weeks unused).
function homeTipCard({ dismissHomeTip }) {
  return h("section", { class: "card stack", "data-tip": "home-screen", "aria-label": "Add to Home Screen" },
    h("span", { class: "mono" }, "Tip"),
    h("p", {}, "Add NivUNI to your Home Screen: tap Share (the square with an arrow), then Add to Home Screen. " +
      "It opens like an app, and your work is kept safer."),
    h("div", { class: "actions" }, h("button", { type: "button", class: "btn", onclick: dismissHomeTip }, "Got it")));
}

// One piece of submitted work, read like a voice memo: which project, the
// title, the recording, then what was written. student (optional) adds the
// project and step from its task. forStudent adds that the parent can see it:
// everything submitted reaches the parent (docs/DESIGN_MAP.md, "Pushed to the parent").
export function reflectionCard(entry, getAudio, student = null, { forStudent = false, shared = true, onShare = null, feeling = null } = {}) {
  const task = student && entry.taskId ? live(student.tasks).find((t) => t.id === entry.taskId) : null;
  return h(
    "article",
    { class: "card memo" },
    h("div", { class: "memo-head" },
      task && taskProjectLine(student, task),
      feelingLabel(feeling) && h("span", { class: "tag", "data-feeling-tag": feeling }, feelingLabel(feeling)),
      h("span", { class: "mono memo-date" }, dateText(entry.date))),
    h("h3", { class: "subhead" }, entry.taskTitle || "Reflection"),
    entry.audioRef && getAudio && playButton(entry, getAudio),
    // The child owns sharing (owner, 6 Dec 2026): one tap shares or takes it back.
    forStudent && h("div", { class: "memo-share", "data-shared": String(shared) },
      h("span", { class: "hint" }, shared ? "Your parent can see this." : "Only you can see this."),
      onShare && h("button", { type: "button", class: "btn", onclick: () => onShare(entry, !shared) },
        shared ? "Stop sharing" : "Share with my parent")),
    h(
      "dl",
      { class: "answers" },
      QUESTIONS.map((q) => [h("dt", {}, q.label), h("dd", {}, entry[q.key])]),
    ),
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
  // A suggestion or the next milestone, once a parent has answered the starter questions.
  const film = filmToday(student, app);
  const entries = live(student.reflections);
  const askWellbeing = !app.wellbeingLater && wellbeingDue(student, new Date(), undefined, app.wellbeingAskedAt);
  const portfolio = h(
    "section",
    { class: "stack" },
    h("h2", { class: "section-title" }, "Your portfolio"),
    entries.length === 0
      // Rule C2: one calm line and one action, no empty box.
      ? h("div", { class: "empty-line", "data-portfolio-empty": "" },
          h("p", {}, "Nothing here yet. Finish a step on Today and it's kept here."),
          h("button", { type: "button", class: "btn btn-primary", onclick: () => app.openStudent("today") }, "Go to Today"))
      : h("div", { class: "split" }, entries.map((entry) => reflectionCard(entry, getAudio, student, {
        forStudent: true,
        shared: !(app.privateWork ?? []).includes(entry.id),
        feeling: (app.workFeelings ?? {})[entry.id] ?? null,
        onShare: (e, share) => app.setShared(e.id, share),
      }))),
  );
  // Three daily tabs. The look-ahead pages sit together under More.
  const more = [
    { key: "path", label: "My path", content: studentPath(student, ui, app.openStudent) },
    { key: "start", label: "Start now", content: prepareSection(student, ui) },
    {
      key: "agree",
      label: "Do we agree?",
      content: h("section", { class: "stack" }, h("h2", { class: "section-title" }, "Do we agree?"), agreePanel(student, app, "student")),
    },
    // PRD J1: only from the year the parent set (Year 10 by default).
    canSeeUniversities(student) && chosenUniversities(student).length > 0 && {
      key: "universities",
      label: "Universities",
      content: studentUniversities(student, app),
    },
  ].filter((part) => part && shown(part.key));
  const items = [
    {
      key: "today",
      label: "Today",
      icon: "home",
      content: h("div", { class: "stack today" }, app.homeTip && homeTipCard(app), studentNoticed(student, onSave, { today: true }), studentQuestionsNudge(student, app), film.node, askWellbeing && wellbeingCard(app), task ? null : noTaskCard(),
        composer && composer.node(taskAround(task, student, film)),
        film.hideNudge ? null : studentNextStep(student, app)),
    },
    {
      key: "project",
      label: tabLabelFor(student),
      icon: "film",
      content: studentProject(student, app, {
        film: filmTab(student, app),
        starter: studentStarter(student, onSave),
        step: [studentNoticed(student, onSave), studentStep(student, ui)],
        answers: studentAnswers(student, ui, onSave),
      }),
    },
    { key: "portfolio", label: "Portfolio", icon: "do", content: portfolio },
    { key: "more", label: "More", icon: "more", content: tabs(ui, "student-more", more, { className: "subtabs", label: "More" }) },
  ];
  return h("main", { class: "student" }, tabs(ui, "student", items));
}
