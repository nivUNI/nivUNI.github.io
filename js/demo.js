// Sample profiles, loaded only when the address includes ?demo=1. Demo data
// lives in its own database and never mixes with real records.

import { createStudent } from "./schema.js";
import { academicYearStart } from "./branch.js";

export async function seedDemo(store) {
  if (store.students().length) return;
  const setFor = academicYearStart(new Date());
  const birthMonth = `${setFor - 12}-03`;
  const samples = [
    { nickname: "Demo A", sex: "female", residency: "citizen_or_PR" },
    { nickname: "Demo B", sex: "male", residency: "citizen_or_PR" },
    { nickname: "Demo C", sex: "male", residency: "other" },
  ];
  for (const sample of samples) {
    await store.saveStudent(
      createStudent({ ...sample, birthMonth, schoolYear: 8, schoolYearSetFor: setFor }),
    );
  }
}
