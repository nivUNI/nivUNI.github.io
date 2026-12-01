// Rough yearly costs for the money planner, in today's money and each
// country's own currency. Facts mirror section 8 of PATHWAY_INFO.md (Money).
// Edit freely: the planner builds itself from this file.
//
// One example university per country, so the totals give a sense of scale,
// not a quote. Each entry gives a low and a high figure per year.
// tuition    yearly tuition and compulsory fees
// living     yearly housing, food, books and personal costs
// byResidency (Singapore only) tuition by the student's residency
// years      usual length of a first degree

const checked = { status: "verified", lastVerified: "2026-12-01" };
const toCheck = { status: "unverified", lastVerified: null };

export const COSTS_CHECKED = "2026-12-01";

// Defaults the parent can change in the planner. Kept on this device only.
export const MONEY_DEFAULTS = {
  // Yearly rise in fees and living costs, in percent.
  rise: 4,
  includeLiving: true,
  // Exchange rates, set by hand on COSTS_CHECKED. Change them when they move.
  sgdPerUsd: 1.3,
  usdPerGbp: 1.32,
};

export const COST_OPTIONS = [
  {
    region: "US",
    title: "United States, private university",
    example: "Stanford, 2026–27",
    currency: "USD",
    years: 4,
    tuition: { low: 70341, high: 70341, ...checked },
    living: { low: 27204, high: 27204, ...checked },
    note: "Before any financial aid. Travel home is extra. Many private universities cost about the same.",
    source: { label: "Stanford student budget", url: "https://financialaid.stanford.edu/undergrad/budget/index.html" },
  },
  {
    region: "UK",
    title: "United Kingdom, international fees",
    example: "Cambridge, 2027 entry (most subjects; Medicine costs more)",
    currency: "GBP",
    years: 3,
    tuition: { low: 30798, high: 46872, ...checked },
    living: { low: 11000, high: 14000, ...toCheck },
    note: "Add a College fee, not shown here. A British passport alone does not give home fees. Living costs are an estimate; London costs more.",
    source: {
      label: "Cambridge international fees",
      url: "https://www.undergraduate.study.cam.ac.uk/international-students/international-fees-and-costs",
    },
  },
  {
    region: "SG",
    title: "Singapore, public university",
    example: "NTU, 2026–27 (most programmes)",
    currency: "SGD",
    years: 4,
    byResidency: {
      citizen_or_PR: { low: 8300, high: 11600, ...checked, label: "Citizen (low) or PR (high), with the Tuition Grant" },
      other: { low: 21400, high: 36350, ...toCheck, label: "International: with the Tuition Grant (low) or without it (high)" },
    },
    living: { low: 0, high: 12000, ...toCheck },
    note: "PRs and international students who take the Tuition Grant owe a 3-year work bond. Living costs are low when living at home.",
    source: { label: "NTU tuition fees", url: "https://www.ntu.edu.sg/admissions/undergraduate/fees-and-funding/tuition-fees" },
  },
];
