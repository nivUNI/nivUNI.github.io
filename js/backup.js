import { APP_ID, APP_VERSION, SCHEMA_VERSION } from "./version.js";
import { nowIso, validateBackup } from "./schema.js";

// Rebuilding through the validator guarantees only schema fields are exported.
export function buildBackup(family, students) {
  return validateBackup({
    app: APP_ID,
    schemaVersion: SCHEMA_VERSION,
    exportedAt: nowIso(),
    appVersion: APP_VERSION,
    family,
    students,
    settings: {},
  });
}

export function backupFileName(date = new Date()) {
  const pad = (n) => String(n).padStart(2, "0");
  return `pathway-hub-backup-${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}.json`;
}

// iPad and iPhone save most reliably through the share sheet; elsewhere a
// normal download is used. Resolves to "shared", "downloaded" or "cancelled".
export async function saveBackupFile(backup) {
  const text = JSON.stringify(backup, null, 2);
  const name = backupFileName();
  const file = new File([text], name, { type: "application/json" });
  const touch = navigator.maxTouchPoints > 1;

  if (touch && navigator.canShare?.({ files: [file] })) {
    try {
      await navigator.share({ files: [file] });
      return "shared";
    } catch (err) {
      if (err.name === "AbortError") return "cancelled";
    }
  }

  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
  return "downloaded";
}
