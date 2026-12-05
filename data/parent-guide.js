// The parent guide: what to do each year from Year 8, and how to help a child
// stand out. Edit freely; the view builds itself from this file.
//
// Facts mirror section 8 of PATHWAY_INFO.md. checked: true means the source page was opened on
// GUIDE_CHECKED; everything else is shown as "To check". Advice is Claude's
// draft. Nothing here may be specific to one child or one school.
//
// region: "US" | "UK" | "SG" shows an entry only to families targeting it.
// ns: true shows an entry only on the National Service branch.
// step: "id" also lists a line in the parent's "Coming up" list (js/coming-up.js),
// with months: [m] when it falls in a particular month of that school year.

export const GUIDE_CHECKED = "2026-11-30";

export const GUIDE_LEAD =
  "At 12, your job is not to build an application. Protect strong maths, reading and writing, " +
  "let your child try things widely, then help them go deep in one or two from about 14.";

export const GUIDE_NOTE =
  "Draft advice, not yet checked by a teacher or counsellor. Dates and fees change every year.";

const line = (who, text, extra = {}) => ({ who, text, ...extra });

export const GUIDE_YEARS = [
  {
    year: 8,
    ages: "Age 12–13",
    focus: "Explore",
    lines: [
      line("You", "Confirm citizenship or PR status. Start a money plan. Read the school's option booklets.", { step: "guide-y8-start" }),
      line("Your child", "Reads for pleasure most days, keeps maths solid and tries three or four new things."),
      line("Together", "Once a term ask: “What did you enjoy, and what do you want to stop?”"),
      line("Skip", "Admissions consultants, test preparation and paid research programmes."),
    ],
  },
  {
    year: 9,
    ages: "Age 13–14",
    focus: "Keep doors open",
    lines: [
      line("You", "Choose (I)GCSE subjects with the school: maths as high as your child can sustain, at least one science and one essay subject."),
      line("Your child", "Keeps the two or three activities they return to unprompted, and starts a dated work log."),
      line("Together", "Pick one question or problem to follow for a year."),
    ],
  },
  {
    year: 10,
    ages: "Age 14–15",
    focus: "The record starts",
    lines: [
      line("You", "Get to know the university counsellor.", { step: "guide-y10-counsellor" }),
      line("You", "Ask CMPB about deferment for your school's Sixth Form.", { ns: true, step: "guide-y10-cmpb" }),
      line("Your child", "Goes deeper in one or two things and takes real responsibility in one."),
      line("Why now", "US applications list honours from this year (grade 9) and ask about high-school activities.", { region: "US" }),
    ],
  },
  {
    year: 11,
    ages: "Age 15–16",
    focus: "Choose the route",
    lines: [
      line("You", "Choose A Levels or IB. Check entry requirements for likely courses and which tests each university wants."),
      line("Your child", "(I)GCSE exams first. In the summer, one solid block of time on their own interest."),
      line("Together", "Draft a wide university list, by subject rather than rank.", { step: "guide-y11-list" }),
    ],
  },
  {
    year: 12,
    ages: "Age 16–17",
    focus: "Depth and evidence",
    lines: [
      line("You", "Register for National Service at 16½ and apply for deferment for Sixth Form.", { ns: true }),
      line("You", "Work out the cost of each option. Visit if you can.", { step: "guide-y12-cost" }),
      line("Your child", "Sits the SAT or ACT for the first time.", { region: "US" }),
      line("Your child", "Reads and works beyond the syllabus, and gets to know two teachers well."),
      line("Together", "Shortlist by June, with safer choices in every country.", { step: "guide-y12-shortlist", months: [6] }),
    ],
  },
  {
    year: 13,
    ages: "Age 17–18",
    focus: "Apply",
    lines: [
      line("Aug–Sep", "Finish the university list and first essay drafts."),
      line("Mid-October", "Oxford, Cambridge and most medicine courses, plus admissions tests.", { region: "UK" }),
      line("1 November", "US early applications (typical date).", { region: "US" }),
      line("Early January", "US regular applications (typical date).", { region: "US" }),
      line("Mid-January", "UK main deadline.", { region: "UK" }),
      line("October–March", "Singapore application windows. Each university differs.", { region: "SG" }),
      line("You", "Manage the calendar, fees and sleep. Do not write or rewrite essays."),
      line("Entry", "There is no deferment for university, so entry moves to about age 21. Ask whether a place can be held.", { ns: true }),
    ],
  },
];

// date: when a checked source was opened, if not GUIDE_CHECKED.
const source = (label, url, checked = false, date = null) => ({ label, url, checked, date });

const MIT_LETTERS = source("MIT", "https://mitadmissions.org/apply/firstyear/letters-of-recommendation/", true);
const MCC = source(
  "Harvard's Making Caring Common (2018)",
  "https://mcc.gse.harvard.edu/resources-for-families/5-tips-for-more-caring-college-admissions",
  true,
);

// PRD J2: what universities in the UK, US and Singapore all ask for, in five
// parts, academic results first. Facts mirror PATHWAY_INFO.md (sections 2 and 8)
// with their sources; the stage lines are Claude's draft advice ("Drafted by
// Claude · check first" until the owner reviews them). stages: the line for
// Years 8-9, 10-11 and 12-13; the view shows the child's stage first.
export const GUIDE_ASKS_REVIEWED = false;
export const GUIDE_ASKS = {
  intro: "Before choosing any university, these five things are asked for almost everywhere. Academic results come first.",
  items: [
    {
      key: "results",
      title: "Academic results",
      what: "School grades in the subjects that matter for the course: final grades, or predicted grades in the UK.",
      stages: {
        "8-9": "Keep maths, reading and writing strong. Type each term's results in Plan → Results to see the trend.",
        "10-11": "Subject choices for the last two years decide which courses stay open. Check them against the Year plan.",
        "12-13": "Final or predicted grades decide offers. Ask the school how predictions are made.",
      },
      sources: [source("Yale: academic potential first", "https://admissions.yale.edu/what-yale-looks-for", true)],
    },
    {
      key: "tests",
      title: "Admissions tests",
      what: "Some courses and countries add a test: in the UK, TMUA, ESAT, TARA, LNAT or UCAT for some courses; in the US, the SAT or ACT, required or optional by university.",
      stages: {
        "8-9": "No test preparation. Strong maths and wide reading are the preparation.",
        "10-11": "Find which tests the likely courses use; they change, so check again in Year 11.",
        "12-13": "US tests are usually first sat in Year 12. UK tests are sat in October or January, once per cycle.",
      },
      sources: [
        source("Oxford: which course uses which test (TO VERIFY)", "https://www.ox.ac.uk/admissions/undergraduate", false),
        source("College Board: what's on the SAT", "https://satsuite.collegeboard.org/sat/whats-on-the-test", true),
      ],
    },
    {
      key: "writing",
      title: "Own writing",
      what: "A personal statement (UK: three questions, 4,000 characters in all) or essays (US). It must be the student's own.",
      stages: {
        "8-9": "Your child writes and talks about their own work often: the voice logs and reflections in this app are practice.",
        "10-11": "Keep a short record of what they did and what they learned. It becomes the raw material later.",
        "12-13": "Your child writes it. You can ask questions; don't write or rewrite it.",
      },
      sources: [source("UCAS: the new personal statement", "https://www.ucas.com/applying/applying-to-university/writing-your-personal-statement/the-new-personal-statement-for-2026-entry", true)],
    },
    {
      key: "references",
      title: "References",
      what: "Letters from teachers who know the student's work; US universities usually ask for two teachers and a counsellor.",
      stages: {
        "8-9": "Let teachers and coaches see real work. An adult who knows one project well is worth more than a famous name.",
        "10-11": "Notice which teachers know your child best, in and out of class.",
        "12-13": "Your child asks the teachers early and tells them what they did.",
      },
      sources: [MIT_LETTERS, source("Yale: two teachers who know you", "https://admissions.yale.edu/what-yale-looks-for", true)],
    },
    {
      key: "activities",
      title: "Activities with depth",
      what: "Two or three things done over time, beyond school, with real results. In this app, these are the six parts of the profile.",
      stages: {
        "8-9": "Try a few things. One project going is plenty.",
        "10-11": "Go deeper in one or two. Put work in front of people outside the family.",
        "12-13": "Keep going, hand it on or teach it. Depth beats a long list.",
      },
      sources: [MCC],
    },
  ],
};

export const GUIDE_REWARDS = {
  intro: "Grades in hard subjects come first everywhere. What comes second differs.",
  cards: [
    {
      region: "US",
      title: "United States",
      lines: [
        "You apply to a university; the subject is usually chosen later.",
        "After grades: essays, teacher letters, activities and tests.",
        "Depth in anything counts, including family duties and jobs.",
      ],
      source: source("Yale: what we look for", "https://admissions.yale.edu/what-yale-looks-for", true),
    },
    {
      region: "UK",
      title: "United Kingdom",
      lines: [
        "You apply to a specific course.",
        "After grades: interest in the subject, admissions test, statement, interview at some.",
        "Reading and problems beyond the syllabus count most.",
      ],
      source: source("Cambridge: how to apply", "https://www.undergraduate.study.cam.ac.uk/apply", true),
    },
    {
      region: "SG",
      title: "Singapore",
      lines: [
        "You apply to a programme.",
        "After grades: aptitude and achievements; interview or test for some programmes.",
        "Keep a dated record of what your child did.",
      ],
      source: source("NUS admissions", "https://www.nus.edu.sg/oam"),
    },
  ],
};

export const GUIDE_STAND_OUT = {
  intro: "A child stands out through one real interest, followed for years, that they can explain without you. Another app or certificate rarely does that.",
  steps: [
    ["Notice (12–13)", "What your child returns to when nobody asks."],
    ["Question (13–14)", "Turn it into something they want to find out or fix."],
    ["Do (14–15)", "Produce work: an experiment, essays, a performance, a service or a small trade."],
    ["Test (15–16)", "Put it in front of strangers: users, a judge, a teacher or a community group."],
    ["Give back (16–17)", "Teach it, hand it on or keep it running for others."],
  ],
  examples: [
    ["Nature or science", "Measure one local thing every month, analyse it and share it with a nature group."],
    ["History or people", "Record older neighbours' stories with permission, then show them at school or a library."],
    ["Economics or business", "Track local food prices over two years and explain what moved them."],
    ["Writing or debate", "Write monthly, enter judged competitions, then coach younger students."],
    ["Sport or music", "Keep training, then coach, referee or organise for beginners."],
    ["Care or service", "Help the same group every week, notice a problem and fix one part of it."],
  ],
  role: [
    "Give time, transport, materials and patience.",
    "Introduce adults who know the field, then step back.",
    "Ask: “How do you know?”, “What went wrong?”, “What next?”",
    "Do not write, design or negotiate for your child.",
  ],
  // How these stages meet the five steps of a project in the app (data/profile.js RUNGS).
  inTheApp: "In the app, these stages are your child's project steps. Notice and Question come before the first " +
    "project (your starter answers and the first idea). Do is Try and Measure. Test is Use and Prove. " +
    "Give back is Last.",
  tests: [
    "Would your child still do it if no university ever heard of it?",
    "Can they explain it, including its mistakes, for ten minutes without notes?",
    "Could any child get the same thing just by paying? If so, it says little.",
  ],
  source: MCC,
};

export const GUIDE_BEYOND = {
  intro: "Recognition helps when someone independent judged real work. The ratings are our judgement.",
  items: [
    { title: "Sustained responsibility", worth: "High", detail: "Service, a team, a job or family care.", source: source("Harvard asks about these", "https://college.harvard.edu/admissions/apply/application-requirements", true) },
    { title: "Open, judged competition or award", worth: "High if relevant", detail: "Choose one that fits an interest your child already has.", source: source("UCAS names examples", "https://www.ucas.com/applying/applying-to-university/writing-your-personal-statement/the-new-personal-statement-for-2026-entry", true), region: "UK" },
    { title: "Letter from a teacher who knows your child", worth: "High", detail: "One extra letter from a mentor or coach helps only if it shows something new.", source: MIT_LETTERS, region: "US" },
    { title: "Endorsement from a famous or senior person", worth: "Little", detail: "A letter is only as good as what the writer has seen your child do." },
    { title: "Newspaper or magazine story", worth: "A by-product", detail: "Do the work for a year first. Never pay for coverage, and keep school, home area and routine out of it." },
    { title: "City or community recognition", worth: "Good if earned", detail: "The work matters; the certificate is proof of it." },
    { title: "Paid research or pay-to-publish journal", worth: "Poor value, real risk", detail: "Mostly US$2,500–10,000, and some outlets are weak.", source: source("ProPublica (2023)", "https://www.propublica.org/article/college-high-school-research-peer-review-publications", true) },
    { title: "Certificate for attending", worth: "Little", detail: "Attendance shows interest at most." },
  ],
};

export const GUIDE_COMPETITIONS = {
  intro: "None is required for admission. One or two a year is plenty.",
  items: [
    { title: "John Locke essay prize, Junior", detail: "Any country, under 15 on the deadline. 2026: 31 May, free to enter, up to 2,000 words, own work. 2027 dates not seen.", source: source("John Locke Institute", "https://www.johnlockeinstitute.com/essay-competition", true) },
    { title: "UKMT Junior Mathematical Challenge", detail: "Year 8 and below, through the school or a registered centre. Reported date 6 May 2027, so ask early.", source: source("UKMT", "https://ukmt.org.uk/") },
    { title: "SASMO maths olympiad", detail: "Primary 2 to Secondary 4 levels, usually April. About S$57 plus GST in 2026.", source: source("SIMCC", "https://simcc.org/contest/") },
    { title: "National Youth Achievement Award, Bronze", detail: "From 13 (one source says 14), at least 6 months. Ask whether your school runs it.", source: source("Award criteria", "https://www.stgabrielssec.moe.edu.sg/files/Links/Student%20Handbook/NYAA.pdf") },
  ],
};

export const GUIDE_MONEY = {
  intro: "Cost can rule out options late, so plan from Year 8.",
  items: [
    { region: "UK", title: "Cambridge, international, 2027 entry", detail: "Tuition £30,798–70,554 a year, plus a College fee and living costs.", source: source("Cambridge fees", "https://www.undergraduate.study.cam.ac.uk/international-students/international-fees-and-costs", true) },
    { region: "UK", title: "UK home fee status", detail: "A British passport alone is not enough: residence over the three years before the course also counts.", source: source("University of Manchester", "https://www.manchester.ac.uk/study/tuition-fee-status/understanding-fee-status/") },
    { region: "US", title: "Harvard, 2026–27", detail: "About US$91,600 a year for tuition, housing, food and fees, before financial aid.", source: source("Harvard registrar", "https://registrar.fas.harvard.edu/tuition-and-fees") },
    { region: "US", title: "US financial aid", detail: "A few colleges, reportedly including MIT, Harvard, Yale, Princeton and Amherst, ignore ability to pay for international applicants. Many others consider it.", source: source("Summary list", "https://orieladmissions.com/need-blind-need-aware-international-students/") },
    { region: "SG", title: "Singapore Tuition Grant", detail: "Fees depend on citizenship or PR status. PRs and foreigners who take the grant owe a 3-year work bond.", source: source("NUS", "https://www.nus.edu.sg/oam") },
  ],
};

const DEC1 = "2026-12-01";

export const GUIDE_AI = {
  intro: "Universities accept AI as a helper, not as the writer. Teach your child to use it to question and explain, never to write what they hand in.",
  items: [
    {
      region: "UK",
      title: "UCAS personal statement",
      detail: "Copying AI text “could be considered cheating”. Using it to “inspire, clarify and articulate your own ideas” is fine.",
      source: source("UCAS guide to AI", "https://www.ucas.com/applying/applying-university/writing-your-personal-statement/guide-using-ai-and-chatgpt-your-personal-statement", true, DEC1),
    },
    {
      region: "US",
      title: "US applications",
      detail: "The Common App counts submitting AI-written content as fraud. Yale says checking grammar or asking for general advice is fine; AI-written answers can lead to an offer being withdrawn.",
      source: source("Yale AI policy", "https://admissions.yale.edu/ai-policy", true, DEC1),
    },
    {
      title: "Few universities allow it",
      detail: "In a 2025 survey of 200+ admissions officers, only 2% of colleges explicitly allowed AI to write essays, and half of officers viewed it unfavourably.",
      source: source("Kaplan survey, reported", "https://universitybusiness.com/do-your-college-applicants-know-if-they-can-use-ai"),
    },
    {
      title: "What helps now",
      lines: [
        "Ask your child to say which tools they used. The reflection form in this app already asks.",
        "Keep drafts and notes, so the work can be shown to be theirs.",
        "Follow the school's own honesty rules, which usually cover AI.",
      ],
    },
  ],
};

// Questions to take to the school's university counsellor. Drafted by Claude.
export const GUIDE_COUNSELLOR = {
  intro: "Counselling is free at most international schools but little used. These questions are a start; take the ones that fit.",
  years: [
    { year: 8, questions: ["Which subject choices keep the most university courses open?", "When are options chosen, and who helps us?"] },
    { year: 9, questions: ["Which (I)GCSE mix suits a child who is unsure what to study?", "Is there anything we should do before options are final?"] },
    { year: 10, questions: ["When do we first meet you, and how often after that?", "How do you support applications to more than one country?", "What do you think about outside tutors or agents, and must we tell you about them?"] },
    { year: 10, ns: true, questions: ["How does the school handle National Service deferment for Sixth Form?"] },
    { year: 11, questions: ["Which subjects and grades do the courses we are looking at need?", "IB or A Levels for these courses?", "Which admissions tests should we plan for?"] },
    { year: 12, questions: ["What are the school's own deadlines?", "How are predicted grades set?", "Who writes the references, and what helps them?"] },
    { year: 12, ns: true, questions: ["Should my child apply in Year 13 and defer, or apply during National Service?"] },
    { year: 13, questions: ["What do you need from us, and by when?", "How many applications can my child make?"] },
  ],
};

// For the parent. Drafted by Claude; the figure is from the parent surveys.
export const GUIDE_YOU = {
  intro: "Most families find this stressful. In one 2026 survey, 73% of applicants and parents reported high stress, and cost was the top worry.",
  lines: [
    "In Year 8 almost nothing is urgent. Reading, maths, sleep and trying things matter most.",
    "Keep dates in the Coming up list, not in your head.",
    "Agree who does what. The choices and the writing belong to your child; time, money and the calendar belong to you.",
    "When you disagree with a choice, first ask what your child knows that you don't.",
    "Talk to other parents and the school counsellor. Paid advisers are optional.",
  ],
  source: source("Princeton Review 2026, self-selected", "https://www.princetonreview.com/press/college-hopes-worries-press-release-2026"),
};
