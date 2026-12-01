// Tanglin Trust School, Singapore. Facts mirror PATHWAY_INFO.md.
// Item fields are described at the top of data/pathway.js.

const checked = { status: "verified", lastVerified: "2026-11-30" };
const toCheck = { status: "unverified", lastVerified: null };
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
    {
      id: "tts-sat-timing",
      action: true,
      branches,
      region: "US",
      when: { schoolYear: 12, months: [12, 3] },
      title: "School advice: first SAT or ACT in December or March at the earliest",
      detail: "The school advises 2–3 attempts at most, with 20–40 hours of preparation over 2–3 months. The page has some outdated parts, so confirm with a counsellor.",
      source: "Tanglin counselling site",
      ...toCheck,
    },
    {
      id: "tts-statement-draft",
      action: true,
      branches,
      region: "UK",
      when: { schoolYear: 12, months: [6] },
      title: "First draft of the UK personal statement",
      detail: "Due before the summer break.",
      source: "Tanglin counselling site",
      ...checked,
    },
    {
      id: "tts-recommenders",
      action: true,
      branches,
      region: "US",
      when: { schoolYear: 12, months: [6] },
      title: "Choose two teachers for US recommendations",
      detail: "Chosen at the end of Year 12. The page has some outdated parts, so confirm with a counsellor.",
      source: "Tanglin counselling site",
      ...toCheck,
    },
    {
      id: "tts-uk-early-internal",
      action: true,
      branches,
      region: "UK",
      when: { schoolYear: 13, months: [9] },
      title: "School deadline: Oxford, Cambridge and medicine applications",
      detail: "The school's own deadline comes before the UCAS one and is listed under September. Ask for the exact date.",
      source: "Tanglin counselling site",
      ...checked,
    },
  ],
};
