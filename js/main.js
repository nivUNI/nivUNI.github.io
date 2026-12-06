import { banner, h, icon } from "./dom.js";
import { openDatabase } from "./db.js";
import { createSettings } from "./settings.js";
import { loadLogos } from "./logos.js";
import { createStore } from "./store.js";
import { createStudent } from "./schema.js";
import { openTask } from "./reflection.js";
import { startOfflineSupport } from "./pwa.js";
import { APP_VERSION } from "./version.js";
import { parentView } from "./views/parent-view.js";
import { studentView } from "./views/student-view.js";
import { createComposer } from "./views/composer-view.js";
import { pinPrompt } from "./views/lock-view.js";
import { checkPin, hashPin, newSalt, pinSupported } from "./lock.js";
import { dayKey, LOOK_PAGES, noteLook, noteOpen } from "./usage.js";

const demo = new URLSearchParams(location.search).get("demo") === "1";
const root = document.getElementById("app");
const messages = document.getElementById("messages");
// The browser's own bars match each theme's page colour in styles.css.
const THEME_COLOURS = { parent: "#ffffff", student: "#0e0e10" };

function notify(kind, text) {
  messages.replaceChildren(banner(kind, text));
  clearTimeout(notify.timer);
  if (kind === "success") notify.timer = setTimeout(() => messages.replaceChildren(), 5000);
}

async function start() {
  const name = demo ? "pathway-hub-demo" : "pathway-hub";
  const settings = createSettings(name);
  // With a parent PIN, the app always opens on the student's side, so a child
  // never lands on the parent side after a parent's visit.
  if (settings.get("pinHash") && settings.get("mode") === "parent") settings.set("mode", "student");
  const db = await openDatabase(name, {
    onClosedElsewhere: () =>
      notify("warning", "The app was updated or its data was deleted in another tab. Reload this page."),
  });
  // Other open tabs reload after a change, so none of them can show, or save
  // back, a record that has since been changed or deleted.
  const tabs = globalThis.BroadcastChannel ? new BroadcastChannel(name) : null;
  if (tabs) tabs.onmessage = () => location.reload();
  const store = await createStore(db, { onChange: () => tabs?.postMessage("changed") });
  if (demo) {
    const { seedDemo } = await import("./demo.js");
    await seedDemo(store);
  }

  let adding = false;
  let draft = null;
  // True while the parent PIN is being asked for.
  let unlocking = false;
  // The student whose starter questions are on screen (after adding them, or from Needs you).
  let askFor = null;
  // Whether the browser has agreed to keep the app's data (null: not known).
  let storageKept = null;
  navigator.storage?.persisted?.().then((kept) => {
    storageKept = kept;
    render();
  }).catch(() => {});
  // One reflection composer per student, kept while the app is open.
  const composers = new Map();

  function composerFor(student) {
    if (!composers.has(student.id)) {
      composers.set(
        student.id,
        createComposer({
          getTask: () => openTask(store.get(student.id)),
          onSubmit: async (reflection, audioRecord, { shared = true, feeling = null } = {}) => {
            await store.submitReflection(student.id, reflection, audioRecord);
            if (!shared) setShared(student.id, reflection.id, false);
            if (feeling) setFeeling(student.id, reflection.id, feeling);
            keepStorage();
            render();
            notify("success", "Saved to your portfolio.");
          },
        }),
      );
    }
    return composers.get(student.id);
  }

  function stopAllRecording() {
    for (const composer of composers.values()) composer.stopRecording();
  }

  // Warns before closing the app with an unsaved recording or answers.
  globalThis.addEventListener("beforeunload", (event) => {
    if ([...composers.values()].some((c) => c.hasUnsaved())) {
      event.preventDefault();
      event.returnValue = "";
    }
  });
  // "Not now" on the wellbeing question puts it off until the next day.
  const laterToday = (id) => settings.get("wellbeingLaterOn")[id] === dayKey(new Date());
  const setLater = (id, day) => {
    const { [id]: _drop, ...rest } = settings.get("wellbeingLaterOn");
    settings.set("wellbeingLaterOn", day ? { ...rest, [id]: day } : rest);
  };
  // The child's choice whether the parent sees a piece of work (owner, 6 Dec 2026).
  function setShared(studentId, workId, shared) {
    const all = settings.get("privateWork");
    const mine = (all[studentId] ?? []).filter((id) => id !== workId);
    settings.set("privateWork", { ...all, [studentId]: shared ? mine : [...mine, workId] });
  }
  const privateFor = (student) => (student ? settings.get("privateWork")[student.id] ?? [] : []);
  // "How was it?" (js/feelings.js): one tap per piece of work, on this device.
  function setFeeling(studentId, workId, feeling) {
    const all = settings.get("workFeelings");
    settings.set("workFeelings", { ...all, [studentId]: { ...(all[studentId] ?? {}), [workId]: feeling } });
  }
  const feelingsFor = (student) => (student ? settings.get("workFeelings")[student.id] ?? {} : {});

  // What is unfolded and which year is in view. Kept only while the app is open.
  const ui = { open: new Set(), years: new Map(), topic: null, tab: {} };

  function activeStudent() {
    return store.get(settings.get("activeStudentId")) ?? store.students()[0] ?? null;
  }

  // Runs a change, reports any storage problem, and redraws only on success.
  async function change(action, success) {
    try {
      await action();
    } catch (err) {
      notify("error", err.message);
      return;
    }
    render();
    if (success) notify("success", success);
  }

  function keepStorage() {
    // Asks the browser not to clear the records when space runs low.
    navigator.storage?.persist?.().then((kept) => {
      if (kept !== storageKept) {
        storageKept = kept;
        render();
      }
    }).catch(() => {});
  }

  // Parent tabs are grouped: a tab, then a part inside it.
  function showSection(tab, part) {
    ui.tab.parent = tab;
    ui.tab[`parent-${tab}`] = part;
  }

  const actions = {
    draft: () => (draft ??= createStudent()),
    saveStudent: (student) =>
      change(async () => {
        // A new student starts on this term.
        if (!store.get(student.id)) showSection("home", "term");
        const isNew = !store.get(student.id);
        const saved = await store.saveStudent(student);
        settings.set("activeStudentId", saved.id);
        // A new student: ask the starter questions next, so a first idea is ready.
        if (isNew) askFor = saved.id;
        adding = false;
        draft = null;
        keepStorage();
      }, "Profile saved."),
    cancelAdd: () => {
      adding = false;
      draft = null;
      render();
    },
    removeStudent: (id) =>
      change(async () => {
        await store.removeStudent(id);
        settings.set("activeStudentId", null);
        showSection("home", "term");
      }, "Student removed."),
    setSixthForm: (value) =>
      change(() => store.saveStudent({ ...activeStudent(), pathway: { sixthForm: value } })),
    // Entries of the student shown now: tasks, effort, wellbeing checks, viva reviews.
    saveEntry: (kind, entry, success) =>
      change(() => store.saveEntry(activeStudent().id, kind, entry), success),
    removeEntry: (kind, id, success) =>
      change(() => store.removeEntry(activeStudent().id, kind, id), success),
    // PRD I2: a school report, kept on this device only.
    saveReport: (report, data, success) =>
      change(() => store.saveReport(activeStudent().id, report, data), success),
    removeReport: (id) => change(() => store.removeReport(activeStudent().id, id), "Report removed from this device."),
    getReportFile: (key) => store.getReportFile(key),
    markSeen: () => {
      const id = activeStudent().id;
      settings.set("parentSeenAt", { ...settings.get("parentSeenAt"), [id]: new Date().toISOString() });
      render();
    },
    // From Home's Needs you: open Check-in and stop pointing at this answer.
    readCheckin: () => {
      const id = activeStudent().id;
      settings.set("wellbeingSeenAt", { ...settings.get("wellbeingSeenAt"), [id]: new Date().toISOString() });
      actions.openParent("home", "checkin");
    },
    askWellbeing: () => {
      const id = activeStudent().id;
      settings.set("wellbeingAskedAt", { ...settings.get("wellbeingAskedAt"), [id]: new Date().toISOString() });
      setLater(id, null);
      render();
      notify("success", "The question will show in the student view.");
    },
    answerWellbeing: (check) =>
      change(() => store.saveEntry(activeStudent().id, "wellbeingChecks", check), "Thank you. Saved."),
    wellbeingNotNow: () => {
      setLater(activeStudent().id, dayKey(new Date()));
      render();
    },
    setUniversities: (lists) =>
      change(() => store.saveStudent({ ...activeStudent(), ...lists }), "University list saved."),
    // Starter answers, strength guesses and term plans, from either view.
    saveTerm: (fields) =>
      change(() => store.saveStudent({ ...activeStudent(), ...fields }), "Saved."),
    redraw: () => render(),
    setShared: (workId, shared) => {
      setShared(activeStudent().id, workId, shared);
      render();
      notify("success", shared ? "Shared with your parent." : "Only you can see it now.");
    },
    // Jump to a part of the app, such as from the profile to This term.
    openParent: (tab, part) => {
      showSection(tab, part);
      render();
      window.scrollTo({ top: 0 });
    },
    openStudent: (key) => {
      ui.tab.student = key;
      render();
      window.scrollTo({ top: 0 });
    },
    saveMoneySettings: (next) => {
      settings.set("moneyPlan", next);
      render();
      notify("success", "Totals updated.");
    },
    imported: (applied) => {
      adding = false;
      draft = null;
      keepStorage();
      render();
      notify("success", `Import finished: ${applied.length} student(s) added or updated.`);
    },
    // First run and the parent PIN (docs/AUDIT.md, pilot week 1).
    giveConsent: () => {
      settings.set("consentAt", new Date().toISOString());
      render();
    },
    setPin: async (pin) => {
      const salt = newSalt();
      const hash = await hashPin(pin, salt);
      settings.set("pinSalt", salt);
      settings.set("pinHash", hash);
      settings.set("pinResetAt", null);
      render();
      notify("success", "PIN saved. From now on the app opens on your child's side; tap the lock at the top and enter the PIN.");
    },
    skipPin: () => {
      settings.set("pinSkippedAt", new Date().toISOString());
      render();
    },
    removePin: () => {
      settings.set("pinHash", null);
      settings.set("pinSalt", null);
      render();
      notify("success", "PIN removed.");
    },
    // Pilot measures (js/usage.js).
    savePilotNote: (text) => settings.set("pilotNote", text.slice(0, 2000)),
    backedUp: () => {
      settings.set("lastBackupAt", new Date().toISOString());
      render();
      notify("success", "Backup saved. Keep the file somewhere private.");
    },
    askQuestions: () => {
      askFor = activeStudent()?.id ?? null;
      render();
      window.scrollTo({ top: 0 });
    },
    skipQuestions: () => {
      askFor = null;
      render();
    },
    answerQuestions: (fields) => {
      askFor = null;
      showSection("home", "term");
      return actions.saveTerm(fields);
    },
    dismissHomeTip: () => {
      settings.set("homeTipDismissed", true);
      render();
    },
    deleteAll: async () => {
      await store.destroy();
      settings.clear();
      location.reload();
    },
  };

  function header(student) {
    const mode = settings.get("mode");
    const switchTo = (value) => {
      messages.replaceChildren();
      adding = false;
      if (value === "parent" && mode !== "parent" && settings.get("pinHash")) {
        unlocking = true;
        render();
        return;
      }
      unlocking = false;
      if (value !== "student") stopAllRecording();
      settings.set("mode", value);
      render();
    };
    // One quiet switch, not two equal pills (UI audit, 5 Dec 2026). The child
    // sees a small lock, since the parent side sits behind the PIN; the parent
    // sees a plain "Student" button. On the PIN screen it goes back.
    const modeSwitch = mode === "student" && !unlocking
      ? h("button", {
        type: "button", class: "mode-switch is-icon", "aria-label": "Parent", title: "Parent view",
        "data-mode-switch": "parent", onclick: () => switchTo("parent"),
      }, icon("lock"))
      : h("button", {
        type: "button", class: "mode-switch", "data-mode-switch": "student", onclick: () => switchTo("student"),
      }, icon("child"), "Student");
    // The parent sees the NivUNI logo. The student sees the N mark with the
    // name under it, then a hello.
    const title =
      mode === "student"
        ? student ? `Hi, ${student.nickname}` : "Hi"
        : h("img", { class: "logo", src: "icons/logo.png", alt: "NivUNI", width: "143", height: "40" });
    const brand = mode === "student" && h("div", { class: "brand" },
      h("img", { class: "logo-mark", src: "icons/logo-mark.png", alt: "", width: "44", height: "40" }),
      h("span", { class: "brand-name" }, "Niv", h("span", {}, "UNI")));
    const students = store.students();

    const cohort =
      mode === "parent" &&
      students.length > 0 &&
      h(
        "nav",
        { class: "cohort", "aria-label": "Students" },
        students.map((s) =>
          h(
            "button",
            {
              type: "button",
              class: "chip",
              "aria-pressed": String(!adding && s.id === student?.id),
              onclick: () => {
                settings.set("activeStudentId", s.id);
                adding = false;
                messages.replaceChildren();
                render();
              },
            },
            s.nickname,
          ),
        ),
        h("button", {
          type: "button",
          class: "chip chip-add",
          onclick: () => {
            adding = true;
            draft = null;
            render();
          },
        }, "+ Add student"),
      );

    return h(
      "header",
      { class: "masthead" },
      demo && h("p", { class: "demo-note" }, "Demo mode: sample profiles, kept apart from real data."),
      h(
        "div",
        { class: "app-bar" },
        h("div", { class: "app-title" }, brand, h("h1", { class: "display" }, title)),
        cohort,
        h("div", { class: "mode" }, modeSwitch),
      ),
    );
  }

  function lockScreen() {
    return pinPrompt({
      onUnlock: async (pin) => {
        const ok = await checkPin(pin, { pinHash: settings.get("pinHash"), pinSalt: settings.get("pinSalt") });
        if (ok) {
          unlocking = false;
          stopAllRecording();
          settings.set("mode", "parent");
          render();
          window.scrollTo({ top: 0 });
        }
        return ok;
      },
      onCancel: () => {
        unlocking = false;
        render();
      },
      onReset: () => {
        settings.set("pinHash", null);
        settings.set("pinSalt", null);
        settings.set("pinResetAt", new Date().toISOString());
        unlocking = false;
        stopAllRecording();
        settings.set("mode", "parent");
        render();
        notify("warning", "The PIN was removed. Set a new one on Home.");
      },
    });
  }

  function render() {
    const student = activeStudent();
    const mode = settings.get("mode");
    const theme = mode === "student" ? "student" : "parent";
    document.documentElement.dataset.theme = theme;
    document.querySelector('meta[name="theme-color"]').content = THEME_COLOURS[theme];
    const view = unlocking
      ? lockScreen()
      : mode === "student"
        ? studentView({
            ...actions,
            student,
            composer: student ? composerFor(student) : null,
            getAudio: (key) => store.getAudio(key),
            ui,
            privateWork: privateFor(student),
            workFeelings: feelingsFor(student),
            onSave: actions.saveTerm,
            wellbeingAskedAt: student ? settings.get("wellbeingAskedAt")[student.id] ?? null : null,
            wellbeingLater: student ? laterToday(student.id) : false,
            homeTip: !settings.get("homeTipDismissed") && navigator.standalone === false,
          })
        : parentView({
            ...actions,
            store,
            getAudio: (key) => store.getAudio(key),
            student,
            adding,
            ui,
            moneySettings: settings.get("moneyPlan"),
            privateWork: privateFor(student),
            workFeelings: feelingsFor(student),
            askingQuestions: Boolean(student && askFor === student.id && !adding),
            openDays: settings.get("openDays"),
            // A getter: tab taps note look days without a redraw.
            lookDays: () => settings.get("lookDays"),
            pilotNote: settings.get("pilotNote"),
            lastBackupAt: settings.get("lastBackupAt"),
            storageKept,
            lock: {
              consentAt: settings.get("consentAt"),
              hasPin: Boolean(settings.get("pinHash")),
              pinSkippedAt: settings.get("pinSkippedAt"),
              pinResetAt: settings.get("pinResetAt"),
              supported: pinSupported(),
            },
            seenAt: student ? settings.get("parentSeenAt")[student.id] ?? null : null,
            wellbeingSeenAt: student ? settings.get("wellbeingSeenAt")[student.id] ?? null : null,
            wellbeingLater: student ? laterToday(student.id) : false,
            wellbeingAskedAt: student ? settings.get("wellbeingAskedAt")[student.id] ?? null : null,
          });
    // A day this student's side (or the parent's) was shown: the only new pilot measure.
    if (student && !unlocking && !adding) {
      const days = settings.get("openDays");
      const next = noteOpen(days, student.id, mode === "student" ? "student" : "parent");
      if (next !== days) settings.set("openDays", next);
    }
    root.replaceChildren(
      header(student),
      view,
      h("footer", { class: "mono footer" }, `Version ${APP_VERSION}`),
    );
    noteLooks();
  }

  // Pilot measure: a look-ahead page (Universities, Year plan, Guide, My path)
  // that is on screen now. Tab taps do not redraw, so clicks call this too.
  function noteLooks() {
    const student = activeStudent();
    if (!student || unlocking || adding) return;
    let days = settings.get("lookDays");
    const before = days;
    for (const page of LOOK_PAGES) {
      const panel = document.getElementById(`${page.key}-panel`);
      if (panel && !panel.closest("[hidden]")) days = noteLook(days, student.id, page.key);
    }
    if (days !== before) settings.set("lookDays", days);
  }
  root.addEventListener("click", noteLooks);

  await loadLogos();
  render();
  if (store.damaged.length) {
    notify(
      "error",
      `${store.damaged.length} saved record(s) could not be read and are not shown. They have not been deleted.`,
    );
  }
}

startOfflineSupport({
  onUpdateReady: (apply) => {
    clearTimeout(notify.timer);
    messages.replaceChildren(
      banner(
        "info",
        h("p", {}, "A new version of the app is ready. Your saved work is kept."),
        h("div", {}, h("button", { type: "button", class: "btn btn-primary", onclick: apply }, "Update now")),
      ),
    );
  },
  onError: (err) =>
    notify("warning", `This browser could not save the app for offline use, so it needs the internet. (${err.message})`),
});

start().catch((err) => {
  root.replaceChildren(banner("error", `The app could not start. ${err.message}`));
});
