// Parts of the app hidden during the pilot (docs/AUDIT.md, 3 Dec 2026).
// Hidden, not deleted: their code, data and saved records stay as they are.
// Empty the set after the pilot to bring them all back.
//
// money     parent Plan → Money
// agree     "Do we agree?" in both views
// start     student More → Start now (Words, Maths, Reading practice)
// strength  the strength guess and its four-week guide

export const PILOT_HIDDEN = new Set(["money", "agree", "start", "strength"]);

export const shown = (key, hidden = PILOT_HIDDEN) => !hidden.has(key);
