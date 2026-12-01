// Device settings only. localStorage may be unavailable, so every call is
// guarded and the app keeps working with defaults.

const DEFAULTS = { mode: "parent", activeStudentId: null };

export function createSettings(prefix) {
  const key = `${prefix}.settings`;
  let values = { ...DEFAULTS };
  try {
    const stored = JSON.parse(localStorage.getItem(key) ?? "{}");
    if (stored.mode === "student" || stored.mode === "parent") values.mode = stored.mode;
    if (typeof stored.activeStudentId === "string") values.activeStudentId = stored.activeStudentId;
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
