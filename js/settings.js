// Device settings only. localStorage may be unavailable, so every call is
// guarded and the app keeps working with defaults.

const DEFAULTS = {
  mode: "parent", activeStudentId: null, wellbeingAskedAt: {}, parentSeenAt: {}, moneyPlan: null,
  // Pilot (docs/AUDIT.md): the parent's quick consent, the parent PIN (a salted
  // hash, js/lock.js) and whether the Home Screen tip was put away.
  consentAt: null, pinHash: null, pinSalt: null, pinSkippedAt: null, pinResetAt: null, homeTipDismissed: false,
  // Pilot measures (js/usage.js): days open per student and side, the parent's
  // note for the summary, and when a backup was last saved.
  openDays: {}, pilotNote: "", lastBackupAt: null,
  // The day the student tapped "Not now" on the wellbeing question, per student:
  // it stays away until the next day.
  wellbeingLaterOn: {},
  // When the parent opened the newest wellbeing answer from Home, per student.
  wellbeingSeenAt: {},
  // Pilot measure (js/usage.js LOOK_PAGES): days each look-ahead page was on screen.
  lookDays: {},
  // Work the child chose not to share with the parent, per student: ids of
  // submitted work (owner, 6 Dec 2026). Kept on the device, outside the saved
  // records, because the schema is frozen for the trial.
  privateWork: {},
  // "How was it?" taps per student: work id -> loved, okay or not_for_me (js/feelings.js).
  workFeelings: {},
};
const PAGE = /^[a-z-]{1,60}$/;
const DAY = /^\d{4}-\d{2}-\d{2}$/;
const dayList = (v) => (Array.isArray(v) ? v.filter((d) => typeof d === "string" && DAY.test(d)).slice(-400) : []);
const ID = /^[A-Za-z0-9_-]{1,80}$/;
const HEX = /^[0-9a-f]{16,128}$/;
const isDate = (v) => typeof v === "string" && !Number.isNaN(Date.parse(v));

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
    // When the parent last marked the student's activity (or the wellbeing answer) as seen, per student.
    for (const name of ["parentSeenAt", "wellbeingSeenAt"]) {
      if (stored[name] && typeof stored[name] === "object") {
        values[name] = Object.fromEntries(
          Object.entries(stored[name]).filter(([id, at]) => ID.test(id) && isDate(at)),
        );
      }
    }
    // Money planner assumptions; checked again where they are used (js/money.js).
    if (stored.moneyPlan && typeof stored.moneyPlan === "object") values.moneyPlan = stored.moneyPlan;
    if (stored.openDays && typeof stored.openDays === "object") {
      values.openDays = Object.fromEntries(
        Object.entries(stored.openDays)
          .filter(([id, sides]) => ID.test(id) && sides && typeof sides === "object")
          .map(([id, sides]) => [id, { student: dayList(sides.student), parent: dayList(sides.parent) }]),
      );
    }
    if (stored.lookDays && typeof stored.lookDays === "object") {
      values.lookDays = Object.fromEntries(
        Object.entries(stored.lookDays)
          .filter(([id, pages]) => ID.test(id) && pages && typeof pages === "object")
          .map(([id, pages]) => [id, Object.fromEntries(
            Object.entries(pages).filter(([page]) => PAGE.test(page)).map(([page, days]) => [page, dayList(days)]))]),
      );
    }
    if (stored.privateWork && typeof stored.privateWork === "object") {
      values.privateWork = Object.fromEntries(
        Object.entries(stored.privateWork)
          .filter(([id, ids]) => ID.test(id) && Array.isArray(ids))
          .map(([id, ids]) => [id, ids.filter((x) => typeof x === "string" && ID.test(x)).slice(-500)]),
      );
    }
    if (stored.workFeelings && typeof stored.workFeelings === "object") {
      values.workFeelings = Object.fromEntries(
        Object.entries(stored.workFeelings)
          .filter(([id, taps]) => ID.test(id) && taps && typeof taps === "object")
          .map(([id, taps]) => [id, Object.fromEntries(Object.entries(taps)
            .filter(([work, key]) => ID.test(work) && ["loved", "okay", "not_for_me"].includes(key)).slice(-500))]),
      );
    }
    if (stored.wellbeingLaterOn && typeof stored.wellbeingLaterOn === "object") {
      values.wellbeingLaterOn = Object.fromEntries(
        Object.entries(stored.wellbeingLaterOn).filter(([id, day]) => ID.test(id) && typeof day === "string" && DAY.test(day)),
      );
    }
    if (typeof stored.pilotNote === "string") values.pilotNote = stored.pilotNote.slice(0, 2000);
    for (const name of ["consentAt", "pinSkippedAt", "pinResetAt", "lastBackupAt"]) {
      if (isDate(stored[name])) values[name] = stored[name];
    }
    // A PIN counts only with both parts; otherwise there is no PIN.
    if (HEX.test(stored.pinHash ?? "") && HEX.test(stored.pinSalt ?? "")) {
      values.pinHash = stored.pinHash;
      values.pinSalt = stored.pinSalt;
    }
    if (stored.homeTipDismissed === true) values.homeTipDismissed = true;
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
