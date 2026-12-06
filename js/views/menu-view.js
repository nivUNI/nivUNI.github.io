// Parent, Child tab: "What can show up" (docs/PRD.md B1, C1). The one home of
// the menu: each pack Allowed, Not now or Hidden, with a card saying what it
// builds before the parent decides. The 4-card first questions (A1, card 4)
// show the same control. Nothing here is shown to the student.

import { choiceGrid, flap, h, icon } from "../dom.js";
import { PROFILE_PARTS } from "../../data/profile.js";
import { skillByKey } from "../../data/skills.js";
import { allowAll, CHOICE_LABELS, menuPacks, setPackChoice } from "../menu.js";
import { matchPacks } from "../matcher.js";
import { hasParentAnswers, parentPackData } from "../film.js";
import { INTEREST_PROMPTS } from "../../data/guidance.js";
import { setAnswer, tagsFor } from "../interests.js";
import { EXAMPLE_STATUS_LABELS, PACK_EXAMPLES } from "../../data/examples.js";

const DRAFT_LABEL = "Drafted by Claude · check first";
const DRAFT_SHORT = "Claude draft";
const partOf = (key) => PROFILE_PARTS.find((p) => p.key === key);

// Opens Plan → Guide on the skill's row in the skills table (PRD K5: each C1
// skill links to its row).
function skillLink(student, app, key) {
  const skill = skillByKey(key);
  if (!skill) return null;
  const face = [h("span", { class: "skill-icon" }, icon(skill.icon)), h("span", {}, skill.name)];
  if (!app) return h("span", { class: "skill-chip" }, face);
  return h("button", {
    type: "button", class: "skill-chip", "data-skill-link": key,
    onclick: () => {
      app.ui.open.add(`${student.id}-guide-skills`);
      app.openParent("planning", "guide");
      requestAnimationFrame(() => document.querySelector(`[data-skill="${skill.name}"]`)?.scrollIntoView({ block: "center" }));
    },
  }, face);
}

// PRD C2: one real, sourced example of someone who did this, or an honest
// line that there is none yet.
function packExample(pack) {
  const ex = PACK_EXAMPLES[pack.id];
  if (!ex) return h("p", { class: "hint", "data-pack-example": "none" }, "A real example: none sourced yet. We add one only from a university's own pages.");
  return h("div", { class: "stack", "data-pack-example": pack.id },
    h("div", { class: "row-meta" },
      h("span", { class: "mono" }, `A real example · ${EXAMPLE_STATUS_LABELS[ex.status]}`),
      !ex.checked && h("span", { class: "tag tag-unverified" }, "To check")),
    h("strong", {}, ex.title),
    h("p", {}, ex.summary),
    ex.why && h("p", { class: "hint" }, ex.why),
    h("p", { class: "example-source" }, "Source: ", h("a", { href: ex.url, target: "_blank", rel: "noopener noreferrer" }, ex.source)));
}

// One fact on the value card: an icon, a short label and the pack's own words.
function fact(name, label, body) {
  return h("div", { class: "value-fact" },
    h("span", { class: "value-fact-icon" }, icon(name)),
    h("div", {}, h("span", { class: "value-label" }, label), body));
}

// PRD C1: skills it builds, what it can prove, what it isn't, time, cost and
// safety. Laid out to scan: skill tiles with icons, the parts as pills, then
// small fact tiles; the example and the framework credit go last, in small type.
export function valueCard(student, pack, app = null) {
  const v = pack.value;
  if (!v) return h("p", { class: "hint" }, "No value card for this pack yet.");
  const safety = (pack.safetyRules?.length ? pack.safetyRules : pack.guardrails ?? []).slice(0, 2);
  return h("div", { class: "value-card", "data-value": pack.id },
    h("section", { class: "value-block" },
      h("h5", { class: "value-label" }, "Skills it builds"),
      h("div", { class: "skill-grid" }, v.skills.map((key) => skillLink(student, app, key)))),
    h("section", { class: "value-block" },
      h("h5", { class: "value-label" }, "What it can prove"),
      h("div", { class: "chip-row" }, v.proves.map((key) => {
        const part = partOf(key);
        return h("span", { class: "proof-pill" }, part?.icon && h("span", { "aria-hidden": "true" }, part.icon), part?.label ?? key);
      }))),
    h("div", { class: "value-facts" },
      fact("clock", "Time", h("p", {}, v.time)),
      fact("cost", "Cost", h("p", {}, v.cost)),
      safety.length > 0 && fact("shield", "Safety", h("ul", { class: "plain-list" }, safety.map((rule) => h("li", {}, rule)))),
      fact("not", "What it isn't", h("p", {}, v.isnt))),
    h("div", { class: "value-foot" },
      packExample(pack),
      h("p", { class: "hint" }, "Skill names from the Skills Builder Universal Framework 2.0. Tap one to see what it means and what universities call it.")));
}

// The folded value card's bar (UI pass, 6 Dec 2026): "What it builds", a small
// draft tag, then a one-line preview (the skill icons, time and cost in a few
// words) so a parent can compare packs without opening each one.
function valuePeek(pack) {
  const v = pack.value;
  const skills = (v?.skills ?? []).map(skillByKey).filter(Boolean);
  const [time, cost] = v?.glance ?? [];
  return h("span", { class: "value-peek" },
    h("span", { class: "value-peek-head" },
      h("span", { class: "value-peek-title" }, "What it builds"),
      v && !v.reviewed && h("span", { class: "tag tag-unverified", "data-draft": "", title: DRAFT_LABEL, "aria-label": DRAFT_LABEL }, DRAFT_SHORT)),
    skills.length > 0 && h("span", { class: "value-peek-line" },
      h("span", { class: "peek-icons", role: "img", "aria-label": skills.map((sk) => sk.name).join(", ") },
        skills.map((sk) => h("span", { class: "skill-icon" }, icon(sk.icon)))),
      time && h("span", { class: "peek-fact" }, icon("clock"), time),
      cost && h("span", { class: "peek-fact" }, icon("cost"), cost)));
}

// Packs whose tags fit the parent's answers, Hidden ones left out, for the
// "Fits your answers" tag. Not now packs keep the tag, so the parent sees what
// they are holding back (PRD §8 Q2).
function fitting(student) {
  if (!hasParentAnswers(student)) return new Set();
  const result = matchPacks(student, parentPackData(undefined, student));
  if (!result || result.kind === "fallback") return new Set();
  return new Set([result.packId, ...(result.combined?.packIds ?? []), ...result.shelf.map((s) => s.packId)]);
}

// One row per pack: its name, what it is, the three choices and its value card.
// onChange receives the whole student after the change.
export function menuControl(student, onChange, { app = null, open = new Set(), compact = false } = {}) {
  const fits = fitting(student);
  const rows = menuPacks(student).map(({ pack, choice, reviewed }) => {
    const buttons = Object.entries(CHOICE_LABELS).map(([key, label]) => h("button", {
      type: "button", class: "toggle", "data-choice": key, "aria-pressed": String(choice === key),
      onclick: () => onChange(setPackChoice(student, pack.id, key)),
    }, label));
    const tags = [
      fits.has(pack.id) && h("span", { class: "tag tag-current", "data-fits": "" }, "Fits your answers"),
      choice === "not_now" && fits.has(pack.id) && h("span", { class: "tag", "data-not-now": "" }, "You set this to Not now"),
      !reviewed && h("span", { class: "tag tag-unverified", "data-unreviewed": "" }, "Still being checked"),
    ].filter(Boolean);
    return h("article", { class: `menu-row is-${choice}`, "data-menu-pack": pack.id, "data-choice": choice },
      h("div", { class: "menu-head" },
        h("div", { class: "part-title" },
          h("h4", { class: "subhead" }, pack.name),
          h("span", { class: "hint" }, pack.promise)),
        h("div", { class: "toggle-group segmented", role: "group", "aria-label": `${pack.name}: who sees it` }, buttons)),
      tags.length > 0 && h("div", { class: "row-tags" }, tags),
      !reviewed && choice === "allowed" && h("p", { class: "hint" },
        `${student.nickname} sees this once the app team has checked it.`),
      compact
        ? h("details", { class: "flap" }, h("summary", {}, valuePeek(pack)), h("div", { class: "flap-body" }, valueCard(student, pack, app)))
        : flap(open, `menu-value-${pack.id}`, valuePeek(pack), valueCard(student, pack, app)));
  });
  return h("div", { class: "stack menu-list" },
    h("div", { class: "actions" },
      h("button", { type: "button", class: "btn", "data-allow-all": "", onclick: () => onChange(allowAll(student)) },
        "Show everything")),
    rows);
}

// "Who are they happy to show their work to?" Moved out of the first questions
// (PRD A1); its home is here, next to the menu. Needs you asks for it once a
// project is going. One pick: the widest circle the parent is happy with.
export function shareControl(student, app) {
  const q = INTEREST_PROMPTS.find((p) => p.key === "share");
  const now = tagsFor(student, "share");
  return h("section", { class: "stack", "data-share": "" },
    h("h4", { class: "subhead" }, q.label),
    h("p", { class: "hint" }, `Only you see this. Steps that show work to someone say who to show it to; competitions and showcases wait until you widen it. Nothing goes outside the family without your yes.`),
    h("div", { class: choiceGrid(q.options.length), role: "group", "aria-label": q.label }, q.options.map((o) => h("button", {
      type: "button", class: "toggle", "data-tag": o.tag, "aria-pressed": String(now.includes(o.tag)),
      onclick: () => app.saveTerm({ interests: setAnswer(student, "share", now.includes(o.tag) ? [] : [o.tag], "parent") }),
    }, o.label))));
}

// The Child tab section: folded, with a count in its title.
export function menuSection(student, app) {
  const all = menuPacks(student);
  const allowed = all.filter((p) => p.choice === "allowed").length;
  return flap(app.ui.open, "parent-menu", `What can show up (${allowed} of ${all.length} allowed)`,
    h("div", { class: "stack", "data-menu": "" },
      h("p", {}, `You choose which ideas can show up for ${student.nickname}; ${student.nickname} chooses from them. ` +
        "A theme is a way to try things, not a career: each one says what it builds."),
      h("ul", { class: "plain-list hint" },
        h("li", {}, `Allowed: ${student.nickname} can see it, once the app team has checked it.`),
        h("li", {}, `Not now: ${student.nickname} doesn't see it. You still do, so you can change your mind.`),
        h("li", {}, "Hidden: nobody sees it in suggestions.")),
      h("p", { class: "hint" }, `${student.nickname} sees one line saying you choose which ideas show up, but never what you have set to Not now or Hidden. ` +
        "Changing a choice never deletes a project; one already going is paused, and Home asks you to talk about it."),
      menuControl(student, (next) => app.saveTerm({ packChoices: next.packChoices, projects: next.projects }), { app, open: app.ui.open }),
      shareControl(student, app)));
}
