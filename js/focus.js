// Splits the roadmap into decisions to show up front and everything else.

import { DECISIONS, PHASES } from "../data/decisions.js";
import { AFTER_SCHOOL } from "./roadmap.js";

const byItem = new Map(DECISIONS.map((d) => [d.item, d]));

export function phaseOf(key) {
  if (key === AFTER_SCHOOL) return { id: "after", label: "After school" };
  return PHASES.find((p) => key >= p.from && key <= p.to) ?? PHASES.at(-1);
}

export function whenText(year, currentYear) {
  if (currentYear === null || year === AFTER_SCHOOL) return "";
  const gap = year - currentYear;
  if (gap < 0) return "Year has passed";
  if (gap === 0) return "This school year";
  if (gap === 1) return "Next school year";
  return `In ${gap} school years`;
}

export function buildFocus(roadmap) {
  const { currentYear } = roadmap;
  const years = roadmap.groups.map((group) => ({
    ...group,
    phase: phaseOf(group.key),
    decisions: group.rows
      .filter((row) => byItem.has(row.id))
      .map((row) => ({ ...byItem.get(row.id), row })),
    others: group.rows.filter((row) => !byItem.has(row.id)),
  }));

  const upcoming = years.filter(
    (y) => y.decisions.length > 0 && (currentYear === null || y.key >= currentYear),
  );
  // The year opened first: the nearest one with something to act on.
  const startYear =
    upcoming[0]?.key ?? years.find((y) => y.isCurrent)?.key ?? years.at(-1).key;

  return { years, startYear, upcoming };
}
