// Pure helpers for the student's reflection: checking the answers, building
// the record, and adding it to the student's portfolio.

import { newId, nowIso } from "./schema.js";
import { currentTask } from "./entries.js";
import { claimFromReflection } from "./profile.js";

export const QUESTIONS = [
  { key: "q1", label: "What did I actually do?" },
  { key: "q2", label: "What help or tools did I use, if any?", hint: "Write \"none\" if you used nothing." },
  { key: "q3", label: "What would I do differently next time?" },
];

export const MAX_TITLE = 200;

// The challenge the student is working on now, or null.
export function openTask(student) {
  return student ? currentTask(student) : null;
}

// Returns the keys of the questions that still need an answer.
export function missingAnswers(answers) {
  return QUESTIONS.filter(({ key }) => !String(answers?.[key] ?? "").trim()).map(({ key }) => key);
}

export function canSubmit(draft, task) {
  if (missingAnswers(draft.answers).length) return false;
  if (!task && !String(draft.title ?? "").trim()) return false;
  return true;
}

// audio: { blob, mimeType, durationSec } or null.
// Returns { reflection, audioRecord } where audioRecord is { key, value } or null.
export async function buildSubmission(draft, task, audio) {
  const now = nowIso();
  let audioRef = null;
  let audioRecord = null;
  if (audio?.blob && audio.blob.size > 0) {
    const key = newId("audio");
    // Stored as bytes, which every browser keeps reliably in IndexedDB.
    const data = await audio.blob.arrayBuffer();
    audioRef = { store: "idb", key, mimeType: audio.mimeType, bytes: data.byteLength };
    audioRecord = { key, value: { data, mimeType: audio.mimeType, bytes: data.byteLength, createdAt: now } };
  }
  const answers = draft.answers;
  const reflection = {
    id: newId("ref"),
    taskId: task?.id ?? null,
    taskTitle: (task ? task.title : String(draft.title ?? "").trim()).slice(0, MAX_TITLE),
    date: now,
    durationSec: audioRef ? Math.max(0, Math.round(audio.durationSec ?? 0)) : null,
    audioRef,
    q1: answers.q1.trim(),
    q2: answers.q2.trim(),
    q3: answers.q3.trim(),
    // The student typed every answer; a recording means they spoke first.
    source: audioRef ? "spoken_typed_by_student" : "typed",
    edited: false,
    updatedAt: now,
    deletedAt: null,
  };
  return { reflection, audioRecord };
}

// Returns a new student with the reflection first in the portfolio and its
// task, if any, marked done. A task for a project's next rung also claims that
// rung, for a parent to confirm.
export function addReflection(student, reflection) {
  const now = reflection.updatedAt ?? nowIso();
  const claim = claimFromReflection(student, reflection);
  return {
    ...student,
    profileEvents: claim ? [claim, ...student.profileEvents] : student.profileEvents,
    reflections: [reflection, ...student.reflections.filter((r) => r.id !== reflection.id)],
    tasks: student.tasks.map((t) =>
      reflection.taskId && t.id === reflection.taskId && t.status === "assigned"
        ? { ...t, status: "done", updatedAt: now }
        : t,
    ),
  };
}

// Keys of every recording a student's entries point to.
export function audioKeys(student) {
  return student.reflections.filter((r) => r.audioRef?.store === "idb").map((r) => r.audioRef.key);
}
