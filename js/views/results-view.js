// Parent, Plan → Results (docs/PRD.md I1, K1): a short typed grid per term,
// subject, grade and an optional line in the parent's words, with an optional
// outside measure per subject. The one home of results; parent only.

import { banner, draftTag, field, h } from "../dom.js";
import { createReport, reportsFor, sizeText } from "../reports.js";
import { blankRow, defaultTermName, resultsTable, resultTerms, saveTermResults, startingRows } from "../results.js";
import { nextSteps } from "../next-steps.js";
import { NEXT_STEPS_REVIEWED } from "../../data/next-steps.js";
import { OPPORTUNITIES } from "../../data/guidance.js";
import packData from "../../data/packs.js";
import { isAllowed, setPackChoice } from "../menu.js";
import { chooseOpportunity, currentOpportunity } from "../noticed.js";
import { SUBJECT_GROUPS, standardSubject } from "../../data/subjects.js";
import { progressBySubject } from "../progress.js";

// Kept per student, so switching child never carries a half-typed grid across.
const resultsState = (ui, id) => ((ui.results ??= {})[id] ??= { term: null, rows: null });

function input(id, value, props = {}) {
  return h("input", { id, class: "control", type: "text", value: value ?? "", autocomplete: "off", ...props });
}

const OTHER = "__other";

// The subject from the standard list (data/subjects.js), so a subject keeps one
// name across terms. "Other subject" opens a box to type one not in the list.
// A saved subject not in the list opens as Other, with its text kept.
function subjectPicker(row, id) {
  const known = standardSubject(row.subject);
  if (known) row.subject = known;
  row.subjectTyped ??= Boolean(row.subject) && !known;
  return field("Subject", h("select", {
    id: id("subject-pick"), class: "control", "data-field": "subjectPick",
    value: row.subjectTyped ? OTHER : row.subject,
    onchange: (e) => {
      const typed = e.target.value === OTHER;
      row.subjectTyped = typed;
      row.subject = typed ? "" : e.target.value;
      const box = document.getElementById(id("subject"));
      box.value = "";
      box.closest("[data-other-subject]").hidden = !typed;
      if (typed) box.focus();
    },
  },
  h("option", { value: "" }, "Choose a subject"),
  SUBJECT_GROUPS.map((g) => h("optgroup", { label: g.group }, g.subjects.map((s) => h("option", { value: s }, s)))),
  h("option", { value: OTHER }, "Other subject (type it)")));
}

function otherSubject(row, id) {
  const box = field("Subject name", input(id("subject"), row.subjectTyped ? row.subject : "", {
    "data-field": "subject", maxlength: "120",
    oninput: (e) => { row.subject = e.target.value; },
  }));
  box.setAttribute("data-other-subject", "");
  box.hidden = !row.subjectTyped;
  return box;
}

// One subject: subject and grade side by side, then the parent's line, then the
// outside measure folded (K1).
function rowEditor(row, i, onRemove) {
  const id = (name) => `result-${i}-${name}`;
  const bind = (name) => ({ oninput: (e) => { row[name] = e.target.value; } });
  const hasOther = Boolean(row.otherWhat || row.otherResult || row.otherDate);
  return h("fieldset", { class: "stack result-row", "data-result-row": i },
    h("legend", { class: "sr-only" }, `Subject ${i + 1}`),
    h("div", { class: "result-pair" },
      subjectPicker(row, id),
      field("Grade or level", input(id("grade"), row.grade, { ...bind("grade"), "data-field": "grade", maxlength: "40", placeholder: "78%, A* or 7" }))),
    otherSubject(row, id),
    field("In your words (optional)", input(id("note"), row.note, { ...bind("note"), "data-field": "note", placeholder: "For example, the teacher's main point" })),
    h("details", { class: "part-why", open: hasOther || null },
      h("summary", {}, "Other measure (optional)"),
      h("div", { class: "stack" },
        field("What it was", input(id("other-what"), row.otherWhat, { ...bind("otherWhat"), "data-field": "otherWhat", placeholder: "A school test, a competition, a teacher's comment" })),
        h("div", { class: "result-pair" },
          field("Result", input(id("other-result"), row.otherResult, { ...bind("otherResult"), "data-field": "otherResult", maxlength: "40" })),
          field("Date", h("input", {
            id: id("other-date"), class: "control", type: "date", "data-field": "otherDate",
            value: row.otherDate ? row.otherDate.slice(0, 10) : "",
            oninput: (e) => { row.otherDate = e.target.value ? new Date(`${e.target.value}T00:00:00Z`).toISOString() : null; },
          }))))),
    h("button", { type: "button", class: "btn btn-quiet-ink", "data-remove-row": i, onclick: onRemove }, "Remove this subject"));
}

// The grid for one term. Rows live in ui state until Save, so typing never redraws.
function termEditor(student, app) {
  const state = resultsState(app.ui, student.id);
  const terms = resultTerms(student);
  state.term ??= terms[0] ?? defaultTermName();
  state.rows ??= startingRows(student, state.term);
  if (state.rows.length === 0) state.rows.push(blankRow());
  const redraw = () => app.redraw();
  const termInput = input("results-term", state.term, {
    "data-field": "term", maxlength: "60",
    // Only a different name reloads the grid, so a second change event (on blur) keeps what was typed.
    onchange: (e) => {
      const name = e.target.value.trim();
      if (!name || name === state.term) return;
      state.term = name;
      // A term with saved results opens them; a new name keeps the draft being typed.
      // Rows already saved under another term start fresh, so saving never moves
      // that term's grades to the new name.
      if (resultTerms(student).includes(name) || state.rows.some((r) => r.id)) {
        state.rows = startingRows(student, name);
        redraw();
      }
    },
  });
  const save = (e) => {
    e.preventDefault();
    // The term input never empties state.term, so saving cannot fail on the name.
    const results = saveTermResults(student, state.term || defaultTermName(), state.rows);
    state.rows = null;
    app.saveTerm({ results });
  };
  return h("form", { class: "card stack", "data-results-form": "", onsubmit: save },
    h("div", { class: "stack" },
      field("Term", termInput, "Type your school's name for it, or keep the month."),
      terms.length > 0 && h("div", { class: "chip-row", role: "group", "aria-label": "Terms with results" },
        terms.map((t) => h("button", {
          type: "button", class: "chip", "data-term": t, "aria-pressed": String(t === state.term),
          onclick: () => { state.term = t; state.rows = startingRows(student, t); redraw(); },
        }, t)),
        !terms.includes(defaultTermName()) && h("button", {
          type: "button", class: "chip", "data-term-new": "",
          onclick: () => { state.term = defaultTermName(); state.rows = startingRows(student, state.term); redraw(); },
        }, `New: ${defaultTermName()}`))),
    state.rows.map((row, i) => rowEditor(row, i, () => { state.rows.splice(i, 1); redraw(); })),
    h("div", { class: "actions" },
      h("button", { type: "button", class: "btn", "data-add-row": "", onclick: () => { state.rows.push(blankRow()); redraw(); } }, "Add a subject"),
      h("button", { type: "submit", class: "btn btn-primary" }, "Save results")));
}

// Progress by subject (small multiples): one card per subject, each on its own
// scale, terms shared across cards so they line up. Words are listed, not drawn.
const SVG = "http://www.w3.org/2000/svg";
function s(tag, attrs = {}, ...children) {
  const el = document.createElementNS(SVG, tag);
  for (const [k, v] of Object.entries(attrs)) if (v !== null && v !== undefined) el.setAttribute(k, String(v));
  for (const c of children.flat(Infinity)) if (c !== null && c !== undefined && c !== false) el.append(c);
  return el;
}
const shortTerm = (t) => (t.length > 10 ? `${t.slice(0, 9)}…` : t);

function progressChart(p) {
  const W = 320, H = 150, L = 40, R = 44, T = 12, B = 28;
  const x = (term) => {
    const i = p.terms.indexOf(term);
    return p.terms.length === 1 ? (L + W - R) / 2 : L + (i * (W - L - R)) / (p.terms.length - 1);
  };
  const y = (v) => T + ((p.axis.max - v) * (H - T - B)) / (p.axis.max - p.axis.min);
  const labelled = p.terms.length <= 4 ? p.terms : [p.terms[0], p.terms[p.terms.length - 1]];
  const last = p.points[p.points.length - 1];
  const summary = p.points.map((pt) => `${pt.grade} in ${pt.term}`).join(", ");
  return s("svg", { viewBox: `0 0 ${W} ${H}`, class: "progress-chart", role: "img", "aria-label": `${p.subject}: ${summary}` },
    p.axis.ticks.map(([v, label]) => [
      s("line", { x1: L, x2: W - R, y1: y(v), y2: y(v), class: "chart-grid" }),
      s("text", { x: L - 8, y: y(v) + 4, "text-anchor": "end", class: "chart-tick" }, label),
    ]),
    labelled.map((t) => s("text", { x: x(t), y: H - 8, "text-anchor": p.terms.length === 1 ? "middle" : t === p.terms[0] ? "start" : t === p.terms[p.terms.length - 1] ? "end" : "middle", class: "chart-tick" }, shortTerm(t))),
    p.points.length > 1 && s("polyline", { points: p.points.map((pt) => `${x(pt.term)},${y(pt.value)}`).join(" "), class: "chart-line" }),
    p.points.map((pt) => s("g", { class: "chart-point" },
      s("circle", { cx: x(pt.term), cy: y(pt.value), r: 5, class: "chart-dot" }),
      s("circle", { cx: x(pt.term), cy: y(pt.value), r: 14, class: "chart-hit" }, s("title", {}, `${pt.term}: ${pt.grade}`)))),
    s("text", { x: x(last.term) + 10, y: y(last.value) + 4, class: "chart-value" }, last.grade));
}

const CHANGE = { up: "up from", down: "down from", same: "same as" };
function progressSection(student) {
  const list = progressBySubject(student);
  if (list.length === 0) return null;
  return h("section", { class: "stack", "data-progress": "" },
    h("h3", { class: "subhead" }, "Progress by subject"),
    h("p", { class: "hint" }, `Each subject on its own scale, term by term. ${student.nickname} compared with ${student.nickname} only. Grades in words are listed, not drawn.`),
    h("div", { class: "progress-grid" }, list.map((p) => {
      const last = p.points[p.points.length - 1] ?? p.unplotted[p.unplotted.length - 1];
      const prev = p.points[p.points.length - 2];
      return h("article", { class: "card stack progress-card", "data-progress-subject": p.subject },
        h("h4", { class: "row-title" }, p.subject),
        last && h("p", { class: "progress-latest", "data-change": p.change ?? "" },
          h("strong", {}, last.grade), ` in ${last.term}`,
          p.change && h("span", { class: "hint" }, ` · ${CHANGE[p.change]} ${prev.grade}`)),
        p.axis && progressChart(p),
        p.points.length === 1 && h("p", { class: "hint" }, "One term so far. The line starts with the next term."),
        p.unplotted.length > 0 && h("p", { class: "hint", "data-unplotted": "" },
          `${p.axis ? "Not on the line" : "In words, so no line"}: ${p.unplotted.map((u) => `${u.grade} (${u.term})`).join(", ")}`));
    })));
}

// Subject by term, to see a trend. Outside measures show under the grade.
function trendTable(student) {
  const { terms, rows } = resultsTable(student);
  if (rows.length === 0) return null;
  return h("div", { class: "results-wrap" },
    h("table", { class: "results-table", "data-results-table": "" },
      h("thead", {}, h("tr", {}, h("th", { scope: "col" }, "Subject"), terms.map((t) => h("th", { scope: "col" }, t)))),
      h("tbody", {}, rows.map((r) => h("tr", {},
        h("th", { scope: "row" }, r.subject),
        r.cells.map((c) => h("td", {},
          c ? [c.grade || "–", c.otherResult && h("span", { class: "hint result-other" }, `${c.otherWhat || "Other"}: ${c.otherResult}`)] : "–")))))));
}

// PRD I3: one or two next steps from the latest term, as steps, never a verdict.
// A pack step is pushed through the menu (B1); a lift step through "worth
// growing", which the parent then shares as usual.
function nextStepsCard(student, app) {
  const { compared, steps } = nextSteps(student);
  if (!compared) return null;
  const packStep = (step) => {
    const pack = packData.packs.find((p) => p.id === step.pack);
    if (!pack) return null;
    if (isAllowed(student, pack.id)) return h("p", { class: "hint" }, `${pack.name} is already allowed, so ${student.nickname} can pick it.`);
    return h("button", {
      type: "button", class: "btn", "data-push-pack": pack.id,
      onclick: () => {
        const next = setPackChoice(student, pack.id, "allowed");
        app.saveTerm({ packChoices: next.packChoices, projects: next.projects });
      },
    }, `Allow ${pack.name}`);
  };
  const growStep = (step) => {
    const growth = OPPORTUNITIES.find((o) => o.key === step.grow);
    if (!growth) return null;
    const chosen = currentOpportunity(student)?.key === growth.key;
    return [
      h("p", {}, `A next step: make "${growth.label}" worth growing next. Its first step: ${growth.step}`),
      chosen
        ? h("p", { class: "hint" }, `Already worth growing next. Share it with ${student.nickname} on Home when you're ready.`)
        : h("button", {
          type: "button", class: "btn", "data-push-grow": growth.key,
          onclick: () => app.saveTerm({ opportunities: chooseOpportunity(student, growth.key) }),
        }, "Make it worth growing next"),
    ];
  };
  return h("section", { class: "card stack", "data-next-steps": "" },
    h("h3", { class: "subhead" }, "What to do next"),
    !NEXT_STEPS_REVIEWED && draftTag(),
    h("p", { class: "hint" }, `From ${compared.term} only, comparing ${student.nickname}'s subjects with each other, never with anyone else. You decide whether anything reaches ${student.nickname}.`),
    steps.length === 0 && h("p", {}, "No next step for these subjects yet."),
    steps.map((step) => h("article", { class: "note stack", "data-step-side": step.side, "data-family": step.family },
      h("h4", { class: "row-title" }, step.side === "stretch" ? `Going well: ${step.subject}` : `Could use a lift: ${step.subject}`),
      step.text && h("p", {}, `A next step: ${step.text}`),
      step.source && h("p", { class: "row-meta" },
        !step.source.checked && h("span", { class: "tag tag-unverified" }, "To check"),
        h("a", { href: step.source.url, target: "_blank", rel: "noopener noreferrer" }, step.source.label)),
      step.pack && packStep(step),
      step.grow && growStep(step))));
}

// PRD I2: the report itself, optional. The app says where it stays before the
// parent picks a file. A report imported from a backup has no file here.
function reportsBlock(student, app, term) {
  const list = reportsFor(student);
  const problem = h("div", { role: "alert" });
  const picker = h("input", {
    id: "report-file", class: "control", type: "file", accept: "application/pdf,image/*", "data-report-file": "",
    onchange: (e) => {
      const file = e.target.files?.[0];
      if (!file) return;
      let report;
      try {
        report = createReport(file, term);
      } catch (err) {
        problem.replaceChildren(banner("error", err.message));
        e.target.value = "";
        return;
      }
      app.saveReport(report, file, "Report attached. It stays on this device.");
    },
  });
  const open = async (r, area) => {
    const value = await app.getReportFile(r.fileKey);
    if (!value) {
      area.replaceChildren(banner("error", "This file isn't on this device. Reports are not part of Backup, so attach it again here."));
      return;
    }
    const url = URL.createObjectURL(value.data);
    window.open(url, "_blank", "noopener");
    setTimeout(() => URL.revokeObjectURL(url), 60000);
  };
  return h("details", { class: "flap", "data-reports": "", open: app.ui.open.has(`${student.id}-reports`) ? "open" : null,
    ontoggle: (e) => { if (e.target.open) app.ui.open.add(`${student.id}-reports`); else app.ui.open.delete(`${student.id}-reports`); } },
    h("summary", {}, `Attach the report (optional)${list.length ? ` (${list.length})` : ""}`),
    h("div", { class: "stack" },
      h("p", { class: "hint", "data-report-privacy": "" },
        `The report stays on this device only. It is not part of Backup, it is never sent anywhere (not to AI), and ${student.nickname} never sees it. ` +
        "It shows your child's full name and school, so remove it when you no longer need it."),
      field(`Report for ${term}`, picker),
      problem,
      list.length > 0 && h("ul", { class: "plain-list", "data-report-list": "" }, list.map((r) => {
        const area = h("div", {});
        return h("li", { class: "stack", "data-report": r.id },
          h("span", {}, h("strong", {}, r.fileName), " ", h("span", { class: "hint" }, `${r.term || "No term"} · ${sizeText(r.bytes)}`)),
          h("div", { class: "actions" },
            h("button", { type: "button", class: "btn", onclick: () => open(r, area) }, "Open"),
            h("button", { type: "button", class: "btn btn-quiet-ink", "data-remove-report": r.id, onclick: () => app.removeReport(r.id) }, "Remove")),
          area);
      }))));
}

export function resultsPanel(student, app) {
  return h("section", { class: "stack", "data-results": "" },
    h("h2", { class: "section-title" }, "Results"),
    h("p", {}, `Each term, type ${student.nickname}'s results: the subject, the grade or level, and one line in your own words if you like. ` +
      "No full report needed; any school's grading works."),
    h("p", { class: "hint" }, `Only you see this. It stays on this device and is part of Backup. ${student.nickname} never sees it.`),
    termEditor(student, app),
    reportsBlock(student, app, resultsState(app.ui, student.id).term ?? defaultTermName()),
    h("p", { class: "hint", "data-k1-note": "" }, "Grades alone can look better than they are. Add a test or teacher comment if you have one."),
    progressSection(student),
    trendTable(student) && h("details", { class: "flap", "data-results-table-flap": "" },
      h("summary", {}, "See every grade as a table"), trendTable(student)),
    nextStepsCard(student, app));
}
