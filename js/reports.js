// PRD I2: a school report the parent attaches. The details go in the student
// record (reports); the file goes in IndexedDB ("files") and never leaves the
// device: not in Backup, not to AI, never shown to the child. Pure helpers.

import { newId, nowIso, REPORT_TYPES } from "./schema.js";
import { live } from "./entries.js";

export const MAX_REPORT_BYTES = 20 * 1024 * 1024;

// Checks a picked file and returns the record to save with it. Throws a
// message the parent can act on.
export function createReport(file, term, now = nowIso()) {
  if (!file) throw new Error("Choose a file first.");
  if (!REPORT_TYPES.includes(file.type)) throw new Error("Use a PDF or a photo (JPEG, PNG, HEIC or WebP).");
  if (file.size > MAX_REPORT_BYTES) throw new Error("That file is over 20 MB. Try a smaller scan or a photo.");
  return {
    id: newId("rep"),
    date: now,
    term: String(term ?? "").trim().slice(0, 60),
    fileName: String(file.name || "report").slice(0, 120),
    mimeType: file.type,
    bytes: file.size,
    fileKey: newId("file"),
  };
}

export const reportsFor = (student) => live(student.reports);

export const sizeText = (bytes) => (bytes >= 1024 * 1024 ? `${(bytes / 1024 / 1024).toFixed(1)} MB` : `${Math.max(1, Math.round(bytes / 1024))} KB`);
