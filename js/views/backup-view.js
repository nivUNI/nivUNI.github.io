import { banner, h } from "../dom.js";
import { parseBackup, ImportError } from "../migrate.js";
import { saveBackupFile } from "../backup.js";

const ACTION_LABELS = {
  add: "New on this device",
  update: "Will update; entries are combined",
  remove: "Will be removed: the backup records a newer removal",
  unchanged: "Already up to date",
  skip: "Removed student; nothing to add",
};

const dateText = (iso) =>
  new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });

// Whether the browser has agreed to keep the data, and when a backup was last saved.
function keepingLine(storageKept, lastBackupAt) {
  return h("ul", { class: "plain-list", "data-storage": String(storageKept) },
    h("li", {}, lastBackupAt ? `Last backup saved: ${dateText(lastBackupAt)}.` : "No backup saved from this device yet."),
    h("li", {}, storageKept === true
      ? "This browser has agreed to keep the app's data."
      : "This browser may clear the app's data if the device runs low on space or, in Safari, after weeks without use. " +
        "Add NivUNI to the Home Screen and save a backup regularly."),
    h("li", {}, "Backups hold the written work, not the sound of recordings."));
}

export function backupPanel(store, { onImported, onExported, lastBackupAt = null, storageKept = null }) {
  const output = h("div", { class: "stack", "aria-live": "polite" });
  const show = (...nodes) => output.replaceChildren(...nodes);

  async function exportNow() {
    try {
      const result = await saveBackupFile(store.exportBackup());
      if (result === "cancelled") show(banner("info", "Export cancelled."));
      else {
        show(banner("success", result === "shared" ? "Backup shared." : "Backup file downloaded."));
        onExported?.();
      }
    } catch (err) {
      show(banner("error", `Export failed. ${err.message}`));
    }
  }

  function preview(backup, report) {
    const plan = store.planImport(backup);
    const boxes = [];
    const rows = plan.map((entry) => {
      const migrated = report.students.find((s) => s.id === entry.id);
      const name = entry.result.nickname || migrated?.nickname || "Removed student";
      const possible = ["add", "update", "remove"].includes(entry.action);
      const box = h("input", {
        type: "checkbox",
        value: entry.id,
        checked: possible && !report.sampleIds.includes(entry.id),
        disabled: !possible,
      });
      boxes.push(box);
      return h(
        "li",
        { class: "import-row" },
        h(
          "label",
          { class: "check" },
          box,
          h("span", {}, h("strong", {}, name), ` · ${ACTION_LABELS[entry.action]}`),
        ),
        migrated && h("ul", { class: "change-list" }, migrated.notes.map((n) => h("li", {}, n))),
      );
    });

    async function confirm() {
      const ids = boxes.filter((b) => b.checked).map((b) => b.value);
      if (!ids.length) {
        show(banner("info", "Nothing was selected, so nothing was imported."));
        return;
      }
      try {
        const applied = await store.applyImport(backup, ids);
        onImported(applied);
      } catch (err) {
        show(banner("error", `Import failed. ${err.message}`));
      }
    }

    show(
      h(
        "div",
        { class: "card stack" },
        h("h4", { class: "row-title" }, "Check before importing"),
        report.changes.map((c) => h("p", {}, c)),
        plan.length === 0
          ? h("p", {}, "This backup holds no students.")
          : h("ul", { class: "import-list" }, rows),
        h(
          "div",
          { class: "actions" },
          h("button", { type: "button", class: "btn btn-primary", onclick: confirm }, "Import selected"),
          h("button", { type: "button", class: "btn", onclick: () => show() }, "Cancel"),
        ),
      ),
    );
  }

  const input = h("input", {
    id: "import-file",
    class: "control",
    type: "file",
    accept: ".json,application/json",
    onchange: async (event) => {
      const file = event.target.files[0];
      event.target.value = "";
      if (!file) return;
      try {
        const { backup, report } = parseBackup(await file.text());
        preview(backup, report);
      } catch (err) {
        const message = err instanceof ImportError ? err.message : "The file could not be read.";
        show(
          banner(
            "error",
            h("p", {}, message),
            err.details?.length ? h("ul", {}, err.details.map((d) => h("li", {}, d))) : null,
          ),
        );
      }
    },
  });

  return h(
    "div",
    { class: "card stack" },
    h(
      "p",
      {},
      "A backup file holds every profile and written entry. It contains personal information, so keep it somewhere private.",
    ),
    keepingLine(storageKept, lastBackupAt),
    h("div", { class: "actions" },
      h("button", { type: "button", class: "btn btn-primary", onclick: exportNow }, "Export backup")),
    h(
      "div",
      { class: "field" },
      h("label", { class: "field-label", for: "import-file" }, "Import a backup file"),
      input,
      h("p", { class: "hint" }, "Imports are combined with what is already here. You can check the changes first."),
    ),
    output,
  );
}
