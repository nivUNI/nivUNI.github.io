import { banner, h } from "../dom.js";

export function privacyPanel({ onDeleteAll }) {
  const area = h("div", { class: "stack", "aria-live": "polite" });

  function ask() {
    area.replaceChildren(
      banner(
        "error",
        h("p", {}, "Delete every profile, entry and setting on this device? Backup files you have saved elsewhere are not affected. This cannot be undone."),
        h(
          "div",
          { class: "actions" },
          h("button", {
            type: "button",
            class: "btn btn-danger",
            onclick: async () => {
              try {
                await onDeleteAll();
              } catch (err) {
                area.replaceChildren(banner("error", err.message));
              }
            },
          }, "Yes, delete everything"),
          h("button", { type: "button", class: "btn", onclick: () => area.replaceChildren() }, "Keep my data"),
        ),
      ),
    );
  }

  return h(
    "div",
    { class: "card stack" },
    h(
      "ul",
      { class: "plain-list" },
      h("li", {}, "Stored: first names or nicknames, profile settings, starter answers, written entries and voice recordings."),
      h("li", {}, "Where: only in this browser, on this device."),
      h("li", {}, "Leaving the device: nothing is sent anywhere. A backup file goes only where you save or share it. Backup files list recordings but do not contain the sound, so recordings stay on this device."),
      h("li", {}, "The website that delivers the app can see ordinary visit details, such as the internet address, but not your data."),
      h("li", {}, "Clearing this browser's website data also erases the app's records, so export a backup regularly."),
    ),
    h("div", { class: "actions" },
      h("button", { type: "button", class: "btn btn-danger", onclick: ask }, "Delete all data on this device")),
    area,
  );
}
