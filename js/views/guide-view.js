// Parent guide tab: this year first, everything else folded away.

import { flap, h, icon } from "../dom.js";
import {
  GUIDE_AI, GUIDE_ASKS, GUIDE_ASKS_REVIEWED, GUIDE_BEYOND, GUIDE_CHECKED, GUIDE_COMPETITIONS, GUIDE_COUNSELLOR, GUIDE_LEAD, GUIDE_MONEY,
  GUIDE_NOTE, GUIDE_YOU,
  GUIDE_REWARDS, GUIDE_STAND_OUT, GUIDE_YEARS,
} from "../../data/parent-guide.js";
import {
  SKILL_SOURCES, SKILLS, SKILLS_BEYOND, SKILLS_CREDIT, SKILLS_CREDIT_URL, SKILLS_INTRO,
} from "../../data/skills.js";
import { PROFILE_PARTS } from "../../data/profile.js";
import { currentSchoolYear, deriveBranch, startYearOfSchoolYear } from "../branch.js";
import { schoolYearLabel } from "../roadmap.js";
import { shown } from "../../data/pilot.js";
import { EXAM_MAP, EXAM_MAP_SOURCE } from "../../data/exams.js";

// Up to this school year, "How to help your child stand out" sits right under This year.
const STAND_OUT_FIRST_UNTIL = 9;

// Whether an entry applies to this student's countries and NS branch.
function applies(entry, student) {
  if (entry.ns && deriveBranch(student) !== "ns") return false;
  // A profile with no chosen countries sees all of them.
  return !entry.region || student.targetRegions.length === 0 || student.targetRegions.includes(entry.region);
}

function sourceLine(source) {
  if (!source) return null;
  return h(
    "div",
    { class: "row-meta" },
    source.checked
      ? h("span", { class: "tag tag-verified" }, `Checked ${source.date ?? GUIDE_CHECKED}`)
      : h("span", { class: "tag tag-unverified" }, "To check"),
    h("a", { href: source.url, target: "_blank", rel: "noopener noreferrer" }, source.label),
  );
}

const pairs = (rows) =>
  h("dl", { class: "answers" }, rows.map(([term, text]) => [h("dt", {}, term), h("dd", {}, text)]));

const list = (tag, rows) => h(tag, { class: "plain-list" }, rows.map((text) => h("li", {}, text)));

function yearBody(entry, student) {
  return pairs(entry.lines.filter((l) => applies(l, student)).map((l) => [l.who, l.text]));
}

function yearTitle(entry, student) {
  const start = startYearOfSchoolYear(student, entry.year);
  return [`Year ${entry.year}`, entry.focus, start === null ? entry.ages : schoolYearLabel(start)].join(" · ");
}

function cards(items, student) {
  return h(
    "div",
    { class: "row-grid" },
    items.filter((item) => applies(item, student)).map((item) =>
      h(
        "article",
        { class: "note" },
        h("h4", { class: "row-title" }, item.title),
        item.worth && h("p", { class: "mono" }, `Worth: ${item.worth}`),
        item.detail && h("p", { class: "row-detail" }, item.detail),
        item.lines && list("ul", item.lines),
        sourceLine(item.source),
      )),
  );
}

const partLabel = (key) => PROFILE_PARTS.find((p) => p.key === key)?.label ?? key;
const uniLines = (rows) => rows.map((u) => h("span", { class: "skills-uni" }, u.text));

// Skills Builder's names and meanings word for word (licence: no changes), then
// our own columns. Sources and their "Checked" or "To check" tags sit below.
function skillsTable() {
  const used = [...new Set([...SKILLS, ...SKILLS_BEYOND].flatMap((s) => s.universities.map((u) => u.source)))];
  const head = ["Skill", "What it means", "What universities call it", "What you might notice", "Feeds"];
  return h(
    "div",
    { class: "stack" },
    h("p", {}, SKILLS_INTRO),
    h(
      "div",
      { class: "skills-table", role: "table", "aria-label": "Skills and what universities call them" },
      h("div", { class: "skills-row skills-head", role: "row" }, head.map((t) => h("span", { role: "columnheader" }, t))),
      SKILLS.map((skill) =>
        h("div", { class: "skills-row", role: "row", "data-skill": skill.name },
          h("span", { role: "cell", class: "skills-name" }, h("span", { class: "skill-icon" }, icon(skill.icon)), skill.name),
          h("span", { role: "cell", class: "skills-means", "data-label": head[1] }, skill.means),
          h("span", { role: "cell", class: "skills-unis", "data-label": head[2] }, uniLines(skill.universities)),
          h("span", { role: "cell", "data-label": head[3] }, skill.notice),
          h("span", { role: "cell", class: "mono", "data-label": head[4] }, skill.parts.map(partLabel).join(", ")))),
    ),
    h("h4", { class: "row-title" }, "Also counted, not in the framework"),
    pairs(SKILLS_BEYOND.map((s) => [s.name, `${s.universities.map((u) => u.text).join("; ")}. Feeds: ${s.parts.map(partLabel).join(", ")}.`])),
    h("p", { class: "hint", "data-skills-credit": "" }, SKILLS_CREDIT, " ",
      h("a", { href: SKILLS_CREDIT_URL, target: "_blank", rel: "noopener noreferrer" }, "skillsbuilder.org/uf2")),
    h("h4", { class: "row-title" }, "Sources"),
    used.map((key) => sourceLine(SKILL_SOURCES[key])),
  );
}

// Counsellor questions from this school year on, merged by year.
function counsellorQuestions(student, current) {
  const byYear = new Map();
  for (const entry of GUIDE_COUNSELLOR.years.filter((e) => applies(e, student))) {
    if (current !== null && entry.year < current) continue;
    byYear.set(entry.year, [...(byYear.get(entry.year) ?? []), ...entry.questions]);
  }
  return h("div", { class: "stack" }, [...byYear].map(([year, questions]) => [
    h("h4", { class: "row-title" }, year === current ? `Year ${year} (this year)` : `Year ${year}`),
    list("ul", questions),
  ]));
}

// Which stage's lines come first: Year 8-9 when the school year is unknown.
export function askStage(current) {
  if (current === null || current <= 9) return "8-9";
  return current <= 11 ? "10-11" : "12-13";
}

// PRD J2: the five things almost every university asks for, academic results
// first, each with what to do at this child's stage first and its sources.
function asksFold(student, current, app) {
  const stage = askStage(current);
  const order = [stage, ...["8-9", "10-11", "12-13"].filter((s) => s !== stage)];
  return h("div", { class: "stack", "data-asks": "" },
    !GUIDE_ASKS_REVIEWED && h("span", { class: "tag tag-unverified", "data-draft": "" }, "Drafted by Claude · check first"),
    h("p", {}, GUIDE_ASKS.intro),
    GUIDE_ASKS.items.map((item) => h("article", { class: "note stack", "data-ask": item.key },
      h("h4", { class: "row-title" }, item.title),
      h("p", { class: "row-detail" }, item.what),
      h("dl", { class: "answers" }, order.map((s) => [
        h("dt", {}, s === stage ? `Year ${s} (now)` : `Year ${s}`),
        h("dd", { "data-stage": s }, item.stages[s]),
      ])),
      item.key === "results" && app && h("div", { class: "actions" },
        h("button", { type: "button", class: "btn", "data-open-results": "", onclick: () => app.openParent("planning", "results") },
          `Open ${student.nickname}'s results`)),
      item.sources.map(sourceLine))));
}

// PRD I4, first part (Q7): which exams and results feed which decision, this
// year's rows marked. Each row carries its PATHWAY_INFO status.
function examsFold(current) {
  return h("div", { class: "stack", "data-exams": "" },
    h("p", {}, "Which exams and results feed which decision, from Year 9 to Year 13. The timing follows one school's calendar; check yours."),
    h("div", { class: "row-grid" }, EXAM_MAP.map((row, i) => {
      const now = current !== null && row.years.includes(current);
      return h("article", { class: "note stack", "data-exam-row": String(i), "data-now": now ? "" : null },
        h("p", { class: "mono" }, now ? `${row.when} · this year` : row.when),
        h("h4", { class: "row-title" }, row.exam),
        h("p", {}, row.decides),
        h("div", { class: "row-meta" },
          row.status === "verified"
            ? h("span", { class: "tag tag-verified" }, "Checked")
            : h("span", { class: "tag tag-unverified" }, "To check"),
          row.note && h("span", { class: "hint" }, row.note)));
    })),
    h("p", { class: "hint" }, `Source: ${EXAM_MAP_SOURCE}.`));
}

export function parentGuide(student, { ui, app = null, today = new Date() }) {
  const current = currentSchoolYear(student, today);
  const now = GUIDE_YEARS.find((y) => y.year === current);
  const others = GUIDE_YEARS.filter((y) => y !== now);
  const fold = (key, title, ...children) => flap(ui.open, `${student.id}-guide-${key}`, title, ...children);
  const standOut = GUIDE_STAND_OUT;
  const standOutFold = fold(
    "stand-out",
    "How to help your child stand out",
    h("p", {}, standOut.intro),
    pairs(standOut.steps),
    standOut.inTheApp && h("p", { class: "hint", "data-in-the-app": "" }, standOut.inTheApp),
    h("h4", { class: "row-title" }, "Examples that are not apps"),
    pairs(standOut.examples),
    h("h4", { class: "row-title" }, "Your role"),
    list("ul", standOut.role),
    h("h4", { class: "row-title" }, "Three tests before saying yes"),
    list("ol", standOut.tests),
    sourceLine(standOut.source),
  );
  // In the early years the most useful part sits next to This year.
  const standOutFirst = current !== null && current <= STAND_OUT_FIRST_UNTIL;

  return h(
    "div",
    { class: "stack guide" },
    h("h2", { class: "section-title" }, "Parent guide"),
    h("p", { class: "explain" }, GUIDE_LEAD),
    now &&
      h(
        "section",
        { class: "card stack", "data-guide-now": String(now.year) },
        h("p", { class: "mono" }, "This year"),
        h("h3", { class: "subhead" }, yearTitle(now, student)),
        yearBody(now, student),
      ),
    standOutFirst && standOutFold,
    fold("asks", "What every university asks for", asksFold(student, current, app)),
    fold("exams", "Which exams decide what", examsFold(current)),
    h("h3", { class: "subhead" }, now ? "Other years" : "Year by year"),
    others.map((entry) => fold(`year-${entry.year}`, yearTitle(entry, student), yearBody(entry, student))),
    h("h3", { class: "subhead" }, "Get ahead"),
    fold("skills", "Skills universities look for", skillsTable()),
    !standOutFirst && standOutFold,
    fold("beyond", "Press, awards, endorsements and service",
      h("p", {}, GUIDE_BEYOND.intro), cards(GUIDE_BEYOND.items, student)),
    fold("competitions", "Competitions and awards from age 12",
      h("p", {}, GUIDE_COMPETITIONS.intro), cards(GUIDE_COMPETITIONS.items, student)),
    fold("rewards", "What each country rewards",
      h("p", {}, GUIDE_REWARDS.intro), cards(GUIDE_REWARDS.cards, student)),
    // Hidden with the Money planner during the pilot (data/pilot.js).
    shown("money") && fold("money", "Money", h("p", {}, GUIDE_MONEY.intro), cards(GUIDE_MONEY.items, student)),
    fold("ai", "AI and applications", h("p", {}, GUIDE_AI.intro), cards(GUIDE_AI.items, student)),
    fold("counsellor", "Questions for the school counsellor",
      h("p", {}, GUIDE_COUNSELLOR.intro), counsellorQuestions(student, current)),
    fold("you", "Looking after yourself",
      h("p", {}, GUIDE_YOU.intro), list("ul", GUIDE_YOU.lines), sourceLine(GUIDE_YOU.source)),
    h("p", { class: "hint" }, GUIDE_NOTE),
  );
}
