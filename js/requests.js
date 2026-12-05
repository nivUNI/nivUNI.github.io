// PRD B3: the child's "I'd like to try..." and the parent's answer (Allow, Not
// now, Talk). Pure helpers; nothing here touches storage. A request is a few
// words, typed or picked; it never names a pack, so the child's list never
// shows what the parent has set to Not now or Hidden (PRD B2).

import { live } from "./entries.js";
import { newId, nowIso } from "./schema.js";

export const MAX_REQUEST = 120;

export function createRequest(text, now = nowIso()) {
  const words = String(text ?? "").trim().replace(/\s+/g, " ").slice(0, MAX_REQUEST);
  if (!words) throw new Error("Type or pick what you'd like to try.");
  return { id: newId("req"), date: now, text: words, packId: null, answer: null, answeredAt: null };
}

// Newest first (upsertEntry keeps the list in that order).
export const requests = (student) => live(student.themeRequests);
export const openRequests = (student) => requests(student).filter((r) => !r.answer);

export function answerRequest(request, answer, now = nowIso()) {
  if (!["allowed", "not_now", "talk"].includes(answer)) throw new Error("Unknown answer.");
  return { ...request, answer, answeredAt: now };
}
