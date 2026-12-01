// Guardrail settings for the parent view. These are the family's own working
// rules, not admissions facts, and can be edited here.

export default {
  // The parent's share of time on a task should stay at or below this.
  parentEffortLimit: 0.3,
  // The effort share is worked out over this many recent days.
  effortWindowDays: 28,
  // The wellbeing question comes back after this many days (about one term).
  wellbeingIntervalDays: 84,
};
