// Parent skills table (docs/PRD.md K5): each Skills Builder skill, what it means,
// what universities call it, and which of the six parts it feeds.
//
// `name` and `means` are copied word for word from the Skills Builder Universal
// Framework 2.0 (reference/Universal Framework 2.0 XLS & CSV, "UF2 Skill Names").
// Its licence (CC BY-NC-ND 4.0) allows no changed versions: never reword them,
// and keep SKILLS_CREDIT next to the table. Everything else here is NivUNI's own.
//
// `universities`: phrases each university or form uses, with a key into
// SKILL_SOURCES. `checked: false` shows "To check" in the app (no verification
// step for the basic version; the tag stays until someone reads the page).
// `parts`: keys of PROFILE_PARTS in data/profile.js.
// `key`: our id for the skill (SKILL_KEYS in js/schema.js); stored in tags as skill:<key>.
// `icon`: a key of ICONS in js/dom.js, our own drawing (not from the framework).
// Research: docs/research/university-skills-language.md.

export const SKILLS_INTRO =
  "Everyday skills, in the words schools use, next to what universities call them. Universities don't use one skills list; each names qualities in its own way. This table links the two, so you can see why the small things your child practises count.";

export const SKILLS_CREDIT =
  "Skill names and meanings: Skills Builder Universal Framework 2.0, © Skills Builder Partnership, CC BY-NC-ND 4.0. The other columns are NivUNI's own and are not part of the framework.";

export const SKILLS_CREDIT_URL = "https://www.skillsbuilder.org/uf2";

export const SKILL_SOURCES = {
  commonApp: {
    label: "Common App teacher evaluation (copy hosted by Northwestern, 2025-26)",
    url: "https://admissions.northwestern.edu/docs/common-app/2025-26/ca-te-2025_26.pdf",
    checked: false,
  },
  mit: { label: "MIT: what we look for", url: "https://mitadmissions.org/apply/", checked: true, date: "30 Nov 2026" },
  yale: { label: "Yale: what Yale looks for", url: "https://admissions.yale.edu/what-yale-looks-for", checked: true, date: "2 Dec 2026" },
  oxford: { label: "Oxford: selection criteria", url: "https://www.ox.ac.uk/admissions/undergraduate/courses/selection-criteria", checked: false },
  ucas: {
    label: "UCAS: personal statement",
    url: "https://www.ucas.com/applying/applying-to-university/writing-your-personal-statement/how-to-write-your-personal-statement",
    checked: true,
    date: "2 Dec 2026",
  },
};

export const SKILLS = [
  {
    key: "listening",
    icon: "skill_listening",
    name: "Listening",
    means: "Receiving, retaining and processing information",
    universities: [
      { text: "\"Productive discussion\" (US teacher form)", source: "commonApp" },
      { text: "Interviews at Oxford and Cambridge", source: "oxford" },
    ],
    notice: "They take in feedback and act on it.",
    parts: ["voice"],
  },
  {
    key: "speaking",
    icon: "skill_speaking",
    name: "Speaking",
    means: "Transmitting information or ideas",
    universities: [
      { text: "\"Quality of writing\" and \"productive discussion\" (US teacher form)", source: "commonApp" },
      { text: "Interviews at Oxford and Cambridge", source: "oxford" },
    ],
    notice: "They can explain their project to an adult who doesn't know it.",
    parts: ["voice"],
  },
  {
    key: "problem_solving",
    icon: "skill_problem_solving",
    name: "Problem Solving",
    means: "Finding solutions to challenges",
    universities: [
      { text: "\"Intellectual promise\" (US teacher form)", source: "commonApp" },
      { text: "Aptitude for the course (Oxford)", source: "oxford" },
    ],
    notice: "They find another way when the first one fails.",
    parts: ["beyond"],
  },
  {
    key: "creativity",
    icon: "skill_creativity",
    name: "Creativity",
    means: "Using imagination and generating new ideas",
    universities: [
      { text: "\"Creative thought\" (US teacher form)", source: "commonApp" },
      { text: "Hands-on creativity (MIT)", source: "mit" },
    ],
    notice: "They make something nobody asked for.",
    parts: ["impact", "proof"],
  },
  {
    key: "adapting",
    icon: "skill_adapting",
    name: "Adapting",
    means: "Using tactics and strategies to overcome setbacks and achieve goals",
    universities: [
      { text: "\"Reaction to setbacks\" and \"maturity\" (US teacher form)", source: "commonApp" },
      { text: "Willingness to take risks (MIT)", source: "mit" },
    ],
    notice: "They come back to it after a bad try.",
    parts: ["depth"],
  },
  {
    key: "planning",
    icon: "skill_planning",
    name: "Planning",
    means: "Setting clear, tangible goals and devising a robust route to achieving them",
    universities: [
      { text: "\"Disciplined habits\" and \"motivation\" (US teacher form)", source: "commonApp" },
      { text: "Initiative (MIT)", source: "mit" },
    ],
    notice: "They break a big task into steps and keep going for weeks.",
    parts: ["depth"],
  },
  {
    key: "leadership",
    icon: "skill_leadership",
    name: "Leadership",
    means: "Supporting, encouraging and motivating others to achieve a shared goal.",
    universities: [{ text: "\"Leadership\" (US teacher form)", source: "commonApp" }],
    notice: "They get others to join in, or help a younger child learn.",
    parts: ["impact"],
  },
  {
    key: "teamwork",
    icon: "skill_teamwork",
    name: "Teamwork",
    means: "Working cooperatively with others towards achieving a shared goal.",
    universities: [
      { text: "Teamwork (MIT)", source: "mit" },
      { text: "Relationships with classmates (Yale)", source: "yale" },
    ],
    notice: "They own one clear part of a group effort.",
    parts: ["impact", "teacher"],
  },
];

// Two qualities universities name that the framework doesn't cover. NivUNI's own.
export const SKILLS_BEYOND = [
  {
    name: "Curiosity, going beyond what's taught",
    universities: [
      { text: "\"Intellectual promise\" (US teacher form)", source: "commonApp" },
      { text: "Super-curricular activities (UCAS)", source: "ucas" },
    ],
    parts: ["beyond"],
  },
  {
    name: "Doing your own work honestly",
    universities: [
      { text: "\"Integrity\" (US teacher form)", source: "commonApp" },
      { text: "Statements in the applicant's own words (Yale)", source: "yale" },
    ],
    parts: ["voice"],
  },
];

export const skillByKey = (key) => SKILLS.find((s) => s.key === key) ?? null;
