// Real examples of good projects, one per theme, from official university
// admissions pages only. Each says where it came from and how well it
// matches the theme:
//   "sourced"  - an official page describes this kind of project in detail
//   "partial"  - the closest official example; it does not fully fit the theme
//   "none"     - no official example found yet; do not invent one
// The summaries are our own short paraphrase. Student names are left out.
// Checked: 2026-12-02. Re-check the links each year.

export const EXAMPLES_CHECKED = "2026-12-02";

export const THEME_EXAMPLES_SOURCED = {
  sustainability: {
    status: "sourced",
    title: "A barrier for a polluted river",
    summary: "A student saw rubbish in their hometown river, designed a floating barrier to catch it, and built it with neighbours. It took several attempts before it worked.",
    why: "The admissions team said it showed care for the environment, lasting help to the community, and early engineering skill.",
    source: "Johns Hopkins University, Essays That Worked",
    url: "https://apply.jhu.edu/hopkins-insider/tikkun-olam/",
  },
  helping: {
    status: "sourced",
    title: "Maths puzzles that got students talking to leaders",
    summary: "A student co-founded a small non-profit and wrote a puzzle-based course. Students in several schools used it, and it led them to contact their local representatives.",
    why: "The admissions team said linking an interest to real work showed the student could share it in more than one way.",
    source: "Johns Hopkins University, Essays That Worked",
    url: "https://apply.jhu.edu/hopkins-insider/where-math-collides-with-art/",
  },
  science: {
    status: "none",
    title: "No sourced example yet",
    summary: "We have not yet found an official university page that describes a school-age science project in enough detail. We will add one when we do, rather than make one up.",
    why: "Tufts University's advice for maker projects: focus on one project, and say what went wrong and what you learned. It does not have to save the world.",
    source: "Tufts University admissions blog",
    url: "https://admissions.tufts.edu/blogs/inside-admissions/post/what-makes-a-good-maker-s-portfolio",
  },
  art: {
    status: "sourced",
    title: "A whole imagined world, drawn by hand",
    summary: "Over about six months a student drew a map of an imagined world, with three continents, over 100 islands and over 50 countries. They researched real geology and history to give each place its own story.",
    why: "The admissions team said the project showed curiosity across subjects and a side of the student the rest of the application did not show.",
    source: "Johns Hopkins University, Essays That Worked",
    url: "https://apply.jhu.edu/hopkins-insider/building-a-universe/",
  },
  business: {
    status: "partial",
    title: "The family fixer",
    summary: "A student repaired things and 3D-printed parts for family and friends, including a request from a friend. Partial match: the page does not say the student was paid, so this is closer to a service than a business.",
    why: null,
    source: "Johns Hopkins University, Essays That Worked",
    url: "https://apply.jhu.edu/hopkins-insider/being-the-handyman/",
  },
};

export const EXAMPLE_STATUS_LABELS = {
  sourced: "Real example",
  partial: "Partial match",
  none: "Not sourced yet",
};

export const EXAMPLE_PROMPT = "Read it. What would you do differently?";
