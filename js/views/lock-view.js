// First run (welcome and quick consent), the parent PIN, and the parent-side
// reminders about both. Pilot items from docs/AUDIT.md (3 Dec 2026).

import { banner, h } from "../dom.js";
import { PIN_PATTERN } from "../lock.js";
import { live } from "../entries.js";
import { BACKUP_REMINDER_DAYS } from "../../data/pilot.js";

const RESET_WAIT_SECONDS = 30;

const dateText = (iso) =>
  new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });

// Each one has a <label for> next to it, which names it.
function pinInput(id) {
  return h("input", {
    id, class: "control pin-input", type: "password", inputmode: "numeric", pattern: "[0-9]*",
    maxlength: "4", autocomplete: "off",
  });
}

// First run, before anything is entered: what the app is, and the parent's yes.
export function welcomeCard({ onConsent }) {
  const box = h("input", { type: "checkbox", id: "consent-box" });
  const problem = h("div", { role: "alert" });
  return h(
    "form",
    {
      class: "card stack welcome",
      "aria-label": "Welcome",
      onsubmit: (event) => {
        event.preventDefault();
        problem.replaceChildren();
        if (!box.checked) {
          problem.append(banner("error", "Tick the box to carry on."));
          box.focus();
          return;
        }
        onConsent();
      },
    },
    h("h2", { class: "section-title" }, "Welcome to NivUNI"),
    h("ul", { class: "plain-list" },
      h("li", {}, "It gives your child one small thing to make at a time, and keeps their own record of what they did."),
      h("li", {}, "You confirm each finished step, and can see what top universities look for."),
      h("li", {}, "Everything stays on this device. Nothing is sent anywhere unless you export a backup.")),
    h("label", { class: "check consent" }, box,
      h("span", {}, "I am the parent or guardian and I agree to my child using NivUNI for this trial. I know data stays on this device.")),
    problem,
    h("div", { class: "actions" }, h("button", { type: "submit", class: "btn btn-primary" }, "Continue")),
  );
}

// Set (or change) the PIN: four digits, typed twice.
export function pinSetupForm({ title = "Set a parent PIN", intro, onSet, onSkip, onCancel, supported = true }) {
  const first = pinInput("pin-new");
  const again = pinInput("pin-again");
  const problem = h("div", { role: "alert" });
  const say = (text, focus) => {
    problem.replaceChildren(banner("error", text));
    focus?.focus();
  };
  return h(
    "form",
    {
      class: "card stack pin-card",
      "aria-label": title,
      novalidate: "novalidate",
      onsubmit: async (event) => {
        event.preventDefault();
        problem.replaceChildren();
        if (!PIN_PATTERN.test(first.value)) return say("The PIN must be 4 digits.", first);
        if (again.value !== first.value) return say("The two PINs are different. Type it again.", again);
        try {
          await onSet(first.value);
        } catch (err) {
          say(err.message);
        }
      },
    },
    h("h2", { class: "section-title" }, title),
    h("p", { class: "hint" }, intro ??
      "Your child uses this device too. With a PIN, the app opens on their side, and the parent side needs the PIN. " +
      "It keeps the parent side tidy; it is not a strong lock."),
    !supported && banner("warning", "A PIN needs the app's secure address (https://nivuni.github.io/)."),
    h("div", { class: "field" }, h("label", { class: "field-label", for: first.id }, "New PIN (4 digits)"), first),
    h("div", { class: "field" }, h("label", { class: "field-label", for: again.id }, "Type it again"), again),
    problem,
    h("div", { class: "actions" },
      h("button", { type: "submit", class: "btn btn-primary", disabled: !supported }, "Save PIN"),
      onSkip && h("button", { type: "button", class: "btn", onclick: onSkip }, "Skip for now"),
      onCancel && h("button", { type: "button", class: "btn", onclick: onCancel }, "Cancel")),
  );
}

// Asked when someone taps Parent while a PIN is set.
export function pinPrompt({ onUnlock, onCancel, onReset }) {
  const pin = pinInput("pin-enter");
  const problem = h("div", { role: "alert" });
  const resetArea = h("div", { class: "stack", "aria-live": "polite" });
  let timer = null;

  function startReset() {
    let left = RESET_WAIT_SECONDS;
    const count = h("span", {}, String(left));
    const go = h("button", { type: "button", class: "btn btn-danger", disabled: true, onclick: () => {
      clearInterval(timer);
      onReset();
    } }, "Reset the PIN");
    resetArea.replaceChildren(
      h("p", { class: "hint" },
        "Resetting removes the PIN and opens the parent side. The parent side will show that the PIN was reset. Wait ",
        count, " seconds."),
      h("div", { class: "actions" }, go,
        h("button", { type: "button", class: "btn", onclick: () => { clearInterval(timer); resetArea.replaceChildren(); } }, "Keep the PIN")),
    );
    timer = setInterval(() => {
      left -= 1;
      count.textContent = String(Math.max(left, 0));
      if (left <= 0) {
        clearInterval(timer);
        go.disabled = false;
      }
    }, 1000);
  }

  const form = h(
    "form",
    {
      class: "card stack pin-card",
      "aria-label": "Parent PIN",
      novalidate: "novalidate",
      onsubmit: async (event) => {
        event.preventDefault();
        problem.replaceChildren();
        let ok = false;
        try {
          ok = await onUnlock(pin.value);
        } catch (err) {
          problem.append(banner("error", err.message));
          return;
        }
        if (ok) {
          clearInterval(timer);
          return;
        }
        problem.append(banner("error", "That PIN isn't right. Try again."));
        pin.value = "";
        pin.focus();
      },
    },
    h("h2", { class: "section-title" }, "Parent side"),
    h("div", { class: "field" }, h("label", { class: "field-label", for: pin.id }, "Enter the parent PIN"), pin),
    problem,
    h("div", { class: "actions" },
      h("button", { type: "submit", class: "btn btn-primary" }, "Open"),
      h("button", { type: "button", class: "btn", onclick: () => { clearInterval(timer); onCancel(); } }, "Back")),
    h("button", { type: "button", class: "btn btn-quiet-ink", onclick: startReset }, "Forgot the PIN?"),
    resetArea,
  );
  queueMicrotask(() => pin.focus());
  return h("main", { class: "student lock" }, form);
}

// True when there is work worth keeping and no backup in the last BACKUP_REMINDER_DAYS days.
export function backupDue(student, lastBackupAt, now = new Date()) {
  const hasWork = ["reflections", "projects", "profileEvents", "tasks"].some((k) => live(student[k] ?? []).length > 0);
  if (!hasWork) return false;
  if (!lastBackupAt) return true;
  return now.getTime() - Date.parse(lastBackupAt) > BACKUP_REMINDER_DAYS * 24 * 60 * 60 * 1000;
}

// Top of the parent's Home: the quick consent (for installs made before it
// existed), a nudge to set a PIN, and a backup reminder. Null when there is nothing to say.
export function parentNotices(app) {
  const { lock } = app;
  const items = [];
  if (app.student && backupDue(app.student, app.lastBackupAt)) {
    items.push(h("section", { class: "card stack", "data-notice": "backup" },
      h("p", {}, app.lastBackupAt
        ? `Your last backup was more than ${BACKUP_REMINDER_DAYS} days ago. Save a new one so the work is safe if this device is lost or cleared.`
        : "Save a backup so the work is safe if this device is lost or cleared."),
      h("div", { class: "actions" },
        h("button", { type: "button", class: "btn btn-primary", onclick: () => app.openParent("more", "data") }, "Back up now"))));
  }
  if (!lock.consentAt) items.push(welcomeCard({ onConsent: app.giveConsent }));
  if (!lock.hasPin) {
    const area = h("div", { class: "stack" });
    const open = () => area.replaceChildren(pinSetupForm({
      onSet: app.setPin, onCancel: () => area.replaceChildren(nudge), supported: lock.supported,
    }));
    const nudge = h("section", { class: "card stack", "data-notice": "pin" },
      lock.pinResetAt
        ? h("p", {}, h("strong", {}, `The parent PIN was reset on ${dateText(lock.pinResetAt)}. `),
          "If that wasn't you, your child may have opened the parent side. Set a new PIN.")
        : h("p", {}, "Set a parent PIN so the app opens on your child's side, and the parent side needs the PIN."),
      h("div", { class: "actions" }, h("button", { type: "button", class: "btn btn-primary", onclick: open }, "Set a PIN")));
    area.append(nudge);
    items.push(area);
  }
  return items.length ? h("div", { class: "stack" }, items) : null;
}

// More → Settings: set, change or remove the PIN.
export function pinSettings(app) {
  const { lock } = app;
  const area = h("div", { class: "stack" });
  const summary = () => h("section", { class: "card stack", "aria-label": "Parent PIN" },
    h("h2", { class: "section-title" }, "Parent PIN"),
    h("p", {}, lock.hasPin
      ? "A PIN is set. The app opens on your child's side; tap the lock at the top and enter the PIN. Tap Student to lock it again."
      : "No PIN is set. Anyone using this device can open the parent side."),
    h("div", { class: "actions" },
      h("button", { type: "button", class: "btn", onclick: showForm }, lock.hasPin ? "Change PIN" : "Set a PIN"),
      lock.hasPin && h("button", { type: "button", class: "btn btn-danger", onclick: app.removePin }, "Remove PIN")));
  function showForm() {
    area.replaceChildren(pinSetupForm({
      title: lock.hasPin ? "Change the parent PIN" : "Set a parent PIN",
      onSet: app.setPin, onCancel: () => area.replaceChildren(summary()), supported: lock.supported,
    }));
  }
  area.append(summary());
  return area;
}
