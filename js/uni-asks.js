// PRD J3: the same rows for every university, each with a source, a checked
// date and a status, and a side-by-side compare of the chosen ones. Pure
// helpers over app/data/universities.js; nothing here guesses a missing fact.

import { ASK_ROWS, UNIVERSITY_CHECKED } from "../data/universities.js";

export const NOT_CHECKED = "Not checked yet";
export const NO_CUT_OFF = "No published cut-off";

// One university's rows in ASK_ROWS order. A row the data leaves out says
// "Not checked yet" with status "unchecked". A row takes the university's start
// page, checked date and status unless it names its own.
export function askRows(u) {
  return ASK_ROWS.map(({ key, label }) => {
    const row = u.asks?.[key];
    return {
      key,
      label,
      need: row?.need ?? null,
      text: row?.text ?? NOT_CHECKED,
      cutOff: row?.cutOff === "none" ? NO_CUT_OFF : null,
      source: row?.source ?? u.url,
      checked: row?.checked ?? UNIVERSITY_CHECKED,
      status: row ? (row.status ?? u.status) : "unchecked",
    };
  });
}

// "What you need" on a university card: the rows that say something.
export const needLines = (u) =>
  askRows(u).filter((r) => r.status !== "unchecked")
    .map((r) => `${r.label}: ${r.text}${r.cutOff ? ` ${r.cutOff}.` : ""}`);

const nameList = (names) => (names.length < 3 ? names.join(" and ") : `${names.slice(0, -1).join(", ")} and ${names.at(-1)}`);

// Side by side: one row per ASK_ROWS entry, one cell per university. A row is
// marked when the universities' short labels differ (tests "required" against
// "some courses", say); rows without labels, or with one university, never are.
// Each marked row also gets a sentence: "Tests: required at MIT; some courses at UCL."
export function compareUniversities(list) {
  const rows = ASK_ROWS.map(({ key, label }) => {
    const cells = list.map((u) => askRows(u).find((r) => r.key === key));
    const groups = new Map();
    cells.forEach((c, i) => {
      if (c.need) groups.set(c.need, [...(groups.get(c.need) ?? []), list[i].name]);
    });
    const differs = groups.size > 1;
    return {
      key, label, cells, differs,
      summary: differs ? `${label}: ${[...groups].map(([need, names]) => `${need} at ${nameList(names)}`).join("; ")}.` : null,
    };
  });
  return { universities: list, rows };
}
