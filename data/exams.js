// PRD I4 (first part, Q7): which exams drive which decision, from
// docs/research/exams-and-decisions.md, which only rearranges PATHWAY_INFO.md.
// status "verified" or "to_verify" as PATHWAY_INFO marks it. years: the school
// years the row is about, so the guide can mark "this year". Timing follows the
// Tanglin calendar; another school may differ.

export const EXAM_MAP_SOURCE = "PATHWAY_INFO.md §2 and §7, rearranged in docs/research/exams-and-decisions.md (5 Dec 2026)";

export const EXAM_MAP = [
  { years: [9], when: "Year 9", exam: "School results (not an external exam)",
    decides: "Which (I)GCSE subjects to take. Students are guided during Year 9.",
    status: "to_verify", note: "Which results count, and how much, is to check with the school." },
  { years: [11], when: "Year 11 (choice in March, before the exams)", exam: "(I)GCSE mocks and teacher views",
    decides: "A Levels or the IB Diploma, and which subjects.",
    status: "to_verify", note: "The month, the options and the (I)GCSE grades each subject needs are to check (school booklets)." },
  { years: [12, 13], when: "Year 12 to 13", exam: "A Level or IB predicted grades",
    decides: "UK offers. In Singapore, NUS and NTU accept IB predicted grades but not A Level ones; medicine, dentistry and law accept none.",
    status: "verified", note: "Singapore as the school states it. How UK universities use predictions is to check." },
  { years: [12], when: "Summer of Year 12", exam: "UCAT",
    decides: "Shortlisting for UK medicine and dentistry; the school recommends sitting it then.",
    status: "verified", note: "The school's page has outdated parts." },
  { years: [12], when: "Year 12 (December or March at the earliest)", exam: "SAT or ACT",
    decides: "US applications. Required at MIT, Stanford, Harvard, Caltech and Yale, and at Princeton from autumn 2028 entry.",
    status: "to_verify", note: "Each university's rule is checked; the timing is to check, and policies change every cycle." },
  { years: [13], when: "Year 13 (October or January sitting)", exam: "TMUA, ESAT, TARA; LNAT",
    decides: "Shortlisting for UK courses that use them.",
    status: "to_verify", note: "The tests and sittings are checked for 2026–27; which course uses which test is to check again in Year 11." },
  { years: [13], when: "End of Year 13", exam: "A Level or IB final results",
    decides: "Meeting offers. Singapore A Level applications open on results day (NTU).",
    status: "verified", note: null },
];
