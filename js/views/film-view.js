// The student's film (or other pack) screens: a suggestion on Today, a choice
// between two, the five-step strip, and one step with its milestones. Shapes
// follow the owner's design canvas. Nothing here is shown to a child until a
// parent has answered the starter questions.

import { flap, h, icon } from "../dom.js";
import { activeProject, createSkip, withStatus } from "../profile.js";
import { ideaSkipKey } from "../menu.js";
import { STATUS_CHOICES } from "../../data/packs.js";
import {
  audienceLine, beginReflection, chooseStarter, filmProject, filmQuiet, finishSmallBit, hasParentAnswers, journey, saveStatus,
  saveStuck, startProject, stuckChipsFor, suggestion, tickMilestone,
} from "../film.js";
import { live } from "../entries.js";
import { RUNG_KEYS } from "../schema.js";
import { studentCards } from "./cards-view.js";

const filmState = (ui) => (ui.film ??= { screen: "journey", rung: null, pick: false });

// Saves what changed in one step. Entries keep their own stamps.
function commit(app, next) {
  return app.saveTerm({ interests: next.interests, projects: next.projects, tasks: next.tasks });
}

const dots = (milestones) =>
  h("span", { class: "film-dots", role: "img",
    "aria-label": `${milestones.filter((m) => m.state === "done").length} of ${milestones.length} done` },
  milestones.map((m) => h("span", { class: `film-dot film-dot-${m.state === "done" ? "done" : "open"}` })));

const weeksText = (weeks) => (weeks ? `Wk ${weeks[0]}-${weeks[1]}` : "");

// ---- Today ----

// The frame a suggestion sits in: a film strip with the pitch inside.
function frame() {
  return h("div", { class: "film-frame", "aria-hidden": "true" },
    h("span", { class: "film-holes" }),
    h("span", { class: "film-screen" }, icon("film")),
    h("span", { class: "film-holes" }));
}

// The filming rules, as a numbered list (data/packs.js `safetyRules`).
export const rulesList = (pack) =>
  h("ol", { class: "film-rules" }, pack.safetyRules.map((rule) => h("li", {}, rule)));

const hasRules = (pack) => (pack.safetyRules?.length ?? 0) > 0;

// Before each new project: the rules, then start. `chose` is true when the
// child picked from "Which would you rather make?", which saves their tap.
function rulesCard(student, app) {
  const state = filmState(app.ui);
  const { pack, starter, chose } = state.rules;
  const start = () => {
    let next = chose ? chooseStarter(student, starter) : student;
    next = startProject(next, pack, starter);
    state.rules = null;
    state.screen = "journey";
    commit(app, next, "Started.");
  };
  return h("section", { class: "card stack film-card", "data-film": "rules", "aria-label": "Before you film" },
    h("span", { class: "mono" }, starter.title),
    h("h2", { class: "section-title" }, "Before you film"),
    rulesList(pack),
    h("button", { type: "button", class: "btn btn-primary film-start", onclick: start }, "Got it, start"),
    h("button", { type: "button", class: "btn", onclick: () => { state.rules = null; app.redraw(); } }, "Back"));
}

// Start a project, showing the filming rules first when the pack has them.
function begin(student, app, pack, starter, chose) {
  const state = filmState(app.ui);
  state.pick = false;
  if (hasRules(pack)) {
    state.rules = { pack, starter, chose };
    app.redraw();
    return;
  }
  const next = startProject(chose ? chooseStarter(student, starter) : student, pack, starter);
  state.screen = "journey";
  commit(app, next, "Started.");
}

function pickScreen(student, app, offer) {
  const state = filmState(app.ui);
  const choose = (pack, starter) => begin(student, app, pack, starter, true);
  const tile = ({ pack, starter }) => h("button", {
    type: "button", class: "film-choice", "data-starter": starter.id, onclick: () => choose(pack, starter),
  }, h("span", { class: "film-choice-icon", "aria-hidden": "true" }, icon(starter.icon ?? pack.icon ?? "film")),
  h("span", { class: "film-choice-title" }, starter.short ?? starter.title),
  h("span", { class: "hint" }, starter.teaser ?? starter.pitch));
  return h("section", { class: "card stack film-card", "aria-label": "Which would you rather make?" },
    h("h2", { class: "section-title" }, "Which would you rather make?"),
    h("div", { class: "film-choices" }, [offer.main, offer.other].filter((x) => x.starter).map(tile)),
    h("p", { class: "hint" }, "No wrong answer. You can change it later."),
    // Counted for the parent's mismatch line (PRD A4); nothing changes for the child.
    h("button", {
      type: "button", class: "btn",
      onclick: () => { state.pick = false; app.saveEntry("skippedNudges", createSkip(ideaSkipKey(offer.main.pack.id)), "OK. It's still here if you want it."); },
    }, "Skip for now"));
}

// No reviewed pack fits yet: nothing to make, and no unchecked text shown.
function waitingCard() {
  return h("section", { class: "card stack film-card", "data-film": "waiting" },
    h("span", { class: "mono" }, "Your next thing to make"),
    h("p", { class: "film-pitch" }, "Your first idea is being got ready. Ask your parent."));
}

function suggestionCard(student, app) {
  const offer = suggestion(student);
  if (!offer) return waitingCard();
  const { pack, starter, other } = offer;
  const state = filmState(app.ui);
  if (state.rules) return rulesCard(student, app);
  if (state.pick) return pickScreen(student, app, { main: { pack, starter }, other: other ?? { starter: null } });
  return h("section", { class: "card stack film-card", "data-film": "suggestion" },
    h("span", { class: "mono" }, "Your next thing to make"),
    h("h2", { class: "section-title" }, starter.title),
    frame(),
    h("p", { class: "film-pitch" }, starter.pitch),
    h("button", {
      type: "button", class: "btn btn-primary film-start",
      onclick: () => begin(student, app, pack, starter, false),
    }, "Start"),
    other && h("button", {
      type: "button", class: "btn btn-quiet-ink",
      onclick: () => { state.pick = true; app.redraw(); },
    }, "Show me something else"),
    // Where this leads: the five steps, none started yet.
    h("div", { class: "film-progress film-progress-static" },
      h("span", { class: "film-strip-mini", "aria-hidden": "true" },
        RUNG_KEYS.map((key, i) => h("span", { class: `film-frame-mini film-frame-${i === 0 ? "current" : "locked"}` }))),
      h("span", { class: "film-progress-text" }, "Step 1 of 5")));
}

// Where it got hard: start with one small bit, then the whole step.
function smallBit(student, app, smaller) {
  return h("div", { class: "film-small", "data-film": "small-bit" },
    h("span", { class: "mono" }, "Start small"),
    h("p", {}, smaller.text),
    smaller.kind === "stuck" && h("button", {
      type: "button", class: "btn", "data-action": "small-done",
      onclick: () => app.saveTerm({ interests: finishSmallBit(student).interests }),
    }, "I did that bit"));
}

// Six quiet weeks: keep going, make it smaller, or try something else. Asked once.
function quietCard(student, app, found) {
  return h("section", { class: "card stack film-card", "data-film": "quiet", "aria-label": "Still keen?" },
    h("h2", { class: "section-title" }, "It has been a while. What now?"),
    h("div", { class: "toggle-group" }, STATUS_CHOICES.map((c) => h("button", {
      type: "button", class: "chip film-chip", "data-tag": c.tag,
      onclick: () => {
        filmState(app.ui).reply = c.reply;
        const fields = { interests: saveStatus(student, c.tag).interests };
        // "Try something else" really pauses the project: it moves to the shelf (F3).
        if (c.tag === "status:switch") fields.projects = withStatus(student, found.project.id, "paused");
        app.saveTerm(fields);
      },
    }, c.label))),
    h("p", { class: "hint" }, "No wrong answer."));
}

// "Step 1 of 5": a link to the strip.
function stripLink(trip, app) {
  const open = () => { app.ui.tab.student = "project"; filmState(app.ui).screen = "journey"; app.redraw(); };
  return h("button", { type: "button", class: "film-progress", onclick: open },
    h("span", { class: "film-strip-mini", "aria-hidden": "true" },
      trip.rungs.map((r) => h("span", { class: `film-frame-mini film-frame-${r.state}` }))),
    h("span", { class: "film-progress-text" }, `Step ${Math.min(trip.reached + 1, 5)} of 5`),
    icon("film"));
}

function progressCard(student, app, found) {
  const trip = journey(student, found);
  const now = trip.current;
  const rung = trip.rungs.find((r) => r.state === "current" || r.state === "waiting");
  let body;
  if (!rung) {
    body = h("p", {}, "Every step is done. Well done.");
  } else if (rung.state === "waiting") {
    body = h("p", {}, `Waiting for your parent to confirm: ${rung.title}.`);
  } else if (now.milestone.state === "doing") {
    body = h("p", {}, "Record or write what you did, below. Then you are done with this step.");
  } else {
    const m = now.milestone;
    body = [
      h("p", { class: "film-pitch" }, m.text),
      now.smaller && smallBit(student, app, now.smaller),
      audienceLine(m) && h("p", { class: "hint" }, audienceLine(m)),
      h("button", {
        type: "button", class: "btn btn-primary film-start", "data-milestone": m.id,
        onclick: () => commit(app, m.kind === "tick"
          ? tickMilestone(student, found, m.id)
          : beginReflection(student, found, m.id), m.kind === "tick" ? "Ticked off." : "Now say what you did."),
      }, m.kind === "tick" ? "Done" : "I did it"),
    ];
  }
  return h("section", { class: "card stack film-card", "data-film": "progress" },
    h("span", { class: "mono" }, rung ? `${found.project.name} · ${rung.title}` : found.project.name),
    body,
    stripLink(trip, app));
}

// Today: a suggestion with Start, or the next milestone. Returns the card,
// whether it replaces the older "next stretch" card, and (while a reflection is
// open on Today) a small link to the strip to sit inside that card instead.
export function filmToday(student, app) {
  const found = filmProject(student);
  if (found) {
    const trip = journey(student, found);
    if (trip.current?.milestone.state === "doing") {
      return { node: null, strip: stripLink(trip, app), hideNudge: true };
    }
    const state = filmState(app.ui);
    const reply = state.reply && h("p", { class: "hint", role: "status" }, state.reply);
    state.reply = null;
    const card = progressCard(student, app, found);
    const quiet = filmQuiet(student, found) && h("div", { class: "stack" }, quietCard(student, app, found), card);
    return { node: quiet || (reply ? h("div", { class: "stack" }, reply, card) : card), strip: null, hideNudge: true };
  }
  if (!activeProject(student) && hasParentAnswers(student)) {
    // After "Try something else", say where the old project went.
    const state = filmState(app.ui);
    const reply = state.reply && h("p", { class: "hint", role: "status" }, state.reply);
    state.reply = null;
    const card = suggestionCard(student, app);
    return { node: reply ? h("div", { class: "stack" }, reply, card) : card, strip: null, hideNudge: true };
  }
  return { node: null, strip: null, hideNudge: false };
}

// ---- My film (the tab) ----

function rungRow(rung, open) {
  const locked = rung.state === "locked";
  const done = rung.state === "done";
  // A later step shows its number in an outline, not a padlock (UI audit).
  const mark = done ? icon("check") : locked ? h("span", { class: "film-row-num" }, String(rung.index + 1)) : icon("film");
  const inner = [
    h("span", { class: `film-row-icon film-row-${rung.state}`, "aria-hidden": "true" }, mark),
    h("span", { class: "film-row-text" },
      h("span", { class: "film-row-title" }, rung.title),
      rung.state === "current" ? dots(rung.milestones) : h("span", { class: "hint" }, rung.blurb)),
    h("span", { class: "hint film-row-weeks" },
      rung.state === "waiting" ? "Waiting" : done ? "Done" : weeksText(rung.weeks)),
  ];
  if (rung.state === "current") {
    return h("li", {}, h("button", { type: "button", class: "film-row film-row-current", "data-rung": rung.key, onclick: open }, inner));
  }
  // A later step opens to preview what is coming; nothing in it can be ticked.
  if (locked && rung.milestones.length > 0) {
    return h("li", {}, h("details", { class: "film-preview" },
      h("summary", { "aria-label": `Step ${rung.index + 1}: ${rung.title}. Preview what's coming` },
        h("div", { class: `film-row film-row-${rung.state}`, "data-rung": rung.key }, inner)),
      h("ul", { class: "film-preview-body" }, rung.milestones.map((m) => h("li", {}, m.text)))));
  }
  return h("li", {}, h("div", { class: `film-row film-row-${rung.state}`, "data-rung": rung.key }, inner));
}

function strip(student, app, found) {
  const trip = journey(student, found);
  const state = filmState(app.ui);
  return h("section", { class: "stack film-journey", "aria-label": found.pack.tabLabel ?? "My project" },
    h("span", { class: "mono" }, found.pack.tabLabel ?? "My project"),
    h("h2", { class: "section-title" }, found.project.name),
    h("ol", { class: "film-rows" }, trip.rungs.map((r) => rungRow(r, () => {
      state.screen = "step"; state.rung = r.key; app.redraw();
    }))),
    h("p", { class: "hint" }, "About 6 months. Go at your pace."),
    hasRules(found.pack) && flap(app.ui.open, "film-rules", "Filming rules", rulesList(found.pack)),
    studentCards(student, app, found.pack, trip));
}

function milestoneRow(m) {
  const mark = m.state === "done"
    ? h("span", { class: "film-mark film-mark-done" }, icon("check"))
    : h("span", { class: `film-mark film-mark-${m.state === "next" || m.state === "doing" ? "next" : "later"}` });
  return h("li", { class: `film-milestone film-milestone-${m.state}`, "data-milestone": m.id },
    mark,
    h("span", { class: "film-row-text" },
      h("span", { class: "film-row-title" }, m.text),
      audienceLine(m) && h("span", { class: "hint" }, audienceLine(m)),
      m.state === "done" ? null : h("span", { class: "hint" },
        m.weeks <= 1 ? "About a week or less" : `About ${m.weeks} weeks`)));
}

function stepScreen(student, app, found) {
  const trip = journey(student, found);
  const state = filmState(app.ui);
  const rung = trip.rungs.find((r) => r.key === state.rung) ?? trip.rungs.find((r) => r.state === "current");
  const back = () => { state.screen = "journey"; app.redraw(); };
  const m = trip.current?.rung === rung.key ? trip.current.milestone : null;
  const latestStuck = live(student.interests).filter((i) => i.question === "stuck" && i.who === "student")
    .sort((a, b) => Date.parse(b.date) - Date.parse(a.date))[0]?.tag ?? null;
  const note = h("p", { class: "hint", role: "status" }, trip.current?.smaller?.kind === "stuck" ? "Got it. Start with just this bit:" : "");
  const small = trip.current?.rung === rung.key && trip.current.smaller ? smallBit(student, app, trip.current.smaller) : null;
  const chips = stuckChipsFor(found.pack).map((chip) => h("button", {
    type: "button", class: "chip film-chip", "data-tag": chip.tag, "aria-pressed": String(chip.tag === latestStuck),
    onclick: () => app.saveTerm({ interests: saveStuck(student, chip.tag).interests }),
  }, chip.label));
  return h("section", { class: "stack film-step", "aria-label": rung.title },
    h("div", { class: "film-back" },
      h("button", { type: "button", class: "btn film-back-button", "aria-label": "Back to my film", onclick: back }, "‹"),
      h("span", { class: "hint" }, found.pack.tabLabel ?? "My project")),
    h("div", { class: "film-step-head" },
      h("span", { class: "film-row-icon", "aria-hidden": "true" }, icon("film")),
      h("div", { class: "stack film-step-title" },
        h("h2", { class: "section-title" }, rung.title),
        h("span", { class: "film-step-count" }, dots(rung.milestones),
          h("span", { class: "hint" }, `${rung.doneCount} of ${rung.milestones.length}`)))),
    h("ol", { class: "film-rows" }, rung.milestones.map(milestoneRow)),
    m && h("div", { class: "stack" },
      h("p", { class: "hint" }, "Stuck? Where?"),
      h("div", { class: "toggle-group" }, chips), note, small),
    m && m.state === "next" && h("button", {
      type: "button", class: "btn btn-primary film-start", "data-milestone": m.id,
      onclick: () => {
        if (m.kind === "tick") commit(app, tickMilestone(student, found, m.id), "Ticked off.");
        else {
          commit(app, beginReflection(student, found, m.id), "Now say what you did.");
          app.ui.tab.student = "today";
          app.redraw();
        }
      },
    }, "I did it"),
    m && m.state === "doing" && h("p", { class: "hint" }, "Say what you did on Today. Then this step is done."),
    rung.state === "waiting" && h("p", { class: "hint" }, "Waiting for your parent to confirm this step."));
}

// Before the first start: the tab is there, and says where to begin.
function notStarted(student, app) {
  const label = tabLabelFor(student);
  return h("section", { class: "card stack film-card", "data-film": "not-started" },
    h("span", { class: "mono" }, label),
    h("p", { class: "film-pitch" }, "Your first one starts on Today."),
    h("button", {
      type: "button", class: "btn btn-primary film-start",
      onclick: () => { app.ui.tab.student = "today"; app.redraw(); },
    }, "Go to Today"));
}

// The film tab: the strip, or one step of it. Null when no pack project is going
// and nothing has been suggested yet.
export function filmTab(student, app) {
  const found = filmProject(student);
  if (!found) {
    return !activeProject(student) && hasParentAnswers(student) ? notStarted(student, app) : null;
  }
  return filmState(app.ui).screen === "step" ? stepScreen(student, app, found) : strip(student, app, found);
}

// The tab's name: the pack's own once there is a project or a suggestion.
export function tabLabelFor(student) {
  const found = filmProject(student);
  if (found) return found.pack.tabLabel ?? "My project";
  if (!activeProject(student) && hasParentAnswers(student)) return suggestion(student)?.pack.tabLabel ?? "My project";
  return "My project";
}
