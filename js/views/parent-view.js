import { banner, h, tabs } from "../dom.js";
import { getSchool } from "../../data/schools/index.js";
import { roadmapSection } from "./roadmap-view.js";
import { profileForm } from "./profile-view.js";
import { backupPanel } from "./backup-view.js";
import { privacyPanel } from "./privacy-view.js";
import { universityPicker } from "./university-view.js";
import { parentTerm } from "./term-view.js";
import { parentGuide } from "./guide-view.js";

function block(title, ...children) {
  return h("section", { class: "stack" }, h("h2", { class: "section-title" }, title), children);
}

export function parentView(app) {
  const { store, student, adding, ui } = app;
  const backup = block("Backup and restore", backupPanel(store, { onImported: app.imported }));
  const privacy = block("Privacy and your data", privacyPanel({ onDeleteAll: app.deleteAll }));

  if (adding || !student) {
    const first = store.students().length === 0;
    return h(
      "main",
      { class: "parent split split-wide-first" },
      block(
        first ? "Set up the first student" : "Add a student",
        profileForm(app.draft(), {
          isNew: true,
          onSave: app.saveStudent,
          onCancel: first ? null : app.cancelAdd,
        }),
      ),
      h("div", { class: "stack" }, backup, privacy),
    );
  }

  const school = getSchool(student.schoolId);
  const chosen = student.universities.length + student.customUniversities.length;
  const profile = block(
    "Student profile",
    profileForm(student, {
      isNew: false,
      onSave: app.saveStudent,
      onRemove: () => app.removeStudent(student.id),
    }),
  );
  const balancer =
    school.optionLists === null &&
    block(
      "Course balancer",
      banner(
        "info",
        `Subject option lists for ${school.id === "other" ? "this school" : school.name} have not been provided, so no subject checks are made.`,
      ),
    );

  return h(
    "main",
    { class: "parent" },
    tabs(ui, "parent", [
      { key: "term", label: "This term", content: parentTerm(student, { ui, onSave: app.saveTerm }) },
      { key: "plan", label: "Plan", content: roadmapSection(student, { ui, onSixthForm: app.setSixthForm }) },
      { key: "guide", label: "Guide", content: parentGuide(student, { ui }) },
      {
        key: "universities",
        label: `Universities (${chosen})`,
        content: universityPicker(student, { ui, onSave: app.setUniversities }),
      },
      {
        key: "profile",
        label: "Profile",
        content: h("div", { class: "split split-wide-first" }, profile, balancer),
      },
      { key: "data", label: "Data", content: h("div", { class: "split" }, backup, privacy) },
    ]),
  );
}
