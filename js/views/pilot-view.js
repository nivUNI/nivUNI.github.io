// More → Pilot: the pilot summary (counts only), the parent's note, and how to
// send them. Nothing leaves the device unless the parent shares it.

import { banner, field, h } from "../dom.js";
import { summaryText } from "../usage.js";
import { FEEDBACK_URL } from "../../data/pilot.js";
import { APP_VERSION } from "../version.js";

export function pilotPanel(student, app) {
  const note = h("textarea", {
    id: "pilot-note", class: "control textarea", rows: "4", maxlength: "2000", value: app.pilotNote ?? "",
    placeholder: "What worked, what was confusing, what your child said about it.",
  });
  const text = () => summaryText(student, app.openDays ?? {},
    { appVersion: APP_VERSION, note: note.value, lookDays: app.lookDays?.() ?? {} });
  const preview = h("pre", { class: "pilot-summary", "data-summary": "" }, text());
  const status = h("div", { "aria-live": "polite" });
  note.addEventListener("input", () => {
    preview.textContent = text();
    app.savePilotNote(note.value);
  });

  async function share() {
    status.replaceChildren();
    const body = text();
    // Pages looked at since this screen was drawn are in it too.
    preview.textContent = body;
    if (navigator.share) {
      try {
        await navigator.share({ title: "NivUNI pilot summary", text: body });
        status.append(banner("success", "Shared."));
        return;
      } catch (err) {
        if (err.name === "AbortError") return;
      }
    }
    try {
      await navigator.clipboard.writeText(body);
      status.append(banner("success", "Copied. Paste it into a message or email to the person running the trial."));
    } catch {
      status.append(banner("info", "Select the summary below, copy it, and paste it into a message."));
    }
  }

  return h("div", { class: "stack pilot" },
    h("p", { class: "hint" },
      "This trial checks whether the app helps. Below is a weekly count of what happened on this device: no names, " +
      "answers or recordings. Add a note if you like, then share it with the person running the trial."),
    field("Your note (optional)", note, "Kept on this device until you share it."),
    h("div", { class: "actions" },
      h("button", { type: "button", class: "btn btn-primary", onclick: share }, "Share the summary"),
      FEEDBACK_URL && h("a", { class: "btn", href: FEEDBACK_URL, target: "_blank", rel: "noopener" }, "Open the feedback form ↗")),
    status,
    preview);
}
