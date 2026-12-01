import { banner, h, section } from "../dom.js";
import { getSchool } from "../../data/schools/index.js";
import { roadmapSection } from "./roadmap-view.js";
import { profileForm } from "./profile-view.js";
import { backupPanel } from "./backup-view.js";
import { privacyPanel } from "./privacy-view.js";

export function parentView(app) {
  const { store, student, adding } = app;
  const parts = [];

  if (adding || !student) {
    const first = store.students().length === 0;
    parts.push(
      section(
        "00",
        first ? "Set up the first student" : "Add a student",
        profileForm(app.draft(), {
          isNew: true,
          onSave: app.saveStudent,
          onCancel: first ? null : app.cancelAdd,
        }),
      ),
    );
  } else {
    const school = getSchool(student.schoolId);
    parts.push(
      roadmapSection(student, { onSixthForm: app.setSixthForm }),
      section(
        "02",
        "Student profile",
        profileForm(student, {
          isNew: false,
          onSave: app.saveStudent,
          onRemove: () => app.removeStudent(student.id),
        }),
      ),
      section(
        "03",
        "Course balancer",
        school.optionLists === null &&
          banner(
            "info",
            `Subject option lists for ${school.id === "other" ? "this school" : school.name} have not been provided, so no subject checks are made.`,
          ),
      ),
    );
  }

  parts.push(
    section(student && !adding ? "04" : "01", "Backup and restore",
      backupPanel(store, { onImported: app.imported })),
    section(student && !adding ? "05" : "02", "Privacy and your data",
      privacyPanel({ onDeleteAll: app.deleteAll })),
  );
  return h("main", { class: "parent" }, parts);
}
