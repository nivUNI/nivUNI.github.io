// The profile, in both views: projects climbing the five rungs, the evidence
// for each part, the one nudge to show next, and the parent's confirmations.

import { banner, field, flap, h, icon, select } from "../dom.js";
import { canSeeUniversities } from "../branch.js";
import { CHOICE_LABELS, heldProjects, mismatches, mismatchSeenKey, packChoice } from "../menu.js";
import { filmProject, findPack, hasParentAnswers, shelfIdeas } from "../film.js";
import { tagsFor } from "../interests.js";
import { THEMES } from "../../data/guidance.js";
import {
  EVIDENCE_KINDS, PART_GOAL, PART_STATES, PROFILE_GUARDRAILS, PROFILE_INTRO, PROFILE_REVIEW_NOTE, RUNGS,
} from "../../data/profile.js";
import { live, unseenWellbeing } from "../entries.js";
import {
  activeProject, claimRung, confirm, createEvidence, createProject, createSkip, nextNudge, partOnItsWay,
  nudgePart, pendingClaim, profileParts, projectById, projectFromTerm, projects, rungFor, rungsReached, shelfProjects, stretchTask, termLink,
  withStatus,
  weeksKeptGoing,
} from "../profile.js";
import { currentTerm, dayText, themeFor } from "../terms.js";
import { themePicker } from "./term-view.js";
import { exampleCard } from "./example-view.js";
import { recentActivity, waitingCount } from "../activity.js";
import { noticedState, notMe } from "../noticed.js";
import { shown } from "../../data/pilot.js";
import { badge } from "./university-view.js";
import { THEME_EXAMPLES_SOURCED } from "../../data/examples.js";
import { childAsk, requestLines } from "./requests-view.js";
import { skillByKey } from "../../data/skills.js";
import { feelingSeenKey, notForMe } from "../feelings.js";

const THEME_HAS_EXAMPLE = (key) => Boolean(THEME_EXAMPLES_SOURCED[key]);

const dateText = (iso) =>
  new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });

const STATUS_LABELS = { going: "Going", paused: "Paused", stopped: "Stopped" };
const weeksText = (n) => `${n} ${n === 1 ? "week" : "weeks"}`;

// The five rungs as a row of steps: done, waiting to confirm, next, or later.
function ladder(student, project) {
  const reached = rungsReached(student, project.id);
  const waiting = pendingClaim(student, project.id);
  return h(
    "ol",
    { class: "ladder", "aria-label": `Rungs reached: ${reached} of ${RUNGS.length}` },
    RUNGS.map((rung, i) => {
      let state = "later";
      if (i < reached) state = "done";
      else if (waiting?.rung === rung.key) state = "waiting";
      else if (i === reached) state = "next";
      return h("li", { class: `rung rung-${state}`, "data-rung": rung.key, "data-state": state }, rung.label);
    }),
  );
}

// Parent: name the subject a project links to, for one made before subjects.
function subjectForm(project, onSubject) {
  const subject = h("input", {
    id: `subject-${project.id}`, class: "control", maxlength: "200", autocomplete: "off",
    placeholder: "For example Biology or Economics",
  });
  return h(
    "form",
    {
      class: "form stack",
      "aria-label": "Subject link",
      novalidate: "",
      onsubmit: (event) => {
        event.preventDefault();
        if (!subject.value.trim()) {
          subject.focus();
          return;
        }
        onSubject(project, subject.value.trim().slice(0, 200));
      },
    },
    field("Which subject does this link to?", subject, "UK universities mostly credit work linked to the subject."),
    h("div", { class: "actions" }, h("button", { type: "submit", class: "btn" }, "Save subject")),
  );
}

function statusButtons(project, onStatus) {
  return h("div", { class: "actions" },
    project.status !== "going" &&
      h("button", { type: "button", class: "btn", onclick: () => onStatus(project, "going") }, "Keep going"),
    project.status === "going" &&
      h("button", { type: "button", class: "btn", onclick: () => onStatus(project, "paused") }, "Pause"),
    project.status !== "stopped" &&
      h("button", { type: "button", class: "btn", onclick: () => onStatus(project, "stopped") }, "Stop"));
}

// Student: rename a project in their own words.
function renameForm(project, onRename) {
  const name = h("input", {
    id: `rename-${project.id}`, class: "control", maxlength: "200", autocomplete: "off", value: project.name,
  });
  return h("details", { class: "part-why project-rename" },
    h("summary", {}, "Rename"),
    h("form", {
      class: "form stack", "aria-label": "Rename project", novalidate: "",
      onsubmit: (event) => {
        event.preventDefault();
        if (!name.value.trim()) {
          name.focus();
          return;
        }
        onRename(project, name.value.trim().slice(0, 200));
      },
    },
    field("What are you doing? Use your own words.", name),
    h("div", { class: "actions" }, h("button", { type: "submit", class: "btn" }, "Save name"))));
}

// PRD F2: what a pack project helps the child get good at, from its C1 value
// card. "You" words for the child and no admissions talk.
const listText = (names) => (names.length < 3 ? names.join(" and ") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`);
function buildsLine(project, forParent) {
  const skills = (findPack(project.pack)?.value?.skills ?? []).map((key) => skillByKey(key)?.name).filter(Boolean);
  if (skills.length === 0) return null;
  return h("p", { "data-builds": "" }, forParent
    ? `Builds: ${listText(skills)}.`
    : `Helping you get good at: ${listText(skills)}.`);
}

// Student: the main button up front, and the quiet options (rename, pause,
// stop) behind "•••", so quitting is never the loudest thing on the card.
function studentProjectActions(project, { onStatus, onRename, onGo }) {
  return h("div", { class: "project-actions" },
    onGo && project.status === "going" &&
      h("button", { type: "button", class: "btn btn-primary", "data-go-step": "", onclick: onGo }, "Go to current step"),
    (onRename || onStatus) && h("details", { class: "overflow", "data-project-more": "" },
      h("summary", { "aria-label": "More options for this project" }, "•••"),
      h("div", { class: "overflow-body" },
        onRename && renameForm(project, onRename),
        onStatus && statusButtons(project, onStatus))));
}

function projectCard(student, project, { forParent, onStatus, onSubject, onRename, onGo }) {
  const theme = themeFor(project.theme);
  const waiting = pendingClaim(student, project.id);
  const weeks = weeksKeptGoing(student, project);
  return h(
    "article",
    { class: "card stack project-card", "data-project": project.id },
    h("div", { class: "part-head" },
      h("span", { class: "part-icon", "aria-hidden": "true" }, theme.icon),
      h("div", { class: "part-title" },
        h("h3", { class: "subhead" }, project.name),
        h("span", { class: "mono" }, `${theme.label} · since ${dateText(project.date)}`)),
      h("span", { class: "tag" }, STATUS_LABELS[project.status])),
    // A pack project's steps are on its film strip, so the student card does not repeat them.
    !(project.pack && !forParent) && ladder(student, project),
    project.subject && h("p", { class: "hint", "data-subject": "" }, `Links to: ${project.subject}`),
    buildsLine(project, forParent),
    h("p", { class: "hint" }, weeks > 0 ? `Kept going for ${weeksText(weeks)}.` : "Just started."),
    waiting && !(project.pack && !forParent) && h("p", { class: "hint" },
      forParent
        ? `Waiting for you to confirm: ${rungFor(waiting.rung).label}.`
        : `Waiting for your parent to confirm: ${rungFor(waiting.rung).label}.`),
    forParent
      ? h("details", { class: "part-why project-more" },
        h("summary", {}, "More about this project"),
        h("div", { class: "stack" },
          THEME_HAS_EXAMPLE(project.theme) && exampleCard(student, null, project.theme, { forParent: true }),
          onSubject && !project.subject && subjectForm(project, onSubject),
          onStatus && statusButtons(project, onStatus)))
      : studentProjectActions(project, { onStatus, onRename, onGo }),
  );
}

// Name and theme for a new project.
function projectForm(prefix, onSave, { suggestedTheme, suggestedName } = {}, { unis = true } = {}) {
  const name = h("input", {
    id: `${prefix}-project-name`, class: "control", maxlength: "200", autocomplete: "off",
    value: suggestedName ?? "",
  });
  const theme = select(`${prefix}-project-theme`, suggestedTheme ?? THEMES[0].key,
    THEMES.map((t) => [t.key, `${t.icon} ${t.label}`]));
  const subject = h("input", {
    id: `${prefix}-project-subject`, class: "control", maxlength: "200", autocomplete: "off",
    placeholder: "For example Biology or Economics",
  });
  const problem = h("div", { role: "alert" });
  return h(
    "form",
    {
      class: "form stack",
      "aria-label": "New project",
      novalidate: "",
      onsubmit: (event) => {
        event.preventDefault();
        problem.replaceChildren();
        if (!name.value.trim()) {
          problem.append(banner("error", "Give the project a short name."));
          name.focus();
          return;
        }
        onSave(createProject({ name: name.value, theme: theme.value, subject: subject.value }));
      },
    },
    h("div", { class: "form-grid" }, field("Project name (your own words)", name), field("Theme", theme)),
    field("Subject it links to (optional)", subject, unis ? "A school subject, so it can count for UK universities too." : "A school subject it links to, if any."),
    problem,
    h("div", { class: "actions" }, h("button", { type: "submit", class: "btn btn-primary" }, "Start project")),
  );
}

// A new project's form starts from the term plan: its theme and first experiment.
function fromTerm(student) {
  const term = currentTerm(student);
  return term ? { suggestedTheme: term.theme, suggestedName: term.experiments[0] } : {};
}

// The term plan at the top of the profile, so the two read as one story: the
// theme and experiment picked this term become the project the parts fill from.
export function termCard(student, app, { forParent }) {
  const term = currentTerm(student);
  if (!term) {
    // The student picks the theme here; the parent only sees that none is picked.
    return h("section", { class: "card stack term-link", "aria-label": "This term" },
      h("span", { class: "mono" }, "This term"),
      forParent
        ? h("p", {}, `No theme yet. ${student.nickname} picks one in My project, and it becomes the first project.`)
        : themePicker(student, app.saveTerm, "profile", app));
  }
  const theme = themeFor(term.theme);
  const link = termLink(student, term);
  const gained = Object.values(link.thisTerm).reduce((a, b) => a + b, 0);
  const hours = term.weeklyMinutes / 60;
  return h(
    "section",
    { class: "card stack term-link", "aria-label": "This term" },
    h("span", { class: "mono" }, "This term"),
    h("p", {}, h("span", { "aria-hidden": "true" }, `${theme.icon} `), h("strong", {}, theme.label),
      term.experiments[0] ? ` · ${term.experiments[0]}` : ""),
    forParent && h("p", { class: "hint" }, `${hours} ${hours === 1 ? "hour" : "hours"} a week, until ${dayText(term.endDate)}.`),
    link.project
      ? h("p", { class: "hint" },
        `This term's work goes into the project "${link.project.name}": ${rungsReached(student, link.project.id)} of ${RUNGS.length} rungs. `,
        gained ? `${gained} new ${gained === 1 ? "item" : "items"} in the six parts this term.` : "Nothing new in the six parts yet this term.")
      : h("p", { class: "hint" }, forParent
        ? `Not a project yet. ${student.nickname} can start it as one in My project.`
        : "Not a project yet. Start it as one to climb the rungs."),
    !forParent && h("div", { class: "actions" },
      !link.project && !activeProject(student) && h("button", {
        type: "button", class: "btn btn-primary",
        onclick: () => app.saveEntry("projects", projectFromTerm(term), "Project started from this term."),
      }, "Start it as a project"),
      flap(app.ui.open, "profile-theme", "Change my theme", themePicker(student, app.saveTerm, "profile-change", app))),
    forParent && link.project && ladder(student, link.project),
  );
}

// A short "What did you do?" box that saves one piece of evidence.
function evidenceBox(label, onSave) {
  const text = h("textarea", { id: "nudge-did", class: "control textarea", rows: "3", maxlength: "2000" });
  const problem = h("div", { role: "alert" });
  return h(
    "form",
    {
      class: "stack",
      "aria-label": "What I did",
      onsubmit: (event) => {
        event.preventDefault();
        problem.replaceChildren();
        if (!text.value.trim()) {
          problem.append(banner("error", "Say what you did in a line or two."));
          text.focus();
          return;
        }
        onSave(text.value.trim());
      },
    },
    field(label, text),
    problem,
    h("div", { class: "actions" }, h("button", { type: "submit", class: "btn btn-primary" }, "Send to confirm")),
  );
}

// The one nudge, with what the student can do about it.
function nudgeCard(student, nudge, app) {
  const project = nudge?.projectId ? projectById(student, nudge.projectId) : null;
  if (!nudge) {
    return h("section", { class: "card stack nudge-card" },
      h("span", { class: "mono" }, "Your next stretch"),
      h("p", {}, "Nothing new right now. Keep going with what you're doing."));
  }
  const area = h("div", { class: "stack" });
  const skip = h("button", {
    type: "button", class: "btn",
    onclick: () => app.saveEntry("skippedNudges", createSkip(nudge.key), "OK. You'll see a different one."),
  }, "Not this one");
  const setStatus = (status, message) =>
    app.saveEntry("projects", { ...project, status }, message);

  let actions;
  if (nudge.kind === "start") {
    actions = [projectForm("child", (p) => app.saveEntry("projects", p, "Project started."), fromTerm(student), { unis: canSeeUniversities(student) })];
  } else if (nudge.kind === "quiet") {
    actions = [h("div", { class: "actions" },
      h("button", {
        type: "button", class: "btn btn-primary",
        onclick: () => app.saveEntry("skippedNudges", createSkip(nudge.key), "Good. Keep going."),
      }, "Keep going"),
      h("button", { type: "button", class: "btn", onclick: () => setStatus("paused", "Project paused.") }, "Pause it"),
      h("button", { type: "button", class: "btn", onclick: () => setStatus("stopped", "Project stopped. That's fine.") }, "Stop it"))];
  } else if (nudge.kind === "voice") {
    actions = [h("div", { class: "actions" },
      h("button", {
        type: "button", class: "btn btn-primary",
        onclick: () => {
          app.ui.tab.student = "today";
          app.redraw();
        },
      }, "Record it"),
      skip)];
  } else {
    const kind = nudge.kind === "rung" ? null : EVIDENCE_KINDS.find((k) => k.key === nudge.kind);
    const save = (text) =>
      nudge.kind === "rung"
        ? app.saveEntry("profileEvents", claimRung(project, nudge.rung, text), "Sent to your parent to confirm.")
        : app.saveEntry("profileEvents",
          createEvidence({ projectId: project.id, kind: nudge.kind, text, by: "student", confirmed: false }),
          "Sent to your parent to confirm.");
    actions = [h("div", { class: "actions" },
      h("button", {
        type: "button", class: "btn btn-primary",
        onclick: () => {
          area.replaceChildren(evidenceBox(kind?.prompt ?? "What did you do?", save));
          area.querySelector("textarea").focus();
        },
      }, "I did this"),
      skip)];
  }

  return h(
    "section",
    { class: "card stack nudge-card", "data-nudge": nudge.kind },
    h("span", { class: "mono" },
      project ? `Your next stretch · ${project.name}${nudge.rung ? ` · ${rungFor(nudge.rung).label}` : ""}` : "Your next stretch"),
    h("h2", { class: "step-task" }, nudge.child),
    nudge.example && h("p", { class: "hint" }, nudge.kind === "rung" ? `For example: ${nudge.example}` : nudge.example),
    actions,
    area,
  );
}

// Student, Today: the one next step (the nudge). With no theme yet, picking
// one is the first step, so the "start a project" nudge would only repeat it.
export function studentNextStep(student, app) {
  const nudge = nextNudge(student);
  if (nudge?.kind === "start" && !currentTerm(student)) {
    return h("section", { class: "card stack nudge-card", "data-nudge": "theme" },
      h("span", { class: "mono" }, "Your next step"),
      h("h2", { class: "step-task" }, "Pick a theme for this term."),
      h("div", { class: "actions" },
        h("button", { type: "button", class: "btn btn-primary", onclick: () => app.openStudent("project") }, "Pick a theme")));
  }
  return nudgeCard(student, nudge, app);
}

// Student, My project: the theme (with its example), the projects and nothing else.
// "Next up, no rush": paused and stopped projects, and ideas from other
// reviewed packs. Not tasks: no deadline and no count (docs/SPEC_LIBRARY_PACK.md).
function shelf(student, app, onStatus) {
  const waiting = shelfProjects(student);
  const ideas = shelfIdeas(student);
  if (!waiting.length && !ideas.length) return null;
  const going = activeProject(student);
  return h("section", { class: "stack shelf", "aria-label": "Next up" },
    h("h3", { class: "section-title" }, "Next up, no rush"),
    going && waiting.length > 0 && h("p", { class: "hint" }, `One at a time. Picking one up again pauses "${going.name}".`),
    waiting.length > 0 && h("ul", { class: "shelf-list" }, waiting.map((p) => h("li", { class: "shelf-item", "data-shelf-project": p.id },
      h("span", { class: "part-icon", "aria-hidden": "true" }, themeFor(p.theme).icon),
      h("span", { class: "shelf-text" }, h("strong", {}, p.name), h("span", { class: "hint" }, STATUS_LABELS[p.status])),
      h("button", { type: "button", class: "btn", onclick: () => onStatus(p, "going") }, "Pick up again")))),
    ideas.length > 0 && h("ul", { class: "shelf-list" }, ideas.map(({ pack, starter }) => h("li", { class: "shelf-item", "data-shelf-idea": starter.id },
      h("span", { class: "shelf-icon", "aria-hidden": "true" }, icon(starter.icon ?? pack.icon ?? "film")),
      h("span", { class: "shelf-text" }, h("strong", {}, starter.short ?? starter.title), h("span", { class: "hint" }, pack.name))))));
}

export function studentProject(student, app, { film, starter, step, answers }) {
  const going = activeProject(student);
  // One active project at a time: picking one up again pauses the other.
  const onStatus = (project, status) => app.saveTerm({ projects: withStatus(student, project.id, status) });
  const onRename = (project, name) => app.saveEntry("projects", { ...project, name }, "Renamed.");
  return h(
    "div",
    { class: "stack" },
    film ?? h("h2", { class: "section-title" }, "My project"),
    starter,
    !starter && termCard(student, app, { forParent: false }),
    // PRD B2: honest with the child that the parent picks the menu. No list of
    // what is hidden. PRD B3's ask sits under the themes as a light pill, so it
    // never competes with the project (UI audit, 5 Dec 2026).
    h("p", { class: "hint", "data-menu-line": "" }, "Your parent chooses which ideas show here."),
    childAsk(student, app),
    step,
    going && h("h3", { class: "section-title" }, "My project now"),
    going && projectCard(student, going, { forParent: false, onStatus, onRename, onGo: () => app.openStudent("today") }),
    shelf(student, app, onStatus),
    // The six parts are the result of the work above, so they sit under it.
    h("h3", { class: "section-title" }, "My six parts"),
    h("p", { class: "hint" }, "Dots fill when a grown-up confirms your work, when you record yourself explaining it, and when you keep a project going for months. Tap a part to see how."),
    h("div", { class: "parts-student" }, sixParts(student, app, { forParent: false })),
    answers,
  );
}

// Student: the project line on a task card.
export function taskProjectLine(student, task) {
  const project = task.projectId ? projectById(student, task.projectId) : null;
  if (!project) return null;
  return h("p", { class: "mono" }, `Part of ${project.name}${task.rung ? ` · ${rungFor(task.rung).label}` : ""}`);
}

// Parent: evidence waiting for a tap to confirm.
function toConfirm(student, app) {
  const waiting = live(student.profileEvents).filter((e) => !e.confirmed);
  if (waiting.length === 0) return null;
  return h(
    "div",
    { class: "stack", role: "region", "aria-label": "To confirm" },
    h("h3", { class: "row-title" }, `To confirm (${waiting.length})`),
    h("p", { class: "hint" }, "Confirm only what you have seen done. \"Not yet\" removes it, and your child can send it again."),
    h("ul", { class: "task-list" }, waiting.map((e) => {
      const project = e.projectId ? projectById(student, e.projectId) : null;
      const what = e.kind === "rung" ? `Reached ${rungFor(e.rung).label}` : EVIDENCE_KINDS.find((k) => k.key === e.kind)?.label;
      return h(
        "li",
        { class: "task-row", "data-event": e.id },
        h("div", { class: "row-meta" },
          h("span", { class: "tag" }, what),
          h("span", { class: "mono" }, `${project ? `${project.name} · ` : ""}${dateText(e.date)}`)),
        h("p", { class: "row-detail" }, e.text || "No words given."),
        h("div", { class: "actions" },
          h("button", { type: "button", class: "btn btn-primary", onclick: () => app.saveEntry("profileEvents", confirm(e), "Confirmed.") }, "Confirm"),
          h("button", { type: "button", class: "btn", onclick: () => app.removeEntry("profileEvents", e.id, "Removed.") }, "Not yet")),
      );
    })),
  );
}

// Parent: add evidence by hand (beyond the syllabus, outside proof, an adult who saw it, a duty).
function evidenceForm(student, app) {
  const kind = select("ev-kind", EVIDENCE_KINDS[0].key, EVIDENCE_KINDS.map((k) => [k.key, k.label]));
  const project = select("ev-project", activeProject(student)?.id ?? "",
    [["", "No project"], ...projects(student).map((p) => [p.id, p.name])]);
  const text = h("textarea", { id: "ev-text", class: "control textarea", rows: "3", maxlength: "2000" });
  const who = h("input", { id: "ev-who", class: "control", maxlength: "200", autocomplete: "off" });
  const day = h("input", { id: "ev-date", class: "control", type: "date", value: new Date().toISOString().slice(0, 10) });
  const problem = h("div", { role: "alert" });
  return h(
    "form",
    {
      class: "form stack",
      "aria-label": "Add evidence",
      novalidate: "",
      onsubmit: (event) => {
        event.preventDefault();
        problem.replaceChildren();
        if (!text.value.trim()) {
          problem.append(banner("error", "Say what was done."));
          text.focus();
          return;
        }
        if (!day.value || day.value > new Date().toISOString().slice(0, 10)) {
          problem.append(banner("error", "Enter the date it happened, today or earlier."));
          day.focus();
          return;
        }
        app.saveEntry("profileEvents", createEvidence({
          kind: kind.value,
          projectId: project.value || null,
          text: text.value.trim(),
          who: who.value.trim(),
          date: `${day.value}T00:00:00.000Z`,
          by: "parent",
        }), "Evidence added.");
      },
    },
    h("div", { class: "form-grid" }, field("Kind", kind), field("Project", project)),
    field("What was done", text),
    h("div", { class: "form-grid" },
      field("Who (a role, not a name)", who, "For example \"science teacher\", \"swim coach\" or \"competition judges\". Never a family member."),
      field("Date", day)),
    problem,
    h("div", { class: "actions" }, h("button", { type: "submit", class: "btn btn-primary" }, "Add evidence")),
  );
}

function partCard(part, thisTerm, student, app, { forParent }) {
  const count = part.evidence.length;
  const fresh = thisTerm?.[part.key] ?? null;
  const state = PART_STATES[Math.min(count, PART_GOAL)];
  const ring = h("span", {
    class: "part-ring", role: "img", "aria-label": `${count} ${count === 1 ? "piece" : "pieces"} of evidence`,
  }, h("span", {}, String(count)));
  // Set through the style object: the page's security policy blocks style="" text.
  ring.style.setProperty("--fill", String(Math.min(count, PART_GOAL) / PART_GOAL));
  return h(
    "article",
    { class: `part-card part-${part.key}${count ? "" : " is-empty"}`, "data-part": part.key },
    h("div", { class: "part-head" },
      h("span", { class: "part-icon", "aria-hidden": "true" }, icon(part.icon)),
      h("div", { class: "part-title" },
        h("h3", { class: "subhead" }, part.label),
        h("span", { class: "part-state", "data-count": String(count) }, state)),
      ring),
    h("p", { class: "part-fills" }, forParent ? part.fills : (part.fillsChild ?? part.fills)),
    partEvidence(part, { limit: 5, dated: true }) ?? onItsWay(student, part),
    fresh !== null && h("span", { class: `part-term${fresh ? " has-new" : ""}`, "data-this-term": String(fresh) },
      fresh ? `+${fresh} this term` : "Nothing new this term"),
    h("details", { class: "part-why" }, h("summary", {}, "Why this matters"), h("p", { class: "hint why" }, part.why),
      h("div", { class: "part-sources" }, ...partSources(part, { mine: student.universities }))),
  );
}

// An empty part: how the project going now is on its way to it. Words, never a dot.
function onItsWay(student, part) {
  const text = partOnItsWay(student, part.key);
  return text && h("p", { class: "part-on-its-way", "data-on-its-way": part.key }, text);
}

// The evidence list for one part. One function for both views; only the length
// and whether each line starts with its date differ.
function partEvidence(part, { limit, dated = false }) {
  if (!part.evidence.length) return null;
  return h("ul", { class: "plain-list evidence-list" },
    part.evidence.slice(0, limit).map((e) => h("li", {}, dated && h("span", { class: "mono" }, `${dateText(e.date)} · `), e.text)));
}

// The real examples and word-for-word university quotes for one part. Shared by
// the student's detail panel and the parent's card, so both show the same lines.
function partSources(part, { whyFallback = false, mine = [] } = {}) {
  // The family's own universities first, marked, so the quotes speak to their list.
  const onList = (q) => mine.includes(q.uni);
  const quotes = [...(part.said ?? [])].sort((a, b) => Number(onList(b)) - Number(onList(a)));
  const examples = part.examples?.length > 0 && h("div", { class: "part-examples" },
        h("h4", { class: "subhead" }, "Real examples of what counts"),
        h("ul", { class: "plain-list" }, part.examples.map((e) => h("li", {},
          e.summary ? `${e.text} ` : `“${e.text}” `,
          h("a", { href: e.url, target: "_blank", rel: "noopener", "aria-label": `${e.who}: open the page (new tab)` }, `${e.who} ↗`)))));
  const said = quotes.length
    ? h("div", { class: "part-said" },
          h("h4", { class: "subhead" }, "What universities say"),
          quotes.map((q) => h("figure", { class: "said", "data-on-list": String(onList(q)) },
            h("blockquote", {}, `“${q.quote}”`),
            h("figcaption", {}, badge({ id: q.uni, letters: q.uni.slice(0, 3).toUpperCase() }), h("span", {}, `${q.who} · `), h("a", { href: q.url, target: "_blank", rel: "noopener", "aria-label": `${q.who}: open the page (new tab)` }, `${new URL(q.url).hostname.replace(/^www3?\./, "")} ↗`),
              onList(q) && h("span", { class: "tag tag-current" }, "On your list")))))
    : whyFallback && h("details", { class: "part-why" }, h("summary", {}, "Why universities care"), h("p", { class: "hint why" }, part.why));
  return [examples, said];
}

// The six parts as cards, for either view.
function sixParts(student, app, { forParent }) {
  const thisTerm = termLink(student, currentTerm(student))?.thisTerm;
  const parts = profileParts(student);
  if (forParent) return parts.map((part) => partCard(part, thisTerm, student, app, { forParent }));
  return partTiles(parts, thisTerm, app, student);
}

// Student: one part as a small tile (big icon, short name, a level shown as
// dots), so the six fit on one screen. Tapping opens what counts, what is in
// it, quick ideas and why universities care. Short text, few words, nothing
// childish: Nielsen Norman Group found young teens scan rather than read,
// prefer visual summaries, and dislike being talked down to.
// The six tiles stay together in one even grid (3 x 2 on a phone, one row of six
// on an iPad). Tapping a tile opens ONE detail panel under the grid, so the
// tiles never move and no empty space opens up beside them.
function partTiles(parts, thisTerm, app, student) {
  const keyOf = (part) => `child-part-${part.key}`;
  const tiles = [];
  const panels = [];
  const select = (chosen) => {
    parts.forEach((part, i) => {
      const on = part === chosen;
      tiles[i].setAttribute("aria-expanded", String(on));
      tiles[i].classList.toggle("is-selected", on);
      panels[i].hidden = !on;
      if (on) app.ui.open.add(keyOf(part));
      else app.ui.open.delete(keyOf(part));
    });
  };
  parts.forEach((part) => {
    const count = part.evidence.length;
    const level = Math.min(count, PART_GOAL);
    const fresh = thisTerm?.[part.key] ?? 0;
    const dots = h("span", { class: "level-dots", role: "img", "aria-label": `Level ${level} of ${PART_GOAL}` },
      Array.from({ length: PART_GOAL }, (_, i) => h("span", { class: i < level ? "on" : "" })));
    const panelId = `part-detail-${part.key}`;
    const tile = h("button", {
      type: "button",
      class: `part-tile part-${part.key}${count ? "" : " is-empty"}`,
      "data-part": part.key,
      "aria-expanded": "false",
      "aria-controls": panelId,
    },
    h("span", { class: "part-icon", "aria-hidden": "true" }, icon(part.icon)),
    h("span", { class: "tile-name" }, part.short ?? part.label),
    dots,
    fresh > 0 && h("span", { class: "tile-new" }, `+${fresh}`));
    const panel = h("div", { class: `part-detail part-${part.key}`, id: panelId, "data-part": part.key, hidden: true },
      h("p", { class: "part-fills" }, part.fillsChild ?? part.fills),
      partEvidence(part, { limit: 3 }) ?? [
        onItsWay(student, part),
        h("p", { class: "part-first-step" }, part.firstStep ?? "Nothing here yet."),
      ],
      // PRD J1: no university names or quotes before the year the parent set.
      ...(canSeeUniversities(student) ? partSources(part, { whyFallback: true, mine: student.universities }) : []));
    tile.addEventListener("click", () => select(tile.getAttribute("aria-expanded") === "true" ? null : part));
    tiles.push(tile);
    panels.push(panel);
  });
  const open = parts.find((part) => app.ui.open.has(keyOf(part)));
  if (open) select(open);
  const lit = nudgePart(nextNudge(student));
  const litPart = parts.find((part) => part.key === lit);
  const grid = h("div", { class: "tile-grid" }, tiles);
  const map = partMap(grid, parts, tiles, litPart, app);
  return [
    litPart && h("p", { class: "parts-lit", "data-lit": litPart.key }, "This week's step builds ", h("strong", {}, litPart.label), "."),
    map.toggle,
    grid,
    ...panels,
  ];
}

// iPad and wider: the same six tiles laid out as a map around the child, with
// the part this week's step builds lit and a dot for each piece of evidence.
// No second set of buttons: CSS moves the tiles, so taps, panels and screen
// readers work the same. Phones keep the grid; "List" brings it back anywhere.
// Positions are worked out on a 760 x 600 board and set as percentages.
const MAP = { w: 760, h: 600, cx: 380, cy: 290, rx: 250, ry: 210, dot: 3.5 };
function partMap(grid, parts, tiles, litPart, app) {
  const listKey = "child-parts-list";
  const pct = (n, of) => `${((n / of) * 100).toFixed(2)}%`;
  grid.classList.add("part-map");
  grid.prepend(h("span", { class: "map-centre", "aria-hidden": "true" }, "You"));
  parts.forEach((part, i) => {
    const angle = (-90 + i * (360 / parts.length)) * (Math.PI / 180);
    const x = MAP.cx + MAP.rx * Math.cos(angle);
    const y = MAP.cy + MAP.ry * Math.sin(angle);
    const tile = tiles[i];
    tile.style.setProperty("--x", pct(x, MAP.w));
    tile.style.setProperty("--y", pct(y, MAP.h));
    tile.classList.toggle("is-lit", part === litPart);
    // The line from the centre to the part, under both.
    const line = h("span", { class: `map-line${part === litPart ? " is-lit" : ""}`, "aria-hidden": "true" });
    line.style.setProperty("--len", pct(Math.hypot(x - MAP.cx, y - MAP.cy), MAP.w));
    line.style.setProperty("--angle", `${Math.atan2(y - MAP.cy, x - MAP.cx)}rad`);
    grid.prepend(line);
    // Evidence dots sit outside the circle, away from the centre; parts below
    // the middle put them to the side so they never cover the name.
    const below = Math.sin(angle) > 0.3;
    const base = below ? (Math.cos(angle) >= 0 ? -15 : 195) : (angle * 180) / Math.PI;
    const dots = [...tile.querySelectorAll(".level-dots > span")];
    const on = dots.filter((d) => d.classList.contains("on")).length;
    dots.forEach((d, j) => {
      const a = ((base + (j - (Math.max(on, 1) - 1) / 2) * 26) * Math.PI) / 180;
      d.style.setProperty("--dx", `${(MAP.dot * Math.cos(a)).toFixed(3)}rem`);
      d.style.setProperty("--dy", `${(MAP.dot * Math.sin(a)).toFixed(3)}rem`);
    });
  });
  grid.style.setProperty("--centre-y", pct(MAP.cy, MAP.h));
  const view = () => (app.ui.open.has(listKey) ? "list" : "map");
  const buttons = ["map", "list"].map((v) => h("button", {
    type: "button", class: "toggle", "data-view": v, "aria-pressed": String(view() === v),
    onclick: () => {
      if (v === "list") app.ui.open.add(listKey);
      else app.ui.open.delete(listKey);
      grid.dataset.view = v;
      buttons.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.view === v)));
    },
  }, v === "map" ? "Map" : "List"));
  grid.dataset.view = view();
  return { toggle: h("div", { class: "parts-view-switch segmented", role: "group", "aria-label": "Show the six parts as" }, buttons) };
}

// No project yet: an invitation, with the themes as a hint of what it could be.
function projectsEmpty(student) {
  return h(
    "section",
    { class: "projects-empty", "aria-label": "No project yet" },
    h("div", { class: "theme-strip", "aria-hidden": "true" }, THEMES.map((t) => h("span", {}, t.icon))),
    h("h4", { class: "subhead" }, "No project yet"),
    h("p", {}, `${student.nickname} starts one in My profile, usually from this term's theme. You'll see it here to follow and confirm.`),
  );
}

// Parent, Child (first part): this term's theme, what to confirm, the projects.
// The parent view adds the tasks, submitted work and the six parts below it.
export function parentProjects(student, app) {
  const nudge = nextNudge(student);
  const list = projects(student);
  const onStatus = (project, status) => app.saveTerm({ projects: withStatus(student, project.id, status) });
  const onSubject = (project, subject) => app.saveEntry("projects", { ...project, subject }, "Subject saved.");
  return h(
    "div",
    { class: "stack profile-record" },
    termCard(student, app, { forParent: true }),
    waitingCount(student) > 0 && h("div", { class: "actions", "data-confirm-link": "" },
      h("p", { class: "hint" }, `${waitingCount(student)} waiting for you to confirm, on Home.`),
      h("button", { type: "button", class: "btn btn-primary", onclick: () => app.openParent("home", "term") }, "Confirm on Home")),
    nudge && h("p", { class: "hint", "aria-label": "The next gap" },
      `Next gap: ${nudge.parent} (${student.nickname} sees: "${nudge.child}")`),
    h("h3", { class: "section-title" }, "Projects"),
    list.length === 0
      ? projectsEmpty(student)
      : h("div", { class: "row-grid" }, list.map((p) => projectCard(student, p, { forParent: true, onStatus, onSubject }))),
    flap(app.ui.open, "parent-evidence", "Add evidence", evidenceForm(student, app)),
  );
}

// Parent, Child (last part): the six parts, read-only.
export function parentParts(student, app) {
  return h(
    "div",
    { class: "stack profile-record" },
    h("p", {}, PROFILE_INTRO),
    banner("info", h("p", {}, PROFILE_GUARDRAILS), h("p", { class: "hint" }, PROFILE_REVIEW_NOTE)),
    h("p", { class: "hint" }, `Each part fills as work is done and confirmed. ${PART_GOAL} pieces make a part well evidenced.`),
    h("div", { class: "part-grid" }, sixParts(student, app, { forParent: true })),
  );
}

// Parent, Home: what needs you now. Built from records the app already keeps,
// so nothing is entered twice. Returns the card and whether anything waits, so
// Home can show the weekly step in its place when nothing does (UI audit).
export function needsYouCard(student, app) {
  const waiting = waitingCount(student);
  const open = live(student.tasks).filter((t) => t.status === "assigned").length;
  const noAnswers = !hasParentAnswers(student);
  const checkin = unseenWellbeing(student, app.seenAt, app.wellbeingSeenAt);
  // The pilot also tests "what universities look for": the child sees it only once some are picked.
  // Only once the child can see them (PRD J1); before that, universities are the parent's own tool in Plan.
  const noUniversities = !noAnswers && canSeeUniversities(student) && student.universities.length + student.customUniversities.length === 0;
  const items = [open === 0 && "No task is set"].filter(Boolean);
  // The strengths step (4 Dec 2026): something picked but not shared, or a "That's not me".
  const noticed = shown("strength") ? noticedState(student) : { unshared: false };
  const toShare = noticed.strength && noticed.unshared;
  const notMine = shown("strength") ? notMe(student) : [];
  const openNoticed = () => { app.ui.open.add("child-noticed"); app.openParent("record"); };
  // Lines added by the PRD build (5 Dec 2026), each a node or null.
  const more = needsYouMore(student, app).filter(Boolean);
  const pending = waiting > 0 || items.length > 0 || noAnswers || Boolean(checkin) || noUniversities ||
    Boolean(toShare) || notMine.length > 0 || more.length > 0;
  const node = h("section", { class: "card stack", "aria-label": "Needs you" },
    h("h2", { class: "subhead" }, "Needs you"),
    // Steps and evidence to confirm are confirmed right here (pilot week 2).
    toConfirm(student, app),
    noAnswers && h("div", { class: "stack", "data-needs": "questions" },
      h("p", {}, `Answer a few quick questions so ${student.nickname} gets a first thing to make.`),
      h("div", { class: "actions" },
        h("button", { type: "button", class: "btn btn-primary", onclick: app.askQuestions }, "Answer them"))),
    // The trial's wellbeing guard: the parent reads the words in Check-in.
    checkin && h("div", { class: "stack", "data-needs": "checkin" },
      h("p", {}, `${student.nickname} answered the check-in question (${dateText(checkin.date)}). Read it and talk about it together.`),
      h("div", { class: "actions" },
        h("button", { type: "button", class: "btn btn-primary", onclick: app.readCheckin }, "Read it"))),
    toShare && h("div", { class: "stack", "data-needs": "share-noticed" },
      h("p", {}, `Share what you noticed with ${student.nickname}. It's under "What we noticed" in Child.`),
      h("div", { class: "actions" }, h("button", { type: "button", class: "btn", onclick: openNoticed }, "Open What we noticed"))),
    notMine.length > 0 && h("div", { class: "stack", "data-needs": "not-me" },
      h("p", {}, `${student.nickname} said "That's not me" to: ${notMine.join(", ")}. Talk about it together, then change it or ask again under "What we noticed" in Child.`),
      h("div", { class: "actions" }, h("button", { type: "button", class: "btn", onclick: openNoticed }, "Open What we noticed"))),
    noUniversities && h("div", { class: "stack", "data-needs": "universities" },
      h("p", {}, `Pick a few universities for ${student.nickname} to explore. ${student.nickname} then sees what each one looks for. Nothing is decided.`),
      h("div", { class: "actions" },
        h("button", { type: "button", class: "btn", onclick: () => app.openParent("planning", "universities") }, "Pick universities"))),
    more,
    items.length > 0 && h("ul", { class: "plain-list" }, items.map((t) => h("li", {}, t))),
    !pending && h("p", { class: "hint" }, "Nothing is waiting for you."),
    items.length > 0 && h("div", { class: "actions" },
      h("button", { type: "button", class: "btn", onclick: () => app.openParent("record") }, "Set a task in Child")));
  return { node, pending };
}

// Parent, Home: what the student added, newest first, one or two lines each.
// A dot and a "New" tag mark what the parent hasn't seen; confirmed evidence
// says so. Below the fold, so it never competes with Needs you.
export function activityFeed(student, app) {
  const feed = recentActivity(student, { seenAt: app.seenAt, hidden: app.privateWork ?? [], feelings: app.workFeelings ?? {} });
  const anyNew = feed.some((i) => i.isNew);
  return h("section", { class: "quiet-section", "aria-label": `What ${student.nickname} did` },
    h("h2", { class: "subhead" }, `What ${student.nickname} did`),
    feed.length === 0
      ? h("p", { class: "hint" }, `Nothing yet. Work ${student.nickname} submits, themes they pick and evidence they send show here.`)
      : h("ul", { class: "activity-feed activity-list" }, feed.map((i) => h("li", { class: `activity-item${i.isNew ? " is-new" : ""}`, "data-kind": i.kind },
        h("span", { class: "new-dot", "aria-hidden": "true" }),
        h("p", {}, i.text),
        h("span", { class: "activity-meta" },
          h("span", { class: "mono" }, dateText(i.date)),
          i.isNew && h("span", { class: "tag tag-current" }, "New"),
          i.state === "waiting" && h("span", { class: "tag" }, "Waiting for you"),
          i.kind === "evidence" && i.state === "done" && h("span", { class: "tag tag-good" }, "Parent checked"))))),
    h("div", { class: "actions" },
      anyNew && h("button", { type: "button", class: "btn", onclick: app.markSeen }, "Mark all as seen"),
      feed.length > 0 && h("button", { type: "button", class: "btn btn-quiet-ink", onclick: () => app.openParent("record") }, "Open in Child")));
}

// More "Needs you" lines: a project paused because its pack left the menu (PRD
// B1), and the sharing question once a pack project is going (PRD A1 moved it
// out of the first questions).
function needsYouMore(student, app) {
  const openMenu = () => { app.ui.open.add("parent-menu"); app.openParent("record"); };
  const share = filmProject(student) && tagsFor(student, "share").length === 0 &&
    h("div", { class: "stack", "data-needs": "share" },
      h("p", {}, `${student.nickname}'s project will soon ask them to show their work to someone. Who are they happy to show it to? Only you see the answer.`),
      h("div", { class: "actions" }, h("button", { type: "button", class: "btn", onclick: openMenu }, "Answer in Child")));
  // PRD A4: two skipped or stopped ideas from one pack. "Got it" quietens it
  // until two more.
  const mismatch = mismatches(student).map(({ pack }) => h("div", { class: "stack", "data-needs": "mismatch", "data-pack": pack.id },
    h("p", {}, `${student.nickname} has skipped or stopped two ${pack.name} ideas. Update your answers, or talk to ${student.nickname}?`),
    h("div", { class: "actions" },
      h("button", { type: "button", class: "btn", onclick: () => { app.ui.open.add("term-parent"); app.openParent("record"); } }, "Open my answers"),
      h("button", { type: "button", class: "btn", onclick: () => app.saveEntry("skippedNudges", createSkip(mismatchSeenKey(pack.id)), "OK.") }, "Got it"))));
  // "Not for me" twice on one pack or theme, in shared work (js/feelings.js).
  const notForMeLines = notForMe(student, app.workFeelings ?? {}, app.privateWork ?? []).map((g) =>
    h("div", { class: "stack", "data-needs": "not-for-me", "data-group": g.key },
      h("p", {}, `${student.nickname} said "Not for me" twice about ${g.label}. Talk about it, or change what can show up?`),
      h("div", { class: "actions" },
        h("button", { type: "button", class: "btn", onclick: openMenu }, "Open What can show up"),
        h("button", { type: "button", class: "btn", onclick: () => app.saveEntry("skippedNudges", createSkip(feelingSeenKey(g.key)), "OK.") }, "Got it"))));
  return [share, ...requestLines(student, app), ...mismatch, ...notForMeLines, ...heldProjects(student).map((p) => {
    const pack = findPack(p.pack);
    return h("div", { class: "stack", "data-needs": "held-project" },
      h("p", {}, `You set ${pack?.name ?? "a pack"} to ${CHOICE_LABELS[packChoice(student, p.pack)]}, so ${student.nickname}'s project "${p.name}" is paused. Talk to ${student.nickname} about it. It isn't deleted.`),
      h("div", { class: "actions" },
        h("button", { type: "button", class: "btn", onclick: openMenu }, "Open What can show up")));
  })];
}

// Parent, Tasks tab: one button per project going, to start a task from its next rung.
export function stretchPicker(student, onPick) {
  const going = projects(student).filter((p) => p.status === "going" && rungsReached(student, p.id) < RUNGS.length);
  if (going.length === 0) return null;
  return h(
    "div",
    { class: "stack" },
    h("p", { class: "field-label" }, "Start from a stretch"),
    h("div", { class: "actions" },
      going.map((p) => h("button", {
        type: "button", class: "btn", "data-stretch": p.id, onclick: () => onPick(stretchTask(student, p)),
      }, `${p.name}: ${RUNGS[rungsReached(student, p.id)].label}`))),
  );
}
