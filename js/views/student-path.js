// "Your path": the student's own, shorter view of the roadmap.
import { flap, h, icon } from "../dom.js";
import { buildRoadmap } from "../roadmap.js";
import { buildFocus, whenText } from "../focus.js";
import { yearPath } from "./year-path.js";
import { canSeeUniversities, UNIVERSITY_WORDS } from "../branch.js";

function statusTag(row) {
  return row.status === "verified"
    ? h("span", { class: "tag tag-verified" }, "Verified")
    : h("span", { class: "tag tag-unverified" }, "Unverified");
}

function decisionCard({ row, kind, student: words }) {
  return h(
    "article",
    { class: "decision", "data-item": row.id },
    h(
      "div",
      { class: "decision-head" },
      h("span", { class: "decision-icon" }, icon(kind)),
      h(
        "div",
        {},
        h("span", { class: "mono" }, `${kind === "decide" ? "You choose" : "Coming up"} · ${row.timing}`),
        h("h4", { class: "decision-title" }, words.heading),
      ),
    ),
    h("p", { class: "explain" }, words.what),
    words.why && h("p", { class: "explain" }, h("strong", {}, "Why it matters: "), words.why),
    words.unchecked &&
      h("p", { class: "row-meta" },
        h("span", { class: "tag tag-unverified" }, "Unverified"),
        h("span", { class: "hint" }, words.unchecked)),
    words.questions.length > 0 && h("p", { class: "hint" }, "Think about:"),
    words.questions.length > 0 && h("ol", { class: "questions" }, words.questions.map((q) => h("li", {}, q))),
    h("div", { class: "row-meta" }, statusTag(row)),
  );
}

// The exploring years link back to what the child is making now.
function exploringLine(year, openProject) {
  if (year.phase.id !== "explore" || !openProject) return null;
  return h("div", { class: "actions", "data-exploring": "" },
    h("p", {}, "What you are making now is the exploring."),
    h("button", { type: "button", class: "btn", onclick: openProject }, "Go to my project"));
}

function emptyYear(year, openProject) {
  if (year.phase.id !== "explore" || !openProject) return h("p", { class: "calm" }, "Nothing to decide this year.");
  return h("div", { class: "empty-line", "data-exploring": "" },
    h("p", {}, "Nothing to decide this year. What you are making now is the exploring."),
    h("button", { type: "button", class: "btn btn-primary", onclick: openProject }, "Go to my project"));
}

function yearPanel(year, { currentYear, openKeys, studentId, openProject }) {
  const when = whenText(year.key, currentYear);
  return h(
    "div",
    { class: `year-panel phase-${year.phase.id}`, "data-year": String(year.key) },
    h(
      "div",
      { class: "year-banner" },
      icon(year.phase.id),
      h(
        "div",
        {},
        h("h3", { class: "year-title" }, year.title),
        h("p", { class: "mono" }, [year.calendar, when].filter(Boolean).join(" · ")),
      ),
    ),
    year.phase.student && h("p", { class: "big-answer phase-line" }, year.phase.student),
    // Rule C2: an empty year is one calm line with its one action, no box.
    year.decisions.length === 0
      ? emptyYear(year, openProject)
      : [exploringLine(year, openProject), h("div", { class: "decisions" }, year.decisions.map(decisionCard))],
    year.others.length > 0 &&
      flap(
        openKeys,
        `you-${studentId}-${year.key}`,
        `Also this year (${year.others.length})`,
        h("div", { class: "row-grid" }, year.others.map((row) =>
          h(
            "div",
            { class: "row", "data-item": row.id },
            h("span", { class: "mono row-when" }, row.timing),
            h("span", { class: "row-title" }, row.title),
            h("p", { class: "row-detail" }, row.detail),
            h("div", { class: "row-meta" }, statusTag(row)),
          ),
        )),
      ),
  );
}

// PRD J1: before the year the parent set, the child's path leaves out every
// decision and row whose title is about universities or admissions, and drops
// the sentences that mention them from the rest (so "Pick your (I)GCSE
// subjects" stays, without "Universities look at these results").
const aboutUnis = (text) => typeof text === "string" && UNIVERSITY_WORDS.test(text);
const scrubText = (text) => (typeof text === "string"
  ? text.split(/(?<=[.?!])\s+/).filter((s) => !aboutUnis(s)).join(" ")
  : text);

function withoutUniversities(focus) {
  const keepDecision = (d) => !aboutUnis(d.row.title) && !aboutUnis(d.student?.heading) && !aboutUnis(d.short);
  const scrubDecision = (d) => ({
    ...d,
    row: { ...d.row, detail: scrubText(d.row.detail) },
    student: {
      ...d.student,
      what: scrubText(d.student.what),
      why: scrubText(d.student.why),
      unchecked: scrubText(d.student.unchecked),
      questions: (d.student.questions ?? []).filter((q) => !aboutUnis(q)),
    },
  });
  const years = focus.years.map((y) => ({
    ...y,
    decisions: y.decisions.filter(keepDecision).map(scrubDecision),
    others: y.others.filter((r) => !aboutUnis(r.title)).map((r) => ({ ...r, detail: scrubText(r.detail) })),
  }));
  const keep = new Map(years.map((y) => [y.key, y]));
  return { ...focus, years, upcoming: focus.upcoming.map((y) => keep.get(y.key)).filter((y) => y.decisions.length > 0) };
}

export function studentPath(student, ui, openStudent = null) {
  const roadmap = buildRoadmap(student);
  const built = buildFocus(roadmap);
  const focus = canSeeUniversities(student) ? built : withoutUniversities(built);
  const context = {
    currentYear: roadmap.currentYear, openKeys: ui.open, studentId: student.id,
    openProject: openStudent && (() => openStudent("project")),
  };
  const panels = focus.years.map((year) => yearPanel(year, context));
  const key = `you-${student.id}`;
  const next = h("div", { class: "next" });
  const path = yearPath(focus.years, panels, {
    nowLabel: "You",
    onSelect: (year) => {
      ui.years.set(key, year);
      // Points to the following year with something to think about.
      const index = focus.years.findIndex((y) => y.key === year);
      const following = focus.upcoming.find((y) => focus.years.indexOf(y) > index);
      next.replaceChildren(
        ...(following
          ? [h(
              "button",
              { type: "button", class: "btn btn-primary next-button", onclick: () => path.choose(following.key) },
              `Next up: ${following.title}, ${following.decisions.map((d) => d.short).join(", ")} →`,
            )]
          : []),
      );
    },
  });

  // Opens on the year the student is in.
  const current = focus.years.find((y) => y.isCurrent)?.key;
  const saved = ui.years.get(key);
  path.choose(focus.years.some((y) => y.key === saved) ? saved : (current ?? focus.startYear));

  return h(
    "section",
    { class: "stack" },
    h("h2", { class: "section-title" }, "Your path"),
    h("p", { class: "hint" }, "Tap a year to look ahead."),
    path.element,
    panels,
    next,
  );
}
