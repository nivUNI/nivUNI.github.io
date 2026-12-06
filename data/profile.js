// The student's profile: a dated, evidence-backed record of real work, and the
// stretch nudges that help it grow. Edit freely. Text is written for any child,
// with nothing about one family. A new rung or part also needs its key in
// RUNG_KEYS or PROFILE_PART_KEYS in js/schema.js.
//
// Drafted by Claude from the checked facts in PATHWAY_INFO.md (sections 7 and 8,
// checked 30 Nov to 1 Dec 2026). Not yet reviewed by a teacher or counsellor.

export const PROFILE_REVIEW_NOTE = "Draft nudges, not yet checked by a teacher or counsellor.";

export const PROFILE_INTRO =
  "A dated record of real work. Each part fills only from work your child logged and you confirmed, so nothing is claimed without proof.";

// The rules that pick the next nudge. Days and weeks, editable.
export const PROFILE_RULES = {
  depthWeeks: 26, // a project kept going this long (about six months) counts as depth
  quietDays: 21, // no activity this long: ask whether to keep going, change or stop
  voiceDays: 90, // no recording this long: ask for one
  teacherDays: 365, // no teacher has seen the work this long: suggest showing one
  teacherAfterWeeks: 8, // ...once the project has run this long
  beyondAfterWeeks: 4, // suggest work beyond school once the project has run this long
  skipDays: 30, // "Not this one" hides a nudge this long
};

// The five rungs every project can climb. `child` nudges are questions that say
// what to aim for, never how to do it. `parent` says how to support without doing it.
export const RUNGS = [
  {
    key: "try",
    label: "Try",
    stretch: "Do it once, for yourself or your family.",
    child: ["What is one small version of this you could do this week?"],
    parent: "Let them choose the first version, even if you can see a better one.",
  },
  {
    key: "measure",
    label: "Measure",
    stretch: "Collect evidence: a before and after, numbers or photos.",
    child: ["You've tried it. How would you show it worked?", "What could you count or measure, before and after?"],
    parent: "Ask how they will know it worked. Don't suggest the measure.",
  },
  {
    key: "use",
    label: "Use",
    stretch: "Someone outside the family uses it or benefits from it.",
    child: ["Who outside your home has this same problem?", "What would you change so ten people could try it?"],
    parent: "Ask who else could use it. Arrange and attend any outside contact, but let them lead it.",
  },
  {
    key: "prove",
    label: "Prove",
    stretch: "Put it in front of people who can judge it.",
    child: ["Who could judge this work fairly?", "Is there a competition, showcase or expert who would look at it?"],
    parent: "Help find a fair outside judge: a school group, a competition or an expert. Check entry rules together.",
  },
  {
    key: "last",
    label: "Last",
    stretch: "Keep it going for months and hand it on.",
    child: ["How could this keep going without you doing everything?", "Who could you teach to run it?"],
    parent: "Ask what would keep it going for a whole year. Stopping is also fine.",
  },
];

// One example per theme per rung, shown under the nudge as "For example". Keys
// match THEMES in guidance.js.
export const THEME_EXAMPLES = {
  sustainability: {
    try: "Cut one kind of waste at home for two weeks.",
    measure: "Weigh or count that waste every day for four weeks, before and after.",
    use: "Try the change with ten households or one class.",
    prove: "Show your results to the school eco group, or enter a science competition.",
    last: "Run it for a school year and teach younger students to run it.",
  },
  helping: {
    try: "Make or do one thing that helps someone you know.",
    measure: "Ask them before and after: what got easier, and by how much?",
    use: "Offer it to five people outside your family, with an adult.",
    prove: "Ask the people who use it, or a charity or teacher, to judge if it helps.",
    last: "Keep it going for a year and train someone to carry it on.",
  },
  science: {
    try: "Ask one question and run one simple test.",
    measure: "Repeat the test and record every result, including the odd ones.",
    use: "Find someone who needs the answer, and share it with them.",
    prove: "Show your method to a science teacher, or enter a science fair.",
    last: "Turn it into a longer investigation, or start a club that runs tests.",
  },
  art: {
    try: "Design one thing for a real person.",
    measure: "Watch them use it and note what works and what doesn't.",
    use: "Make a version that other people use or see.",
    prove: "Enter a showcase or competition, or ask a designer for feedback.",
    last: "Build a body of work over a year, and show how it changed.",
  },
  business: {
    try: "Make one product and work out what it costs.",
    measure: "Track costs, price and sales for a month.",
    use: "Sell or offer it to customers outside the family, with an adult handling money.",
    prove: "Pitch it to a business teacher or an enterprise competition.",
    last: "Keep it running for a year, or hand it to a school club.",
  },
  own: {
    try: "Do the first small version of your idea.",
    measure: "Decide what would show it worked, then check.",
    use: "Find people outside your family who would use it.",
    prove: "Find someone fair who can judge it.",
    last: "Keep it going and teach someone else.",
  },
};

// The six parts of the profile, from what universities say they look for
// (official admissions pages, checked 2 Dec 2026). `icon` (a key of ICONS in
// js/dom.js, a line drawing) shows on the part's card; PART_GOAL pieces of evidence make a part well evidenced. No university
// counts pieces of evidence: the count only says when a part has enough to show.
// `examples`: real things these universities name as counting, word for word from
// the same kind of page (checked 2 Dec 2026). None of them is a whole applicant
// profile: no university publishes one. Adult has two (NTU, Harvard); do not invent more.
// An example with `summary: true` is our own short summary, not a quote (shown without
// quote marks). The Johns Hopkins ones were read twice by helper agents; the site blocks
// scripted checks, so re-check them by hand in a browser.
// `said`: word-for-word lines from official admissions pages, read 2 Dec 2026
// (docs/research/university-admissions.md). Keep them verbatim, with the page link.
export const PART_GOAL = 3;
export const PART_STATES = ["Not started", "Started", "Growing", "Well evidenced"];

export const PROFILE_PARTS = [
  {
    key: "depth",
    icon: "part_depth",
    label: "Depth",
    fills: "One or two projects kept going for about six months or more, not many short ones.",
    fillsChild: "One or two projects you keep going for six months or more.",
    firstStep: "Keep one project going for a few weeks to fill your first dot.",
    said: [
      { who: "Stanford", uni: "stanford", url: "https://admission.stanford.edu/apply/overview/", quote: "an exceptional depth of experience in one or two activities may demonstrate your passion more than minimal participation in five or six clubs." },
      { who: "Harvard (Making Caring Common)", uni: "harvard", url: "https://mcc.gse.harvard.edu/resources-for-families/5-tips-for-more-caring-college-admissions", quote: "immersive, sustained, authentically chosen" },
    ],
    examples: [
      { who: "Tufts", uni: "tufts", url: "https://admissions.tufts.edu/blogs/inside-admissions/post/extracurriculars-what-counts-4/", text: "Have you been on a sports team all of high school and made captain senior year?" },
      { who: "NUS Computing", uni: "nus", url: "https://www.comp.nus.edu.sg/admissions/faq/", text: "Focus on showing sustained commitment, genuine curiosity, and evidence of what you have learnt and done over time." },
      { who: "Johns Hopkins, Essays That Worked", uni: "jhu", url: "https://apply.jhu.edu/hopkins-insider/the-two-sides-of-america/", summary: true, text: "A student worked on the family cattle farm every summer. They began with a small job picking up pinecones, took on bigger jobs each year, and at 16 became an employee of the family cattle company." },
    ],
    why: "Stanford: depth in one or two activities may show more than joining five or six clubs. Making Caring Common: service that is sustained and chosen.",
  },
  {
    key: "beyond",
    icon: "part_beyond",
    label: "Beyond the syllabus",
    fills: "Reading, talks or tests past the syllabus, linked to a subject, and what was learned.",
    fillsChild: "Reading, talks or puzzles past what school covers, and what you learned.",
    firstStep: "Read, watch or try something past school, then tell a grown-up what you learned.",
    said: [
      { who: "LSE", uni: "lse", url: "https://www.lse.ac.uk/study-at-lse/Undergraduate/Prospective-Students/How-to-Apply/Completing-the-UCAS-form/Personal-Statement", quote: "At least 80% of the personal statement should emphasise your interest in the programme" },
      { who: "Cambridge", uni: "cambridge", url: "https://www.undergraduate.study.cam.ac.uk/super-curricular-activities", quote: "Super-curricular activities are not mandatory. However, they can help you make a competitive application." },
    ],
    examples: [
      { who: "Christ's College, Cambridge", uni: "cambridge", url: "https://www.christs.cam.ac.uk/international-students/apply/statement", text: "Relevant reading (and thinking about what you're reading!) or use of skill-development websites; science Olympiads, essay competitions, mooting, relevant work placements or volunteering." },
      { who: "Cambridge", uni: "cambridge", url: "https://www.undergraduate.study.cam.ac.uk/super-curricular-activities", text: "If you are into current affairs, listen to a news or politics podcast." },
      { who: "Johns Hopkins, Essays That Worked", uni: "jhu", url: "https://apply.jhu.edu/hopkins-insider/in-the-belly-of-the-ship/", summary: true, text: "A student spent months on policy research, interviews and water sampling to find out why a ship's crew had no treated water." },
    ],
    why: "UK universities want most of the personal statement about the subject: at least 80% at LSE. Cambridge and UCAS name super-curricular work.",
  },
  {
    key: "impact",
    icon: "part_impact",
    label: "Real impact",
    fills: "Something used by people outside the family, or a real job or family duty.",
    fillsChild: "Something people outside your family use, or a job you do for real.",
    firstStep: "Do a real job for someone, or let someone outside your family use your project.",
    said: [
      { who: "Stanford", uni: "stanford", url: "https://admission.stanford.edu/apply/overview/", quote: "You may also have work or family responsibilities. These are as important as any other extracurricular activity." },
      { who: "Yale", uni: "yale", url: "https://admissions.yale.edu/what-yale-looks-for", quote: "who invest in supporting others" },
    ],
    examples: [
      { who: "Tufts", uni: "tufts", url: "https://admissions.tufts.edu/blogs/inside-admissions/post/extracurriculars-what-counts-4/", text: "Caring for family members, helping with household chores, or even providing language translation support" },
      { who: "Tufts", uni: "tufts", url: "https://admissions.tufts.edu/blogs/inside-admissions/post/extracurriculars-what-counts-4/", text: "Sharing how you have worked to positively impact an organization or community" },
      { who: "Johns Hopkins, Essays That Worked", uni: "jhu", url: "https://apply.jhu.edu/hopkins-insider/in-the-belly-of-the-ship/", summary: true, text: "The same student led water safety sessions for the crew and petitioned a department of transportation for new rules on small vessels' access to clean water. The essay does not say whether the rules changed." },
    ],
    why: "Stanford counts work and family duties as much as any activity. Yale looks for applicants who support others. Counts most in the US and Singapore.",
  },
  {
    key: "proof",
    icon: "part_proof",
    label: "Outside proof",
    fills: "A competition entry, a showcase, or feedback from someone expert.",
    fillsChild: "A competition, a showcase, or feedback from an expert.",
    firstStep: "Enter a competition, or show your work to an expert and ask what they think.",
    said: [
      { who: "NUS", uni: "nus", url: "https://www.nus.edu.sg/oam/admissions/aptitude-based-admissions", quote: "list up to four achievements, co-curricular activities, or non-academic activities" },
      { who: "MIT (a warning)", uni: "mit", url: "https://mitadmissions.org/apply/prepare/summer/", quote: "Most summer programs admit all or most students who can pay the (often high) tuition." },
    ],
    examples: [
      { who: "NUS Computing", uni: "nus", url: "https://www.comp.nus.edu.sg/admissions/faq/", text: "Earning medals in competitions such as the National Informatics Olympiad or Singapore Mathematical Olympiad" },
      { who: "NUS Computing", uni: "nus", url: "https://www.comp.nus.edu.sg/admissions/faq/", text: "successful participation in national or international hackathons and competitions" },
    ],
    why: "UCAS names competitions. NUS asks for up to four achievements. Free, judged entries count; paying to take part proves little.",
  },
  {
    key: "voice",
    icon: "part_voice",
    label: "Own voice",
    fills: "Recordings of your child explaining the work without notes. They stay on this device and are never sent to a university.",
    fillsChild: "Recordings of you explaining your work without notes. They are just for you and your family.",
    firstStep: "Record yourself explaining a task, with no notes.",
    said: [
      { who: "Yale", uni: "yale", url: "https://admissions.yale.edu/what-yale-looks-for", quote: "If an essay doesn't sound like the person who writes it, it cannot serve very well as a personal statement." },
      { who: "LSE", uni: "lse", url: "https://www.lse.ac.uk/study-at-lse/Undergraduate/Prospective-Students/How-to-Apply/Completing-the-UCAS-form/Personal-Statement", quote: "Our Selectors look for students who can best reflect on the experiences and academic ideas they have encountered through the opportunities available to them, not those who have had the best opportunities." },
    ],
    examples: [
      { who: "Christ's College, Cambridge", uni: "cambridge", url: "https://www.christs.cam.ac.uk/international-students/apply/statement", text: "briefly revisit texts you've already read if you plan on mentioning them in your personal statement" },
    ],
    why: "Practice for what universities ask: a statement in the student's own words (Yale, Harvard, LSE) and, for some, an interview (Oxford, Cambridge).",
  },
  {
    key: "teacher",
    icon: "part_teacher",
    label: "An adult who knows the work",
    short: "Adult",
    fills: "A teacher first, or a coach or mentor, has seen the work and said what they saw. Never family.",
    fillsChild: "A teacher, coach or mentor who has seen your work and told you what they think.",
    firstStep: "Show a teacher, coach or mentor your work and ask what they think.",
    said: [
      { who: "Yale", uni: "yale", url: "https://admissions.yale.edu/what-yale-looks-for", quote: "two teachers who know you well" },
      { who: "NTU (older 2020 guide)", uni: "ntu", url: "https://www3.ntu.edu.sg/oad2/website_files/aba.pdf", quote: "not a family member or relative" },
    ],
    examples: [
      { who: "NTU (older 2020 guide)", uni: "ntu", url: "https://www3.ntu.edu.sg/oad2/website_files/aba.pdf", text: "must not be a family member or relative and preferably, though not restricted to, co-curricular activities coaches and tutors, community people whom you have had interactions with" },
      { who: "Harvard", uni: "harvard", url: "https://college.harvard.edu/admissions/apply/application-requirements", text: "Ask two teachers in different academic subjects who know you well to complete the Teacher Recommendation forms" },
    ],
    why: "Yale and MIT ask for letters from teachers who know the applicant. NTU asks for appraisals from someone who is not family.",
  },
];

// Quick ideas inside each part, one theme at a time. Each idea reuses the
// theme's example for a rung (THEME_EXAMPLES), and `then` adds the matching
// gap question (GAP_NUDGES), so there is one source for the wording.
export const PART_IDEAS = {
  depth: { rungs: ["try", "last"] },
  beyond: { rungs: ["measure"], then: "beyond" },
  impact: { rungs: ["use"] },
  proof: { rungs: ["prove"] },
  voice: { rungs: ["try"], then: "voice" },
  teacher: { rungs: ["measure"], then: "teacher" },
};

// Evidence that can be added by hand, beside rung moves and recordings.
export const EVIDENCE_KINDS = [
  { key: "beyond", label: "Beyond the syllabus", prompt: "What did you read, watch or test, and what did you learn?" },
  { key: "proof", label: "Outside proof", prompt: "What was it, and what did they say?" },
  { key: "teacher", label: "An adult saw it", prompt: "What did the teacher, coach or mentor see or say?" },
  { key: "duty", label: "Work or family duty", prompt: "What is the job or duty, how often, and what does it involve?" },
];

// Nudges for gaps that are not about the next rung.
export const GAP_NUDGES = {
  start: {
    child: "Is there one thing you'd like to keep going for months?",
    example: "Start from this term's theme, or something you already do without being asked.",
    parent: "No project yet. Let your child pick one they would keep going with. A term's experiment is a good start.",
  },
  quiet: {
    child: "Your project has gone quiet. Keep going, change it, or stop?",
    example: "Stopping is fine. It's recorded honestly.",
    parent: "The project has gone quiet. Ask whether to keep going, change it or stop, and accept the answer.",
  },
  voice: {
    child: "Can you explain your project in two minutes, with no notes?",
    example: "Record it in your Portfolio. It shows you know your own work.",
    parent: "No recording of your child explaining their work lately. Ask them to record two minutes, with no notes.",
  },
  teacher: {
    child: "Which teacher or coach would find this project interesting?",
    example: "Show them what you made, or ask one question about it.",
    parent: "No adult outside the family has seen this project. Encourage your child to show a teacher first; teachers write the references later.",
  },
  beyond: {
    child: "What could you read, watch or test that goes past what school teaches on this?",
    example: "Then say what you learned in a line or two.",
    parent: "Nothing yet beyond the syllabus. Ask what they would like to find out, and let them choose where to look. For UK universities this part matters most.",
  },
};

// Shown to the parent with the profile.
export const PROFILE_GUARDRAILS =
  "A rung counts only with dated work and your tap to confirm it. Don't pay for research programmes or placements to fill a gap. An adult arranges any outside contact. A stopped project is not a failure.";
