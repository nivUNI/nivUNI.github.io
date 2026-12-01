// Starter tasks: turns an item from app/data/task-bank.js into a task the
// parent can set. Nothing here touches storage.

import bank from "../data/task-bank.js";
import { createTask, live } from "./entries.js";

export function bankTasks(source = bank) {
  return source.tasks;
}

// A new task, ready to assign, copied from a starter task. bankId records which
// starter it came from, so the list can show what was already set.
export function taskFromBank(item) {
  return createTask({
    title: item.title,
    prompt: item.prompt,
    durationMin: item.durationMin ?? null,
    hints: [...(item.hints ?? [])],
    parentGuardrail: item.parentNote ?? "",
    bankId: item.id,
  });
}

// Ids of starter tasks already set for this student (in any state).
export function bankIdsUsed(student) {
  return new Set(live(student.tasks).map((t) => t.bankId).filter(Boolean));
}

export function wordCount(text) {
  return String(text ?? "").split(/\s+/).filter(Boolean).length;
}
