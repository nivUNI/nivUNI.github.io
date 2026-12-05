// Parts of the app hidden during the pilot (docs/AUDIT.md, 3 Dec 2026).
// Hidden, not deleted: their code, data and saved records stay as they are.
// Empty the set after the pilot to bring them all back.
//
// money     parent Plan → Money
// agree     "Do we agree?" in both views
// start     student More → Start now (Words, Maths, Reading practice)
// childQuestions  the child's own starter questions and the side-by-side view
//           (PRD A1 MVP, 5 Dec 2026: only the parent answers; PRD A3 brings them back)
// strength  the strength guess and its four-week guide (shown again from
//           4 Dec 2026: the strengths step is part of the pilot, docs/DIRECTION.md)

export const PILOT_HIDDEN = new Set(["money", "agree", "start", "childQuestions"]);

export const shown = (key, hidden = PILOT_HIDDEN) => !hidden.has(key);

// A feedback form for pilot families (for example a Google Form), opened in a
// new tab from More → Pilot. null: no link is shown, and families share the
// summary and their note instead.
export const FEEDBACK_URL = null;

// The parent's Home reminds them to back up when the last backup is older than this.
export const BACKUP_REMINDER_DAYS = 14;

// During the trial the "anything you want to stop doing?" question comes back
// every week, as docs/TRIAL_PROTOCOL.md's wellbeing guard needs. null after the
// pilot: it then comes back once a term (data/guardrails.js).
export const PILOT_WELLBEING_DAYS = 7;
