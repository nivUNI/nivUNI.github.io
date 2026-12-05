import { flap, h, tabs } from "../dom.js";
import { roadmapSection } from "./roadmap-view.js";
import { profileForm } from "./profile-view.js";
import { backupPanel } from "./backup-view.js";
import { privacyPanel } from "./privacy-view.js";
import { universityPicker } from "./university-view.js";
import { firstQuestions, parentTerm } from "./term-view.js";
import { parentGuide } from "./guide-view.js";
import { tasksPanel } from "./tasks-view.js";
import { reflectionCard } from "./student-view.js";
import { guardrailsPanel } from "./guardrails-view.js";
import { comingUpPanel } from "./coming-up-view.js";
import { packWaitingNote, parentCards, parentFilmRules } from "./cards-view.js";
import { menuSection } from "./menu-view.js";
import { resultsPanel } from "./results-view.js";
import { moneyPanel } from "./money-view.js";
import { agreePanel } from "./agree-view.js";
import { live } from "../entries.js";
import { shown } from "../../data/pilot.js";
import { needsYou, parentParts, parentProjects } from "./record-view.js";
import { parentNotices, pinSettings, pinSetupForm, welcomeCard } from "./lock-view.js";
import { pilotPanel } from "./pilot-view.js";

function block(title, ...children) {
  return h("section", { class: "stack" }, h("h2", { class: "section-title" }, title), children);
}

// What the student has submitted, newest first, to read and listen to.
function submittedWork(student, getAudio) {
  const entries = live(student.reflections);
  if (entries.length === 0) return h("p", {}, `Nothing submitted by ${student.nickname} yet.`);
  return h("div", { class: "split" }, entries.map((entry) => reflectionCard(entry, getAudio, student)));
}

export function parentView(app) {
  const { store, student, adding, ui } = app;
  const backup = block("Backup and restore", backupPanel(store, {
    onImported: app.imported, onExported: app.backedUp, lastBackupAt: app.lastBackupAt, storageKept: app.storageKept,
  }));
  const privacy = block("Privacy and your data", privacyPanel({ onDeleteAll: app.deleteAll }));

  if (adding || !student) {
    const first = store.students().length === 0;
    const { lock } = app;
    // First run: welcome and the quick consent, then a PIN (or skip), then the profile.
    let step;
    if (first && !lock.consentAt) step = welcomeCard({ onConsent: app.giveConsent });
    else if (first && !lock.hasPin && !lock.pinSkippedAt) {
      step = pinSetupForm({ onSet: app.setPin, onSkip: app.skipPin, supported: lock.supported });
    } else {
      step = block(
        first ? "Set up the first student" : "Add a student",
        profileForm(app.draft(), {
          isNew: true,
          onSave: app.saveStudent,
          onCancel: first ? null : app.cancelAdd,
        }),
      );
    }
    return h("main", { class: "parent split split-wide-first" }, step, h("div", { class: "stack" }, backup, privacy));
  }

  if (app.askingQuestions) {
    return h("main", { class: "parent" },
      firstQuestions(student, { onSave: app.answerQuestions, onSkip: app.skipQuestions }));
  }

  const chosen = student.universities.length + student.customUniversities.length;
  const profile = block(
    "Student profile",
    profileForm(student, {
      isNew: false,
      onSave: app.saveStudent,
      onRemove: () => app.removeStudent(student.id),
    }),
  );
  const sections = {
    term: { key: "term", label: "This term", content: h("div", { class: "stack" }, parentNotices(app), needsYou(student, app), parentTerm(student, { ui, onSave: app.saveTerm, app })) },
    checkin: { key: "checkin", label: "Check-in", content: block("Effort and wellbeing", guardrailsPanel(student, app)) },
    coming: { key: "coming", label: "Coming up", content: block("Coming up", comingUpPanel(student, app)) },
    agree: { key: "agree", label: "Do we agree?", content: block("Do we agree?", agreePanel(student, app, "parent")) },
    // One page for the path: theme, project, its tasks, what came back, and the
    // six parts as the result. Folded where it is reference, not daily work.
    child: {
      key: "child",
      label: "Child",
      content: h(
        "div",
        { class: "stack" },
        packWaitingNote(student),
        parentProjects(student, app),
        menuSection(student, app),
        parentFilmRules(student, app),
        parentCards(student, app),
        block("Tasks", tasksPanel(student, app)),
        flap(ui.open, "parent-submitted", `Submitted work (${live(student.reflections).length})`,
          submittedWork(student, app.getAudio)),
        flap(ui.open, "parent-parts", "The six parts", parentParts(student, app)),
      ),
    },
    plan: { key: "plan", label: "Year plan", content: roadmapSection(student, { ui, onSixthForm: app.setSixthForm }) },
    // PRD I1, K1: each term's results, typed by the parent. Parent only.
    results: { key: "results", label: "Results", content: resultsPanel(student, app) },
    universities: {
      key: "universities",
      label: `Universities (${chosen})`,
      content: universityPicker(student, { ui, onSave: app.setUniversities }),
    },
    money: { key: "money", label: "Money", content: block("Money planner", moneyPanel(student, app)) },
    guide: { key: "guide", label: "Guide", content: parentGuide(student, { ui, app }) },
    profile: { key: "profile", label: "Settings", content: h("div", { class: "split split-wide-first" }, profile, pinSettings(app)) },
    data: { key: "data", label: "Backup and privacy", content: h("div", { class: "split" }, backup, privacy) },
    pilot: { key: "pilot", label: "Pilot", content: block("Pilot summary", pilotPanel(student, app)) },
  };

  // Five tabs at most, as Apple advises for a phone tab bar. A tab with
  // several parts shows them as a second row of tabs inside it.
  const group = (key, label, iconName, all) => {
    const parts = all.filter((part) => shown(part.key));
    return {
    key,
    label,
    icon: iconName,
    content: parts.length === 1
      ? parts[0].content
      : tabs(ui, `parent-${key}`, parts, { className: "subtabs", label }),
    };
  };
  const { term, checkin, coming, agree, child, plan, results, universities, money, guide, data } = sections;
  return h(
    "main",
    { class: "parent has-tabs" },
    tabs(ui, "parent", [
      group("home", "Home", "home", [term, coming, agree, checkin]),
      group("record", "Child", "child", [child]),
      group("planning", "Plan", "plan", [plan, results, universities, money, guide]),
      group("more", "More", "more", [sections.profile, data, sections.pilot]),
    ], { className: "main-tabs", label: "Sections" }),
  );
}
