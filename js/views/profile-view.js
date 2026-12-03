import { banner, field, h, select } from "../dom.js";
import { REGIONS, SCHOOL_YEARS } from "../schema.js";
import { academicYearStart, currentSchoolYear } from "../branch.js";
import { SCHOOLS } from "../../data/schools/index.js";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August",
  "September", "October", "November", "December"];

// student: the record being edited, or a fresh one for a new profile.
export function profileForm(student, { isNew, onSave, onCancel, onRemove }) {
  const today = new Date();
  const [birthYear, birthMonth] = student.birthMonth ? student.birthMonth.split("-") : ["", ""];
  const current = currentSchoolYear(student, today);
  const shownYear = SCHOOL_YEARS.includes(current) ? String(current) : "";

  const nickname = h("input", {
    id: "p-nickname", class: "control", type: "text", maxlength: "40",
    value: student.nickname, required: true, autocomplete: "off",
  });
  const sex = select("p-sex", student.sex, [["", "Not set"], ["female", "Female"], ["male", "Male"]]);
  const residency = select("p-residency", student.residency, [
    ["", "Not set"],
    ["citizen_or_PR", "Singapore citizen or PR"],
    ["other", "Neither"],
  ]);
  const month = select("p-birth-month", birthMonth, [
    ["", "Month"],
    ...MONTHS.map((m, i) => [String(i + 1).padStart(2, "0"), m]),
  ]);
  const thisYear = today.getFullYear();
  const years = Array.from({ length: 20 }, (_, i) => String(thisYear - 5 - i));
  if (birthYear && !years.includes(birthYear)) years.push(birthYear);
  const year = select("p-birth-year", birthYear, [["", "Year"], ...years.map((y) => [y, y])], {
    "aria-label": "Birth year",
  });
  const school = select("p-school", student.schoolId, SCHOOLS.map((s) => [s.id, s.name]));
  const schoolName = h("input", {
    id: "p-school-name", class: "control", type: "text", maxlength: "200", value: student.schoolName,
  });
  const schoolNameField = field("School name (optional)", schoolName);
  const syncSchool = () => { schoolNameField.hidden = school.value !== "other"; };
  school.addEventListener("change", syncSchool);
  syncSchool();
  const schoolYear = select("p-school-year", shownYear, [
    ["", "Not set"],
    ...SCHOOL_YEARS.map((y) => [String(y), `Year ${y}`]),
  ]);
  // Pilot: the ideas are written for Years 8 and 9 (docs/AUDIT.md).
  const yearNote = h("p", { class: "hint", "data-note": "pilot-years" },
    "During the trial, the ideas to make are written for Years 8 and 9.");
  const syncYearNote = () => { yearNote.hidden = ["", "8", "9"].includes(schoolYear.value); };
  schoolYear.addEventListener("change", syncYearNote);
  syncYearNote();
  const sixthForm = select("p-sixth-form", student.pathway.sixthForm, [
    ["", "Undecided"], ["IB", "IB Diploma"], ["ALevel", "A Levels"],
  ]);
  const regions = REGIONS.map((region) =>
    h(
      "label",
      { class: "check" },
      h("input", {
        type: "checkbox", name: "region", value: region,
        checked: student.targetRegions.includes(region),
      }),
      h("span", {}, region === "SG" ? "Singapore" : region),
    ),
  );

  const problem = h("div", { role: "alert" });

  async function submit(event) {
    event.preventDefault();
    const name = nickname.value.trim();
    problem.replaceChildren();
    if (!name) {
      problem.append(banner("error", "Enter a first name or nickname."));
      nickname.focus();
      return;
    }
    if (Boolean(month.value) !== Boolean(year.value)) {
      problem.append(banner("error", "Choose both a birth month and a birth year, or neither."));
      month.focus();
      return;
    }
    const next = {
      ...student,
      nickname: name,
      sex: sex.value || null,
      residency: residency.value || null,
      birthMonth: month.value ? `${year.value}-${month.value}` : null,
      schoolId: school.value,
      schoolName: school.value === "other" ? schoolName.value.trim() : "",
      pathway: { sixthForm: sixthForm.value || null },
      targetRegions: regions
        .map((label) => label.querySelector("input"))
        .filter((box) => box.checked)
        .map((box) => box.value),
    };
    // The stored year changes only when the parent picks a different one.
    if (schoolYear.value !== shownYear) {
      next.schoolYear = schoolYear.value ? Number(schoolYear.value) : null;
      next.schoolYearSetFor = schoolYear.value ? academicYearStart(today) : null;
    }
    await onSave(next);
  }

  const removeArea = h("div", { class: "confirm-area" });
  function askRemove() {
    removeArea.replaceChildren(
      banner(
        "error",
        h("p", {}, `Remove ${student.nickname} and all of their entries from this device? This cannot be undone.`),
        h(
          "div",
          { class: "actions" },
          h("button", { type: "button", class: "btn btn-danger", onclick: onRemove }, "Yes, remove"),
          h("button", { type: "button", class: "btn", onclick: () => removeArea.replaceChildren() }, "Keep"),
        ),
      ),
    );
  }

  return h(
    "form",
    { class: "card form", onsubmit: submit, novalidate: "novalidate" },
    h(
      "div",
      { class: "form-grid" },
      field("First name or nickname", nickname, "No surname, ID number or photo."),
      field("Gender", sex),
      field("Residency in Singapore", residency, "Gender and residency decide whether National Service applies."),
      h(
        "div",
        { class: "field" },
        h("label", { class: "field-label", for: "p-birth-month" }, "Birth month"),
        h("div", { class: "pair" }, month, year),
      ),
      field("School", school),
      schoolNameField,
      h("div", {}, field("School year now", schoolYear), yearNote),
      field("Sixth Form plan", sixthForm),
      h(
        "fieldset",
        { class: "field" },
        h("legend", { class: "field-label" }, "Target university regions"),
        h("div", { class: "checks" }, regions),
      ),
    ),
    problem,
    h(
      "div",
      { class: "actions" },
      h("button", { type: "submit", class: "btn btn-primary" }, isNew ? "Add student" : "Save profile"),
      onCancel && h("button", { type: "button", class: "btn", onclick: onCancel }, "Cancel"),
      !isNew && h("button", { type: "button", class: "btn btn-quiet", onclick: askRemove }, "Remove student"),
    ),
    removeArea,
  );
}
