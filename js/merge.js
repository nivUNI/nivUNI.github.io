// Merge by id. The record with the later updatedAt wins; entries present on
// only one side are always kept. Deletion happens only through deletedAt.

import { COLLECTIONS } from "./schema.js";

function isNewer(a, b) {
  return Date.parse(a.updatedAt) > Date.parse(b.updatedAt);
}

function mergeEntries(local, incoming) {
  const byId = new Map(local.map((e) => [e.id, e]));
  for (const entry of incoming) {
    const mine = byId.get(entry.id);
    if (!mine || isNewer(entry, mine)) byId.set(entry.id, entry);
  }
  return [...byId.values()].sort((a, b) => {
    const diff = Date.parse(b.date ?? b.updatedAt) - Date.parse(a.date ?? a.updatedAt);
    return diff || a.id.localeCompare(b.id);
  });
}

export function mergeStudent(local, incoming) {
  const newer = isNewer(incoming, local) ? incoming : local;
  // A removed student stays removed, and holds no entries, if the removal is newest.
  if (newer.deletedAt) return newer;
  const older = newer === incoming ? local : incoming;
  const merged = { ...newer };
  for (const kind of COLLECTIONS) {
    merged[kind] = mergeEntries(older[kind], newer[kind]);
  }
  return merged;
}

const canonical = (value) =>
  JSON.stringify(value, (_key, v) =>
    v && typeof v === "object" && !Array.isArray(v)
      ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => a.localeCompare(b)))
      : v,
  );

// Describes what importing would do, without changing anything.
export function planMerge(localStudents, incomingStudents) {
  const byId = new Map(localStudents.map((s) => [s.id, s]));
  return incomingStudents.map((incoming) => {
    const local = byId.get(incoming.id);
    if (!local) {
      return { id: incoming.id, action: incoming.deletedAt ? "skip" : "add", result: incoming };
    }
    const result = mergeStudent(local, incoming);
    let action = "update";
    // Compare with a self-merge so that entry order alone never counts as a change.
    if (canonical(result) === canonical(mergeStudent(local, local))) action = "unchanged";
    else if (result.deletedAt && !local.deletedAt) action = "remove";
    return { id: incoming.id, action, result };
  });
}
