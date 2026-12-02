// Device settings only. localStorage may be unavailable, so every call is
// guarded and the app keeps working with defaults.

const DEFAULTS = { mode: "parent", activeStudentId: null, wellbeingAskedAt: {}, parentSeenAt: {}, moneyPlan: null };
const ID = /^[A-Za-z0-9_-]{1,80}$/;

export function createSettings(prefix) {
  const key = `${prefix}.settings`;
  let values = { ...DEFAULTS };
  try {
    const stored = JSON.parse(localStorage.getItem(key) ?? "{}");
    if (stored.mode === "student" || stored.mode === "parent") values.mode = stored.mode;
    if (typeof stored.activeStudentId === "string") values.activeStudentId = stored.activeStudentId;
    // When the parent last asked for the wellbeing question again, per student.
    if (stored.wellbeingAskedAt && typeof stored.wellbeingAskedAt === "object") {
      values.wellbeingAskedAt = Object.fromEntries(
        Object.entries(stored.wellbeingAskedAt).filter(
          ([id, at]) => ID.test(id) && typeof at === "string" && !Number.isNaN(Date.parse(at)),
        ),
      );
    }
    // When the parent last marked the student's activity as seen, per student.
    if (stored.parentSeenAt && typeof stored.parentSeenAt === "object") {
      values.parentSeenAt = Object.fromEntries(
        Object.entries(stored.parentSeenAt).filter(
          ([id, at]) => ID.test(id) && typeof at === "string" && !Number.isNaN(Date.parse(at)),
        ),
      );
    }
    // Money planner assumptions; checked again where they are used (js/money.js).
    if (stored.moneyPlan && typeof stored.moneyPlan === "object") values.moneyPlan = stored.moneyPlan;
  } catch {
    values = { ...DEFAULTS };
  }

  return {
    get: (name) => values[name],
    set(name, value) {
      values[name] = value;
      try {
        localStorage.setItem(key, JSON.stringify(values));
      } catch {
        // The choice still applies until the app is closed.
      }
    },
    clear() {
      values = { ...DEFAULTS };
      try {
        for (const k of Object.keys(localStorage)) {
          if (k.startsWith(`${prefix}.`)) localStorage.removeItem(k);
        }
      } catch {
        // Nothing stored means nothing to remove.
      }
    },
  };
}
