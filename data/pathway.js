// Admissions and National Service facts, copied from PATHWAY_INFO.md.
// Edit PATHWAY_INFO.md first, then mirror the change here.
//
// status       "verified"   checked against a source on lastVerified
//              "unverified" TO VERIFY, a projection, an estimate or a plan
// when         { schoolYear, months? }  a month before August falls in the
//                                       second calendar year of that school year
//              { ageMonths, typicalYear }   dated from the birth month
//              { afterSchool, yearsLater } relative to the end of Year 13
// branches     which derived branches show the row
// cases        optional: PATHWAY_INFO cases A, B1, B2
// region       optional: shown only when the student targets that region
// action       optional: true lists a dated step or deadline in the parent's
//              "Coming up" list. Rows in data/decisions.js are listed too.

export const DATA_UPDATED = "2026-11-30";

const checked = { status: "verified", lastVerified: "2026-11-30" };
const toCheck = { status: "unverified", lastVerified: null };
const everyone = ["ns", "direct", "unset"];

export const ROADMAP_ITEMS = [
  {
    id: "us-first-test",
    action: true,
    branches: everyone,
    region: "US",
    when: { schoolYear: 12 },
    title: "First SAT or ACT sitting (planned)",
    detail: "Test-required and test-optional policies vary by school and change. Check each school every cycle.",
    source: "General knowledge",
    ...toCheck,
  },
  {
    id: "uk-test-choice",
    branches: everyone,
    region: "UK",
    when: { schoolYear: 11 },
    title: "Re-check which admissions test each course needs",
    detail: "Requirements change. For example, Oxford currently lists TMUA for Mathematics and Computer Science, ESAT for Physics and Engineering, and TARA for Economics-related and Human Sciences courses.",
    source: "Oxford",
    ...toCheck,
  },
  {
    id: "apply-shortlist",
    branches: everyone,
    when: { schoolYear: 13, months: [9] },
    title: "Settle the list of universities and courses",
    detail: "Planned for the start of Year 13, ahead of the first application deadlines. Deadlines differ by country and course.",
    source: "Plan",
    ...toCheck,
  },
  {
    id: "uk-early",
    action: true,
    branches: everyone,
    region: "UK",
    when: { schoolYear: 13, months: [10] },
    title: "UCAS deadline: Oxford, Cambridge and most Medicine, Dentistry and Veterinary courses",
    detail: "15 October was checked for 2027 entry. The date for this student's cycle is a projection.",
    source: "UCAS",
    ...toCheck,
  },
  {
    id: "uk-tests",
    action: true,
    branches: everyone,
    region: "UK",
    when: { schoolYear: 13, months: [10, 1] },
    title: "UK admissions tests",
    detail: "UAT-UK runs ESAT, TMUA and TARA, with October and January sittings and one attempt per test each cycle (checked for 2026–27). LNAT (Law) and UCAT (Medicine and Dentistry) are separate from UAT-UK.",
    source: "UAT-UK",
    ...toCheck,
  },
  {
    id: "uk-main",
    action: true,
    branches: everyone,
    region: "UK",
    when: { schoolYear: 13, months: [1] },
    title: "UCAS main deadline (mid-January)",
    detail: "13 January 2027 was the deadline for 2027 entry. The date for this student's cycle is a projection.",
    source: "UCAS",
    ...toCheck,
  },
  {
    id: "us-rounds",
    action: true,
    branches: everyone,
    region: "US",
    when: { schoolYear: 13, months: [11, 1] },
    title: "US application rounds",
    detail: "Early Action and Early Decision are typically around 1 November; Regular Decision around 1–15 January.",
    source: "General knowledge",
    ...toCheck,
  },
  {
    id: "sg-window",
    action: true,
    branches: everyone,
    region: "SG",
    when: { schoolYear: 13, months: [10, 3] },
    title: "Singapore university applications (planning window)",
    detail: "Windows differ by university and qualification, and were checked only for the 2026–27 and 2027–28 cycles. Check each university's page in Year 13. NTU Aptitude-Based Admissions interviews have not been checked.",
    source: "NTU, SMU and NUS pages",
    ...toCheck,
  },

  // Option A: male Singapore citizen or PR.
  {
    id: "ns-exit-permit",
    branches: ["ns"],
    when: { ageMonths: 13 * 12, typicalYear: 9 },
    title: "Exit permit and bond may be needed for overseas trips",
    detail: "Applies to overseas pre-enlistees aged 13 and over. Check the current details with CMPB.",
    source: "CMPB",
    ...checked,
  },
  {
    id: "ns-registration",
    branches: ["ns"],
    when: { ageMonths: 16 * 12 + 6, typicalYear: 12 },
    title: "NS registration; apply for Sixth Form deferment; medical screening",
    detail: "Registration is required at age 16 and a half.",
    source: "CMPB",
    ...checked,
  },
  {
    id: "ns-deferment-rule",
    branches: ["ns"],
    when: { schoolYear: 12 },
    title: "Deferment covers pre-university study only",
    detail: "Deferment is granted for A-Level, IB, polytechnic and similar study. It is not granted for any university course, even one already started.",
    source: "CMPB / MINDEF",
    ...checked,
  },
  {
    id: "ns-deferment-private",
    branches: ["ns"],
    when: { schoolYear: 12 },
    title: "Deferment at a private or overseas school",
    detail: "It may be possible but is assessed case by case. Confirm with CMPB for this school.",
    source: "CMPB",
    ...toCheck,
  },
  {
    id: "ns-applications",
    branches: ["ns"],
    when: { schoolYear: 13, months: [10, 1] },
    title: "University applications: decide whether to apply now or after NS",
    detail: "Open points: UK and US deferred entry (UK deferred entry exists at Cambridge; US policies vary), the effect on predicted grades and references, and how Singapore universities treat NS-liable applicants.",
    source: "Open question",
    ...toCheck,
  },
  {
    id: "ns-enlistment",
    branches: ["ns"],
    when: { afterSchool: true, yearsLater: 0 },
    title: "Enlistment, about 2 years of service",
    detail: "CMPB assigns the enlistment date; it cannot be chosen. The timing shown is an estimate, and medical fitness category could change it.",
    source: "CMPB",
    ...toCheck,
  },
  {
    id: "ns-end",
    branches: ["ns"],
    when: { afterSchool: true, yearsLater: 2 },
    title: "National Service ends (estimate)",
    detail: "About late in this year. Whether overseas study is possible during any gap is still to be checked.",
    source: "Estimate",
    ...toCheck,
  },
  {
    id: "ns-university",
    branches: ["ns"],
    when: { afterSchool: true, yearsLater: 3 },
    title: "Start university (estimate)",
    detail: "August or September, at about age 21.",
    source: "Estimate",
    ...toCheck,
  },

  // Option B: not NS-liable.
  {
    id: "direct-university",
    branches: ["direct"],
    when: { afterSchool: true, yearsLater: 0 },
    title: "Start university (plan)",
    detail: "August or September after Year 13.",
    source: "Plan",
    ...toCheck,
  },
];

// Notes shown above the timeline for the student's case.
export const CASE_NOTES = [
  {
    id: "b1-no-ns",
    cases: ["B1"],
    title: "No National Service obligation",
    detail: "CMPB describes the liability as applying to male citizens and permanent residents.",
    source: "CMPB",
    ...checked,
  },
  {
    id: "b1-exit-permit",
    cases: ["B1"],
    title: "Exit permit and bond",
    detail: "The rule is described for male pre-enlistees. Confirm that it does not apply.",
    source: "Open question",
    ...toCheck,
  },
  {
    id: "b1-category",
    cases: ["B1"],
    title: "Singapore university applicant category",
    detail: "Local or international status at NUS, NTU and SMU affects fees, grants and competition.",
    source: "Open question",
    ...toCheck,
  },
  {
    id: "b2-international",
    cases: ["B2"],
    title: "International applicant rules in Singapore",
    detail: "Fees, scholarships, grants, competition and student pass rules differ from local routes.",
    source: "Open question",
    ...toCheck,
  },
  {
    id: "b2-status-change",
    cases: ["B2"],
    sexes: ["male"],
    title: "Warning: becoming a citizen or PR brings NS liability",
    detail: "A male foreigner granted citizenship or PR, including through a parent's sponsorship, becomes NS-liable. Re-check the whole plan before any such application, and confirm the case with CMPB.",
    source: "Singapore press report on the Enlistment Act",
    ...toCheck,
  },
];
