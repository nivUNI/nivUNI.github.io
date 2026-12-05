// The family's university wish list: parents choose or add, the student sees why and how.
import { banner, field, flap, h, select } from "../dom.js";
import { UNIVERSITIES, UNIVERSITY_CHECKED, UNIVERSITY_CYCLE } from "../../data/universities.js";
import { canSeeUniversities, currentSchoolYear } from "../branch.js";
import { CUSTOM_COUNTRIES, newId, SCHOOL_YEARS } from "../schema.js";
import { logoFor } from "../logos.js";
import { compareUniversities, needLines } from "../uni-asks.js";

const EXPLORING_UNTIL = 10;

const COUNTRIES = [
  { id: "US", name: "United States", tone: "us" },
  { id: "UK", name: "United Kingdom", tone: "uk" },
  { id: "Singapore", name: "Singapore", tone: "sg" },
  { id: "Switzerland", name: "Switzerland", tone: "ch" },
];
const countryOf = (u) => COUNTRIES.find((c) => c.id === u.country) ?? COUNTRIES[0];

// A parent's own entry, shaped like a listed university. Never "verified".
const asUniversity = (c) => {
  const lines = (text) => text.split("\n").map((s) => s.trim()).filter(Boolean);
  return {
    ...c,
    status: "family",
    need: lines(c.need),
    look: lines(c.look),
    standOut: lines(c.standOut),
  };
};

export function chosenUniversities(student) {
  return [
    ...UNIVERSITIES.filter((u) => student.universities.includes(u.id)),
    ...student.customUniversities.map(asUniversity),
  ];
}

const isExploring = (student) => {
  const year = currentSchoolYear(student, new Date());
  return year === null || year <= EXPLORING_UNTIL;
};

// Short letters for the coloured badge, such as MIT, UCL or IC.
function monogram(name) {
  const words = name.split(/\s+/).filter((w) => /^[A-Z]/.test(w));
  if (words[0] && /^[A-Z]{2,4}$/.test(words[0])) return words[0];
  const initials = words.map((w) => w[0]).join("").slice(0, 3);
  return initials.length > 1 ? initials : name.slice(0, 3);
}

// The university's name is always written beside this, so the image is decorative.
// Also used by the six parts (record-view.js); `letters` overrides the monogram.
export function badge(u) {
  const logo = logoFor(u.id);
  return logo
    ? h("span", { class: "uni-logo", "aria-hidden": "true" }, h("img", { src: logo, alt: "" }))
    : h("span", { class: "uni-badge", "aria-hidden": "true" }, u.letters ?? monogram(u.name));
}

function part(title, items, family) {
  let empty = "Not yet checked on the university's own pages.";
  if (family) empty = "Nothing added yet.";
  return h(
    "div",
    { class: "uni-part" },
    h("h4", { class: "row-title" }, title),
    items.length
      ? h("ul", { class: "plain-list" }, items.map((text) => h("li", {}, text)))
      : h("p", { class: "hint" }, empty),
  );
}

// The three parts in the usual order, or, for a student still exploring, what
// the university looks for first and the grades, tests and deadlines folded.
function cardParts(u, family, exploring) {
  const need = part("What you need", family ? u.need : needLines(u), family);
  const look = part("What they look for", u.look, family);
  const standOut = part("How to stand out", u.standOut, family);
  if (!exploring) return [need, look, standOut];
  return [look, standOut,
    h("details", { class: "uni-later", "data-later": "" },
      h("summary", {}, "Grades, tests and deadlines (for later)"), need)];
}

function universityCard(u, openKeys, keyPrefix, { exploring = false } = {}) {
  const family = u.status === "family";
  const title = h("span", { class: "uni-title" }, badge(u), h("span", {}, u.name));
  let status = h("span", { class: "tag tag-unverified" }, "Unverified");
  if (u.status === "verified") {
    status = h("span", { class: "tag tag-verified" }, `Verified ${UNIVERSITY_CHECKED}`);
  }
  return h(
    "div",
    { class: `uni tone-${countryOf(u).tone}`, "data-university": u.id },
    flap(
      openKeys,
      `${keyPrefix}-${u.id}`,
      title,
      h(
        "div",
        { class: "row-meta" },
        status,
        h("span", { class: "mono" },
          family ? `${u.country} · Added by your family` : `${u.country} · ${UNIVERSITY_CYCLE}`),
      ),
      h("div", { class: "uni-parts" }, cardParts(u, family, exploring)),
    ),
  );
}

export function studentUniversities(student, { ui, openStudent }) {
  const chosen = chosenUniversities(student);
  if (!chosen.length) return null;
  const exploring = isExploring(student);
  return h(
    "section",
    { class: "stack" },
    h("h2", { class: "section-title" }, exploring ? "Universities you are exploring" : "Your universities"),
    h(
      "p",
      { class: "hint" },
      "Tap one to see what it looks for. These are today's rules. They differ by course and will change before you apply.",
    ),
    h("div", { class: "uni-list" },
      chosen.map((u) => universityCard(u, ui.open, `you-uni-${student.id}`, { exploring }))),
    // The bridge back to the child's own work: the six parts are what these ask for.
    h("div", { class: "card stack", "data-uni-bridge": "" },
      h("p", {}, "Your six parts show what your own work adds up to, with quotes from universities' own pages."),
      h("div", { class: "actions" },
        h("button", { type: "button", class: "btn", onclick: () => openStudent("project") }, "See my six parts"))),
  );
}

function addForm(onAdd) {
  const name = h("input", { id: "u-name", class: "control", type: "text", maxlength: "100", autocomplete: "off" });
  const country = select("u-country", "US", CUSTOM_COUNTRIES.map((c) => [c, countryOf({ country: c }).name]));
  const url = h("input", { id: "u-url", class: "control", type: "url", maxlength: "300", placeholder: "https://" });
  const notes = [
    ["need", "u-need", "What it needs"],
    ["look", "u-look", "What it looks for"],
    ["standOut", "u-standout", "How to stand out"],
  ].map(([key, id, label]) => ({
    key,
    label,
    box: h("textarea", { id, class: "control", rows: "3", maxlength: "1000" }),
  }));
  const problem = h("div", { role: "alert" });

  function submit(event) {
    event.preventDefault();
    const title = name.value.trim();
    const link = url.value.trim();
    const fail = (message, control) => {
      problem.replaceChildren(banner("error", message));
      control.focus();
    };
    if (!title) return fail("Enter the university's name.", name);
    if (link && !/^https:\/\/\S+$/.test(link)) {
      return fail("The web address must start with https:// and have no spaces.", url);
    }
    const entry = { id: newId("custom"), name: title, country: country.value, url: link };
    for (const note of notes) entry[note.key] = note.box.value.trim();
    return onAdd(entry, (message) => fail(message, name));
  }

  return h(
    "form",
    { class: "form", onsubmit: submit, novalidate: "novalidate" },
    h("div", { class: "form-grid" },
      field("University name", name),
      field("Country", country),
      field("Admissions web page (optional)", url)),
    h("p", { class: "hint" },
      "Optional notes, one point per line. Your child sees them marked Unverified, so copy from the university's own pages."),
    h("div", { class: "form-grid" }, notes.map((n) => field(n.label, n.box))),
    problem,
    h("div", { class: "actions" },
      h("button", { type: "submit", class: "btn btn-primary" }, "Add university")),
  );
}

// PRD J1: "Show universities to my child from Year ...". Default Year 10. Until
// then university names, rankings and requirements stay on the parent's screens.
function showFromSetting(student, onSave) {
  const years = SCHOOL_YEARS.filter((y) => y >= 8);
  const pick = select("show-unis-from", String(student.showUnisFrom ?? 10),
    years.map((y) => [String(y), `Year ${y}${y === 10 ? " (suggested)" : ""}`]));
  pick.addEventListener("change", () => onSave({ showUnisFrom: Number(pick.value) }));
  const now = currentSchoolYear(student, new Date());
  return h("section", { class: "card stack", "data-show-unis": "" },
    field(`Show universities to ${student.nickname} from`, pick,
      "Before then, university names, rankings and requirements stay on your screens only. " +
      `${student.nickname} still sees what their project builds and the six parts.`),
    h("p", { class: "hint", role: "status" }, canSeeUniversities(student)
      ? `${student.nickname} sees universities now.`
      : now === null
        ? `Set ${student.nickname}'s school year in Settings; until then universities stay hidden from them.`
        : `${student.nickname} is in Year ${now}, so they don't see universities yet.`));
}

// PRD J3: the chosen listed universities side by side, the same rows for each,
// every cell with its status and source, and the rows where they differ named.
function compareView(student, ui) {
  const listed = UNIVERSITIES.filter((u) => student.universities.includes(u.id));
  if (listed.length < 2) return null;
  const { universities, rows } = compareUniversities(listed);
  const differences = rows.filter((r) => r.differs).map((r) => r.summary);
  const statusTag = (c) => {
    if (c.status === "verified") return h("span", { class: "tag tag-verified" }, `Checked ${c.checked}`);
    return h("span", { class: "tag tag-unverified" }, c.status === "unchecked" ? "Not checked" : "To check");
  };
  return flap(ui.open, `compare-unis-${student.id}`, `Compare side by side (${listed.length})`,
    h("div", { class: "stack", "data-compare": "" },
      h("p", { class: "hint" },
        "The same rows for each. Nothing here is a guess: a row nobody has checked says so. Requirements differ by course and change every year."),
      differences.length > 0 && h("div", { class: "stack", "data-differences": "" },
        h("h4", { class: "row-title" }, "Where they differ"),
        h("ul", { class: "plain-list" }, differences.map((text) => h("li", {}, text)))),
      h("div", { class: "results-wrap" },
        h("table", { class: "results-table compare-table", "data-compare-table": "" },
          h("thead", {}, h("tr", {},
            h("th", { scope: "col" }, "Asks for"),
            universities.map((u) => h("th", { scope: "col" }, u.name)))),
          h("tbody", {}, rows.map((r) => h("tr", { "data-row": r.key, "data-differs": r.differs ? "" : null },
            h("th", { scope: "row" }, r.label, r.differs && h("span", { class: "tag tag-current" }, "Differs")),
            r.cells.map((c) => h("td", { "data-status": c.status },
              c.need && h("span", { class: "mono" }, c.need),
              h("span", { class: c.status === "unchecked" ? "hint" : null }, c.text),
              c.cutOff && h("span", { class: "hint", "data-cut-off": "" }, c.cutOff),
              h("span", { class: "compare-meta" }, statusTag(c), " ",
                h("a", { href: c.source, target: "_blank", rel: "noopener noreferrer" }, "Source"))))))))),
      student.customUniversities.length > 0 &&
        h("p", { class: "hint" }, "Universities your family added aren't compared: their notes are in your own words.")));
}

export function universityPicker(student, { ui, onSave }) {
  const boxes = [];
  const count = h("span", { class: "mono", "aria-live": "polite" });
  const ticked = () => boxes.filter((b) => b.checked).map((b) => b.value);
  const recount = () => {
    count.textContent = `${ticked().length + student.customUniversities.length} selected`;
  };
  // Every save carries the current ticks, so adding or removing loses nothing.
  const save = (customUniversities = student.customUniversities) =>
    onSave({ universities: ticked(), customUniversities });

  const option = (u) => {
    const box = h("input", {
      type: "checkbox", value: u.id, name: "university",
      checked: student.universities.includes(u.id),
      onchange: recount,
    });
    boxes.push(box);
    return h(
      "label",
      { class: "pick" },
      badge(u),
      h("span", { class: "pick-text" },
        h("span", { class: "pick-name" }, u.name),
        h("span", { class: "pick-tags" },
          u.qsRank && h("span", { class: "rank" }, `QS ${u.qsRank}`),
          u.status !== "verified" && h("span", { class: "tag tag-unverified" }, "Unverified"))),
      box,
    );
  };
  const order = (u) => (u.qsRank ? parseInt(u.qsRank, 10) : 100);
  const groups = COUNTRIES.map((c) => {
    const list = UNIVERSITIES.filter((u) => u.country === c.id).sort((a, b) => order(a) - order(b));
    return h(
      "fieldset",
      { class: `country tone-${c.tone}` },
      h("legend", { class: "country-name" }, c.name),
      h("div", { class: "pick-grid" }, list.map(option)),
    );
  });

  const own = student.customUniversities.map((c) => {
    const area = h("div", {});
    const ask = () =>
      area.replaceChildren(
        banner("error",
          h("p", {}, `Remove ${c.name} and its notes?`),
          h("div", { class: "actions" },
            h("button", {
              type: "button", class: "btn btn-danger",
              onclick: () => save(student.customUniversities.filter((x) => x.id !== c.id)),
            }, "Yes, remove it"),
            h("button", { type: "button", class: "btn", onclick: () => area.replaceChildren() }, "Keep it"))),
      );
    return h(
      "li",
      { class: `own tone-${countryOf(c).tone}` },
      badge(c),
      h("span", { class: "pick-text" },
        h("span", { class: "pick-name" }, c.name),
        h("span", { class: "mono" }, c.country)),
      h("button", { type: "button", class: "btn", "aria-label": `Remove ${c.name}`, onclick: ask }, "Remove"),
      area,
    );
  });

  function add(entry, reject) {
    const known = [...UNIVERSITIES, ...student.customUniversities].map((u) => u.name.toLowerCase());
    if (known.includes(entry.name.toLowerCase())) return reject("That university is already listed.");
    ui.open.delete("add-university");
    return save([...student.customUniversities, entry]);
  }

  recount();
  const chosen = chosenUniversities(student);
  const childSees = canSeeUniversities(student);
  return h(
    "div",
    { class: "uni-layout" },
    h(
      "div",
      { class: "stack" },
      showFromSetting(student, onSave),
      h(
        "p",
        {},
        isExploring(student)
          ? `Exploring (up to Year ${EXPLORING_UNTIL}): pick any that interest your family. Nothing is decided, and you can change this at any time.`
          : "Shortlist: you can still change it.",
        childSees
          ? ` ${student.nickname} sees a summary of each on the Student screen.`
          : ` For now this list is yours only: ${student.nickname} doesn't see it.`,
      ),
      // The save bar stays in view while the list is on screen, and no further.
      h("div", { class: "stack" },
        groups,
        h("div", { class: "save-bar" },
          count,
          h("button", { type: "button", class: "btn btn-primary", onclick: () => save() }, "Save universities"))),
      h("p", { class: "hint" },
        "QS 2027 ranks come from search results and are unverified. A rank does not show whether a university suits your child."),
    ),
    h(
      "aside",
      { class: "stack uni-side" },
      h("h3", { class: "subhead" }, "Your choices"),
      chosen.length === 0 && h("p", { class: "calm" }, "Tick universities and save to see their summaries here."),
      chosen.map((u) =>
        h("div", {},
          universityCard(u, ui.open, `parent-uni-${student.id}`),
          u.url &&
            h("a", { class: "official", href: u.url, target: "_blank", rel: "noopener noreferrer" },
              `${u.name} web page ↗`))),
      compareView(student, ui),
      own.length > 0 &&
        h("div", { class: "stack" },
          h("h3", { class: "subhead" }, "Added by your family"),
          h("ul", { class: "own-list" }, own)),
      flap(ui.open, "add-university", "Add a university in the US or UK", addForm(add)),
    ),
  );
}
