// The app's records: cached in memory, written through to IndexedDB.

import { createFamily, nowIso, tombstoneStudent, validateStudent } from "./schema.js";
import { planMerge } from "./merge.js";
import { buildBackup } from "./backup.js";
import { upgradeStudentToV10 } from "./migrate.js";
import { addReflection, audioKeys } from "./reflection.js";
import { removeEntry, upsertEntry } from "./entries.js";

// onChange runs after records are changed or deleted on this device.
export async function createStore(db, { onChange = () => {} } = {}) {
  let family = await db.get("meta", "family");
  if (!family) {
    family = createFamily();
    await db.saveRecords({ family });
  }
  const records = new Map();
  const damaged = [];
  for (const raw of await db.getAll("students")) {
    try {
      // Saved before schema 10: the same upgrade an import gets (migrate.js).
      const student = validateStudent(raw && raw.packChoices === undefined ? upgradeStudentToV10(raw) : raw);
      records.set(student.id, student);
    } catch (err) {
      // Left untouched on the device so that it can still be recovered.
      damaged.push({ id: raw?.id, message: err.message });
    }
  }

  // A fixed order, so lists and exports do not depend on how records were loaded.
  const all = () =>
    [...records.values()].sort(
      (a, b) => a.createdAt.localeCompare(b.createdAt) || a.id.localeCompare(b.id),
    );

  return {
    damaged,
    students: () => all().filter((s) => !s.deletedAt),
    get: (id) => {
      const s = records.get(id);
      return s && !s.deletedAt ? s : null;
    },

    async saveStudent(student) {
      const clean = validateStudent({ ...student, updatedAt: nowIso() });
      await db.saveRecords({ students: [clean] });
      records.set(clean.id, clean);
      onChange();
      return clean;
    },

    // Saves the reflection and its recording together, so a portfolio entry
    // never points to audio that was not saved.
    async submitReflection(studentId, reflection, audioRecord) {
      const student = records.get(studentId);
      if (!student || student.deletedAt) throw new Error("This student's profile is no longer on this device.");
      const clean = validateStudent({ ...addReflection(student, reflection), updatedAt: nowIso() });
      await db.saveRecords({ students: [clean], audio: audioRecord ? [audioRecord] : [] });
      records.set(clean.id, clean);
      onChange();
      return clean;
    },

    // Resolves to { data, mimeType, bytes } or null when it is not on this device.
    async getAudio(key) {
      const value = await db.get("audio", key);
      return value?.data ? value : null;
    },

    // Adds or replaces one entry (task, effort, wellbeing check, viva review...).
    async saveEntry(studentId, kind, entry) {
      const student = this.get(studentId);
      if (!student) throw new Error("That student is no longer on this device. Reload the page.");
      return this.saveStudent(upsertEntry(student, kind, entry));
    },

    async removeEntry(studentId, kind, id) {
      const student = this.get(studentId);
      if (!student) throw new Error("That student is no longer on this device. Reload the page.");
      return this.saveStudent(removeEntry(student, kind, id));
    },

    // A school report (PRD I2): its details in the student record, the file in
    // IndexedDB, saved together. The file never leaves the device.
    async saveReport(studentId, report, data) {
      const student = this.get(studentId);
      if (!student) throw new Error("That student is no longer on this device. Reload the page.");
      const clean = validateStudent({ ...upsertEntry(student, "reports", report), updatedAt: nowIso() });
      await db.saveRecords({ students: [clean], files: [{ key: report.fileKey, value: { data, mimeType: report.mimeType } }] });
      records.set(clean.id, clean);
      onChange();
      return clean;
    },

    async getReportFile(key) {
      const value = await db.get("files", key);
      return value?.data ? value : null;
    },

    async removeReport(studentId, id) {
      const student = this.get(studentId);
      if (!student) throw new Error("That student is no longer on this device. Reload the page.");
      const report = student.reports.find((r) => r.id === id);
      const clean = validateStudent({ ...removeEntry(student, "reports", id), updatedAt: nowIso() });
      await db.saveRecords({ students: [clean], deleteFiles: report ? [report.fileKey] : [] });
      records.set(clean.id, clean);
      onChange();
      return clean;
    },

    async removeStudent(id) {
      const student = records.get(id);
      if (!student) return;
      const gone = tombstoneStudent(student);
      await db.saveRecords({ students: [gone], deleteAudio: audioKeys(student), deleteFiles: student.reports.map((r) => r.fileKey) });
      records.set(id, gone);
      onChange();
    },

    exportBackup: () => buildBackup(family, all()),

    planImport: (backup) => planMerge(all(), backup.students),

    async applyImport(backup, selectedIds) {
      const plan = planMerge(all(), backup.students).filter(
        (p) => selectedIds.includes(p.id) && ["add", "update", "remove"].includes(p.action),
      );
      // A device with no records yet takes on the family from the backup.
      const adopted = records.size === 0 ? backup.family : null;
      // Recordings of students the backup removes are deleted with them.
      const deleteAudio = plan
        .filter((p) => p.action === "remove" && records.has(p.id))
        .flatMap((p) => audioKeys(records.get(p.id)));
      await db.saveRecords({ students: plan.map((p) => p.result), family: adopted, deleteAudio });
      if (adopted) family = adopted;
      for (const p of plan) records.set(p.id, p.result);
      onChange();
      return plan;
    },

    async destroy() {
      await db.destroy();
      onChange();
    },
  };
}
