// Tanglin Trust School, Singapore. Facts mirror PATHWAY_INFO.md.

const checked = { status: "verified", lastVerified: "2026-11-30" };
const branches = ["ns", "direct", "unset"];

export default {
  id: "tanglin",
  name: "Tanglin Trust School",
  note: "",
  // Subject option lists for the Course Balancer. Add only from the school's
  // own option booklets.
  optionLists: null,
  items: [
    {
      id: "tts-options",
      branches,
      when: { schoolYear: 9 },
      title: "Choose (I)GCSE courses",
      detail: "Students are guided in choosing their courses during Year 9.",
      source: "Tanglin school pages",
      ...checked,
    },
    {
      id: "tts-igcse-start",
      branches,
      when: { schoolYear: 10 },
      title: "(I)GCSE courses begin",
      detail: "(I)GCSE runs through Years 10 and 11.",
      source: "Tanglin school pages",
      ...checked,
    },
    {
      id: "tts-pathway-choice",
      branches,
      when: { schoolYear: 11 },
      title: "(I)GCSE exams; choose the Sixth Form pathway and options",
      detail: "Choices are made in Year 11. The exact month has not been confirmed.",
      source: "Tanglin school pages",
      ...checked,
    },
    {
      id: "tts-sixth-form",
      branches,
      when: { schoolYear: 12 },
      title: "Sixth Form: A Levels or IB Diploma",
      detail: "Both are offered. The IB Diploma has run since 2009.",
      source: "Tanglin school pages",
      ...checked,
    },
  ],
};
