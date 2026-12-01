import { banner, h } from "./dom.js";
import { openDatabase } from "./db.js";
import { createSettings } from "./settings.js";
import { createStore } from "./store.js";
import { createStudent } from "./schema.js";
import { startOfflineSupport } from "./pwa.js";
import { APP_VERSION } from "./version.js";
import { parentView } from "./views/parent-view.js";
import { studentView } from "./views/student-view.js";

const demo = new URLSearchParams(location.search).get("demo") === "1";
const root = document.getElementById("app");
const messages = document.getElementById("messages");

function notify(kind, text) {
  messages.replaceChildren(banner(kind, text));
  clearTimeout(notify.timer);
  if (kind === "success") notify.timer = setTimeout(() => messages.replaceChildren(), 5000);
}

async function start() {
  const name = demo ? "pathway-hub-demo" : "pathway-hub";
  const settings = createSettings(name);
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
    navigator.storage?.persist?.().catch(() => {});
  }

  const actions = {
    draft: () => (draft ??= createStudent()),
    saveStudent: (student) =>
      change(async () => {
        const saved = await store.saveStudent(student);
        settings.set("activeStudentId", saved.id);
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
      }, "Student removed."),
    setSixthForm: (value) =>
      change(() => store.saveStudent({ ...activeStudent(), pathway: { sixthForm: value } })),
    imported: (applied) => {
      adding = false;
      draft = null;
      keepStorage();
      render();
      notify("success", `Import finished: ${applied.length} student(s) added or updated.`);
    },
    deleteAll: async () => {
      await store.destroy();
      settings.clear();
      location.reload();
    },
  };

  function header(student) {
    const mode = settings.get("mode");
    const modeButton = (value, label) =>
      h(
        "button",
        {
          type: "button",
          class: "toggle",
          "aria-pressed": String(mode === value),
          onclick: () => {
            settings.set("mode", value);
            adding = false;
            messages.replaceChildren();
            render();
          },
        },
        label,
      );
    const title =
      mode === "student"
        ? student ? `Hi, ${student.nickname}` : "Hi"
        : "Pathway & Voice Portfolio";
    const students = store.students();

    return h(
      "header",
      { class: "masthead" },
      demo && banner("warning", "Demo mode: sample profiles, kept apart from real data."),
      h(
        "div",
        { class: "masthead-row" },
        h("h1", { class: "display" }, title),
        h("div", { class: "toggle-group", role: "group", "aria-label": "View" },
          modeButton("parent", "Parent"),
          modeButton("student", "Student")),
      ),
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
        ),
    );
  }

  function render() {
    const student = activeStudent();
    const mode = settings.get("mode");
    const view =
      mode === "student"
        ? studentView({ student })
        : parentView({ ...actions, store, student, adding });
    root.replaceChildren(
      header(student),
      view,
      h("footer", { class: "mono footer" }, `Version ${APP_VERSION}`),
    );
  }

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
