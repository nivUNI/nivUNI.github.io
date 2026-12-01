// The app's records: cached in memory, written through to IndexedDB.

import { createFamily, nowIso, tombstoneStudent, validateStudent } from "./schema.js";
import { planMerge } from "./merge.js";
import { buildBackup } from "./backup.js";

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
      const student = validateStudent(raw);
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

    async removeStudent(id) {
      const student = records.get(id);
      if (!student) return;
      const gone = tombstoneStudent(student);
      await db.saveRecords({ students: [gone] });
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
      await db.saveRecords({ students: plan.map((p) => p.result), family: adopted });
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
