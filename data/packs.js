// Library packs: one bundle of content per interest. Edit freely; adding an
// interest means adding a pack here, never changing code. Shape and rules are in
// docs/SPEC_LIBRARY_PACK.md. Film content is copied from docs/research/pack-film-video.md.
//
// DRAFTED BY CLAUDE, NOT YET REVIEWED. Every pack stays "check first" until the
// owner sets `reviewed: true`.
//
// Levels:
// - full: starters, arc, claims and opportunity cards (film; 3D printing and food
//   science added 4 Dec 2026, not yet reviewed). A full pack may carry its own
//   `stuckChips`; without them the film chips are used.
// - light: starters and arc only. No cards, no claims, "no verified local
//   partners yet". The light packs' starters are short drafts with no research
//   note behind them; check them before a child sees them.
// - fallback: generic starters by mode, for a child whose tags match no pack.
//
// Rules the tests check:
// - A milestone belongs to a rung (try or measure for starters; the same five
//   rungs as app/data/profile.js RUNGS). Starters carry rung 1 and 2 only.
// - Card and claim status is Verified, Partly or Unverified. Only Verified
//   items are shown to a child; Partly and Unverified are parent-only until the
//   parent taps "Checked". A "past example" is never something to join.
// - Light and fallback packs hold no cards and no claims.
// - Nothing names a child, a school or a gender. Shared text says "they".

// Steps that put the child's work in front of other people. The parent's "who are
// they happy to show" answer limits who these steps say to show it to, and so does
// "avoids showing work". Steps in rungs 3 to 5 reach outside the family by nature, so
// they follow the same limit without being listed. Edit this list with the steps above.
export const SHARING_STEPS = new Set([
  "Show one person", "Ask three people which they remembered and why", "Ask someone to follow it",
  "Ask the subject and one viewer what they would change", "Show two viewers", "Ask which felt better and why",
  "Show it to three people", "Ask what they read first and what they missed",
  "Ask the person who uses it what feels different", "Show it for five seconds, then ask people to draw it from memory",
  "Let them try it", "Explain the fault to someone else",
  "Ask two people to read it", "Ask where they got bored or confused", "Ask someone to explain it back",
  "Have two people read it aloud",
  "Play it for one person", "Ask a listener which was better and why", "Play it for three people",
  "Ask which one people prefer",
  "Watch three people play without helping", "Let a friend try it", "Explain it to someone",
  "Ask three people what they noticed", "Perform it for one person", "Perform it again for a second person",
  "Ask what they remembered", "Ask the others what worked and what did not",
  "Ask three people which they prefer, without saying which is which", "Make one batch for five families to try",
  "Collect a score and one comment from each",
]);

const ms = (starterId, rung, ...texts) =>
  texts.map((text, i) => ({
    id: `${starterId}-${rung}-${i + 1}`, rung, text, ...(SHARING_STEPS.has(text) ? { shares: true } : {}),
  }));

// `icon` is optional: a starter without one uses its pack's icon (names in js/dom.js).
// `short` and `teaser` are optional: the choice screen uses them instead of title and pitch.
const starter = (id, title, pitch, fits, try1, measure2, icon = null, extra = {}) => ({
  id,
  title,
  pitch,
  fits,
  ...(icon ? { icon } : {}),
  ...extra,
  milestones: [...ms(id, "try", ...try1), ...ms(id, "measure", ...measure2)],
});

// The same shape of arc for rungs 3 to 5, about six months in all.
const genericArc = (use, prove, last) => [
  { rung: "use", weeks: [9, 16], steps: use },
  { rung: "prove", weeks: [17, 22], steps: prove },
  { rung: "last", weeks: [23, 26], steps: last },
];

const NO_PARTNERS = "No verified local partners yet. We have not found verified partners for this.";

const LIGHT_GUARDRAILS = [
  "Nothing is shared outside the family without the parent's yes.",
  "No scores or ranks. Tools used are always recorded.",
];

// What a child can do first when they say where it got hard (F9 in
// docs/SPEC_DISCOVERY.md): a small win, not the whole step. Keyed by the chip's tag.
export const STUCK_STEPS = {
  "stuck:idea": "Write down three ideas, even silly ones. Pick the one that makes you smile.",
  "stuck:filming": "Film just ten seconds of it. Keep it, or do it again.",
  "stuck:editing": "Cut just the first ten seconds. Leave the rest for later.",
  "stuck:sound": "Listen once with headphones. Fix only the one bit that is hardest to hear.",
  "stuck:finishing": "Pick one small thing to fix, fix it, and stop there.",
  "stuck:showing": "Show just the first ten seconds to one person you trust.",
  "stuck:design": "Draw it on paper first with three sizes written on it. Then copy just one part into the app.",
  "stuck:printing": "Print the smallest test piece you can, just to check the printer works.",
  "stuck:fit": "Measure the gap again and print only the part that has to fit.",
  "stuck:recipe": "Make half the amount, and change nothing yet.",
  "stuck:testing": "Ask just one person to taste two versions without saying which is which.",
  "stuck:numbers": "Write down one number only: how much of the main ingredient you used.",
};

// Asked once after this many weeks with no work on a project (F11).
export const QUIET_WEEKS = 6;
export const STATUS_CHOICES = [
  { tag: "status:keep", label: "Keep going", reply: "Good. Pick it up when you are ready." },
  { tag: "status:smaller", label: "Make it smaller", reply: "Okay. Do the smallest bit you can." },
  { tag: "status:switch", label: "Try something else", reply: "Fine. It's waiting under Next up in My film. Tell your parent, and start something new on Today." },
];

export const PACK_LEVELS = ["full", "light", "fallback"];
export const STATUSES = ["Verified", "Partly", "Unverified"];
export const MODES = ["make", "perform", "build", "research", "organise"];

// ---- Film and video: the full pack ----

const film = {
  id: "film-video",
  name: "Film and video",
  level: "full",
  promise: "Make short films people want to watch.",
  version: 1,
  lastReviewed: "2026-12-03",
  draftedBy: "Claude",
  // Owner reviewed the starters, steps, small first steps and filming rules on 3 Dec 2026.
  reviewed: true,
  // The student tab for a project made from this pack.
  tabLabel: "My film",
  icon: "film",
  source: "docs/research/pack-film-video.md",
  triggerTags: ["film"],
  narrowingTags: ["format:*", "role:*"],
  ruleOutTags: [],
  toolNote:
    "The reflection asks what help or tools were used. AI tools, if used, are recorded and explained in the child's own words.",
  starters: [
    starter(
      "film-funny-scene", "A 60-second funny scene",
      "Write it, film it on a phone, and see if it makes someone laugh.",
      ["format:funny", "role:acting", "role:idea"],
      ["Write a three-line idea", "Film it on a phone", "Show one person"],
      ["Make two openings", "Ask three people which they remembered and why"],
      "smile",
      { short: "A funny scene", teaser: "60 seconds. You and a friend." },
    ),
    starter(
      "film-how-to", "A how-to for something you know",
      "Teach one thing you are good at in 60 seconds.",
      ["format:how-to", "role:presenting"],
      ["Pick one skill you are good at", "Film a 60-second lesson"],
      ["Ask someone to follow it", "Note where they got stuck", "Cut the confusing part"],
      "steps",
    ),
    starter(
      "film-mini-documentary", "A mini-documentary about one place or person nearby",
      "Show something close to home that others may not have noticed.",
      ["format:documentary", "role:filming"],
      ["Choose a subject", "Ask permission", "Film three shots and one short interview"],
      ["Compare two edits", "Ask the subject and one viewer what they would change"],
      "pin",
      { short: "A mini documentary", teaser: "A place or person near you." },
    ),
    starter(
      "film-stop-motion", "A stop-motion or animated scene",
      "Plan ten seconds on paper, then shoot it frame by frame.",
      ["format:animation"],
      ["Plan 10 seconds on paper", "Shoot it frame by frame"],
      ["Show two viewers", "Count how many understood the story without help"],
      "frames",
    ),
    starter(
      "film-music-edit", "A short edit to music",
      "Cut 30 seconds of your own footage to a track.",
      ["format:edits", "role:editing"],
      ["Cut 30 seconds of your own footage to a track you may use"],
      ["Try two pacings", "Ask which felt better and why"],
      "music",
    ),
  ],
  // The six-month arc on the five rungs (docs/SPEC_DISCOVERY.md). The student's
  // choices win; this is a suggestion. Rung 3 needs an adult to arrange it.
  arc: [
    {
      rung: "try", weeks: [1, 3], title: "Try it", blurb: "Make a first one, small.",
      steps: ["Pick a subject they care about", "Shoot a 60-second film on a phone", "Show one person"],
    },
    {
      rung: "measure", weeks: [4, 8], title: "See what works", blurb: "Two versions. Three viewers.",
      steps: [
        "Make two cuts with a different opening",
        "Ask 3 people what they remembered",
        "Write down which worked",
      ],
    },
    {
      rung: "use", weeks: [9, 16], title: "Make it for someone", blurb: "A grown-up helps you set it up.",
      steps: ["Make a short clip for someone outside the family (a club, a cause, a class, a neighbour's business); an adult arranges it"],
      need: "No curated card fits this reliably, so the partner flow is hand-built: the family finds a small outside audience.",
    },
    {
      rung: "prove", weeks: [17, 22], title: "Screen it", blurb: "Let people judge it.",
      steps: ["Show it where people can judge it: a school or club screening, a competition, or an online channel with the parent's consent"],
      need: "Competition cards below are mostly for 13 and over or unverified.",
    },
    {
      rung: "last", weeks: [23, 26], title: "Keep it going", blurb: "A series, or teach someone.",
      steps: ["Make a short series, or teach a younger child the basics", "An adult who knows the work writes a dated note"],
      need: "Adult note, planned in the partner flow.",
    },
  ],
  // Parent first. Every claim has a source or a source note, and a status.
  claims: [
    {
      id: "bls-outlook",
      text: "The US official outlook for film and video editors and camera operators is slow growth (3% for 2025 to 35 in the summary seen; another page said 4%).",
      source: "https://www.bls.gov/ooh/media-and-communication/film-and-video-editors-and-camera-operators.htm",
      sourceNote: "Bureau of Labor Statistics Occupational Outlook. Search summary only; figures conflict, open the BLS page.",
      status: "Unverified",
    },
    {
      id: "editors-employment",
      text: "One analysis of US government data found employed film and video editors fell 11.3% from May 2024 to May 2025, though median pay rose. It does not count self-employed editors, so the fall may be overstated.",
      source: null,
      sourceNote: "Secondary summary from the 2 Dec 2026 search (careerexplorer and related pages). No primary page opened.",
      status: "Unverified",
    },
    {
      id: "ai-junior-roles",
      text: "Commentary says AI is removing the routine tasks that used to justify a junior hire, and that speed matters less while judgement matters more.",
      source: null,
      sourceNote: "Blogs and vendor research. Opinion.",
      status: "Unverified",
    },
    {
      id: "adobe-june-2026",
      text: "Adobe's June 2026 research reports heavy use of generative AI in video finishing (48.6% of US video creators report substantial use for visual effects).",
      source: "https://www.adobe.com/ai/research/202606/ai-is-redistributing-creative-work.html",
      sourceNote: "Figure not verified. Adobe sells these tools.",
      status: "Unverified",
    },
    {
      id: "ilo-exposure",
      text: "The ILO says jobs exposed to generative AI are more likely to be transformed than eliminated.",
      source: null,
      sourceNote: "ILO, via search summary.",
      status: "Unverified",
    },
  ],
  claimsSummary:
    "The tools now do more of the routine editing, so ideas, taste, honest storytelling and permission matter more. We do not claim that film is a safe or a risky career.",
  // Re-checked on 4 Dec 2026 unless lastChecked is null. `round` holds the dates the
  // app reads (opens, closes, happens, ends: YYYY-MM-DD; repeats; ongoing).
  // Read on 2 Dec 2026 unless lastChecked is null. "not stated" means the page
  // read did not say. Few cards are confirmed open to a 12-year-old.
  cards: [
    {
      id: "syff",
      name: "Singapore Youth Film Festival",
      organiser: "*SCAPE",
      does: "A youth film festival with screenings and talks; short films are entered in a Student or an Open Youth category.",
      ageRule: "Student Category: 35 and below, in full-time education in Singapore. No lower age stated",
      international: "Singaporean, PR or a long-term pass holder (EP, SP, LTVP); a Student Pass is not named",
      cost: "not stated",
      nextDate: "2027 entries closed 2 Aug 2026; festival 11 to 26 Feb 2027",
      howToJoin: "https://syff.sg/singapore-youth-film-festival-2027",
      source: "https://syff.sg/singapore-youth-film-festival-2027",
      lastChecked: "2026-12-04",
      status: "Partly",
      note: "The page gives two deadlines (26 Jul and 2 Aug 2026). Good to watch in Feb 2027; the next call for entries is likely around May 2027.",
      parentVouched: false,
      fitsRung: 4,
      round: { closes: "2026-08-02", happens: "2027-02-11", ends: "2027-02-26", repeats: "yearly" },
      kind: "live",
    },
    {
      id: "make-the-cut",
      name: "Make the Cut: Keep Singapore Clean video competition",
      organiser: "Public Hygiene Council",
      does: "Make a video for the competition.",
      ageRule: "Secondary school students aged 13 to 17; individual or a team of up to 3 from the same school",
      international: "not stated",
      cost: "not stated",
      nextDate: "2026 edition; the page gives no deadline",
      howToJoin: "https://www.publichygienecouncil.sg/initiatives/make-the-cut--keep-singapore-clean-video-production-competition-2026/",
      source: "https://www.publichygienecouncil.sg/initiatives/make-the-cut--keep-singapore-clean-video-production-competition-2026/",
      lastChecked: "2026-12-04",
      status: "Partly",
      note: "Read on the official page (updated 3 Nov 2026). Not open until age 13.",
      parentVouched: false,
      fitsRung: 4,
      round: {},
      kind: "live",
    },
    {
      id: "storymakers",
      name: "StoryMakers",
      organiser: "Mental Health Film Festival Singapore",
      does: "Short films (1 to 10 minutes) on mental health themes, made in teams of at least 3.",
      ageRule: "35 and below; teams of at least 3. No lower age stated",
      international: "Yes: Singaporean, PR or a valid pass (Student Pass, EP, SP, LTVP), living in Singapore",
      cost: "not stated",
      nextDate: "2026 entries closed 7 Aug 2026; showcase Nov 2026",
      howToJoin: "https://mentalhealthfilmfest.sg/storymakers2026",
      source: "https://mentalhealthfilmfest.sg/storymakers2026",
      lastChecked: "2026-12-04",
      status: "Partly",
      note: "A heavy theme; the parent decides. The 2026 call opened in May; watch for a 2027 call around then.",
      parentVouched: false,
      fitsRung: 4,
      round: { closes: "2026-08-07", happens: "2026-11-12", repeats: "yearly" },
      kind: "live",
    },
    {
      id: "objectifs-workshop",
      name: "Digital filmmaking workshop",
      organiser: "Objectifs",
      does: "A school workshop: idea, script, storyboard, filming, editing.",
      ageRule: "not stated (run through schools: \"Media Clubs, ALP, CCA, post-exam enrichment\")",
      international: "not stated",
      cost: "not stated; contact them",
      nextDate: "none stated",
      howToJoin: "https://www.objectifs.com.sg/school-workshop-digital-filmmaking/",
      source: "https://www.objectifs.com.sg/school-workshop-digital-filmmaking/",
      lastChecked: "2026-12-02",
      status: "Partly",
      note: "A route is to ask the school to bring it in.",
      parentVouched: false,
      fitsRung: 3,
      round: { ongoing: true },
      kind: "live",
    },
    {
      id: "road-to-zero",
      name: "Road to Zero",
      organiser: "NEA and Viddsee (2022)",
      does: "Closed call for zero-waste short films; shortlisted filmmakers got funding and mentoring.",
      ageRule: "not stated (page says \"young Singaporean filmmakers\")",
      international: "not stated",
      cost: "Funded",
      nextDate: "Closed (2022); no later round shown",
      howToJoin: null,
      source: "https://www.cgs.gov.sg/youth-for-environmental-sustainability/programmes/youth-sustainability-film-prog/",
      lastChecked: "2026-12-02",
      status: "Partly",
      note: "Past example only. Shows what a cause-linked film call looks like; the site moves to the NEA website from 15 Dec 2026.",
      parentVouched: false,
      fitsRung: 4,
      round: { happens: "2022-12-31" },
      kind: "past_example",
    },
  ],
  checkedNotUsed:
    "National Youth Film Awards (a 2019 speech, out of date); ciNE65 (MINDEF; 2019 and earlier results, no 2026 round); a 2016 young filmmakers' camp listing; a UWCSEA holiday filmmaking programme that appears to be for its own community.",
  crossThemes: [
    { theme: "sustainability", how: "Subject for rung 1; the outside audience at rung 3 could be a school eco group. Road to Zero is the pattern." },
    { theme: "helping", how: "A short film for a local group; the adult note comes from the group's leader." },
    { theme: "business", how: "A product video for a family business; the owner must agree." },
  ],
  followUps: {
    core: ["F1", "F3", "F7", "F9", "F11"],
    later: ["F4", "F8", "F10", "F12"],
    spec: "docs/SPEC_DISCOVERY.md",
  },
  // Shown to the child before each new film starts, and folded on My film and
  // the parent's Child page. From docs/TRIAL_PROTOCOL.md "Safety rules"; owner
  // to agree the wording as part of reviewing this pack.
  safetyRules: [
    "Anyone you film says yes first. If they are under 18, their parent says yes too.",
    "Ask before you film inside a shop, a school or a home that isn't yours.",
    "Nothing goes online for everyone to see. You show it only to people you and your parent choose.",
    "Use only music and clips you made yourself or are allowed to use.",
    "No AI-made pictures or videos of real people.",
    "Write down the tools you used, AI tools too, in your own words.",
  ],
  guardrails: [
    "Nothing is posted publicly without the parent's yes. Filming other people needs their permission; filming at a location needs its rules checked.",
    "No scores or ranks. No \"AI-proof\" or \"AI-doomed\" wording.",
    "Music, footage and tools used are recorded; no copyrighted music in public posts.",
  ],
  review:
    "Drafted by Claude on 2 Dec 2026; starters, steps and filming rules reviewed by the owner on 3 Dec 2026. Each opportunity card still reaches the child only after the parent opens its source and taps \"Checked\".",
};

// ---- 3D design and printing: a full pack ----
// Research in docs/research/pack-3d-food.md (4 Dec 2026). Drafted by Claude; the
// owner reviews it before a child sees it.

const print3d = {
  id: "making-3d",
  name: "3D design and printing",
  level: "full",
  promise: "Design a part, print it, and make it work for a real person.",
  version: 1,
  lastReviewed: "2026-12-04",
  draftedBy: "Claude",
  reviewed: false,
  tabLabel: "My build",
  icon: "cube",
  source: "docs/research/pack-3d-food.md",
  triggerTags: ["3d"],
  narrowingTags: ["build", "design", "sport", "games"],
  ruleOutTags: [],
  toolNote:
    "The reflection asks what help or tools were used: the design app, any downloaded model, and any AI tool, each in the child's own words.",
  stuckChips: [
    { tag: "stuck:idea", label: "Idea" },
    { tag: "stuck:design", label: "Designing" },
    { tag: "stuck:printing", label: "Printing" },
    { tag: "stuck:fit", label: "It doesn't fit" },
    { tag: "stuck:finishing", label: "Finishing" },
    { tag: "stuck:showing", label: "Showing it" },
  ],
  starters: [
    starter(
      "print-fix", "Print a fix for something annoying",
      "Find one small everyday problem and print a part that solves it.",
      ["3d", "build"],
      ["Ask someone what annoys them", "Measure the thing it must fit", "Design it in a free 3D app"],
      ["Print it and test it three times", "Change one size and print again", "Let them try it"],
      "build",
      { short: "Print a fix", teaser: "One small problem. One part." },
    ),
    starter(
      "print-kit", "A holder, stand or case for your kit",
      "Design something that makes your sport or hobby kit easier to use or carry.",
      ["3d", "sport"],
      ["Pick one piece of kit", "Sketch three ideas", "Design the best one"],
      ["Print it", "Use it for two weeks and note what fails", "Ask the person who uses it what feels different"],
      "cube",
      { short: "Something for your kit", teaser: "A holder, stand or case." },
    ),
    starter(
      "print-scale", "A scale model of something real",
      "Measure a real object or building and print it small, to scale.",
      ["3d", "design"],
      ["Choose the thing and measure it", "Work out the scale"],
      ["Print it", "Compare it with the real thing and note three differences", "Fix one and print again"],
      "design",
    ),
    starter(
      "print-play", "A game piece or toy someone else plays with",
      "Design something for a younger child or a friend to play with.",
      ["3d", "games"],
      ["Ask who it is for what they would like", "Sketch it", "Design it"],
      ["Print it", "Watch three people play without helping", "Change one thing"],
      "games",
    ),
  ],
  arc: [
    {
      rung: "try", weeks: [1, 3], title: "Try it", blurb: "Print one small thing.",
      steps: ["Learn the basics of a free 3D design app", "Design and print one small part", "Show one person"],
    },
    {
      rung: "measure", weeks: [4, 8], title: "See what works", blurb: "Change one size. Test it.",
      steps: ["Print two versions with one change", "Test each one three times", "Write down which worked and why"],
    },
    {
      rung: "use", weeks: [9, 16], title: "Make it for someone", blurb: "A grown-up helps you set it up.",
      steps: ["Design and print a part for someone outside the family (a coach, a club, a neighbour); an adult arranges it"],
      need: "No curated partner yet: the family finds the person who will use it.",
    },
    {
      rung: "prove", weeks: [17, 22], title: "Show it", blurb: "Let people judge it.",
      steps: ["Show it where people can judge it: a school fair, or a design or invention competition, with the parent's consent"],
      need: "The cards below have closed rounds or unknown age rules; check before planning on one.",
    },
    {
      rung: "last", weeks: [23, 26], title: "Keep it going", blurb: "Version three, or teach someone.",
      steps: ["Make a third version from what the user said, or teach a younger child the basics", "An adult who knows the work writes a dated note"],
      need: "Adult note, planned in the partner flow.",
    },
  ],
  claims: [
    {
      id: "scs-dfs-schools",
      text: "Science Centre Singapore's Digital Fabrication Space runs its training courses for school groups only; individuals cannot register for them.",
      source: "https://www.science.edu.sg/stem-inc/digital-fabrication-space",
      sourceNote: "Read 4 Dec 2026.",
      status: "Verified",
    },
    {
      id: "sc3dp-research",
      text: "NTU runs a research centre for 3D printing (the Singapore Centre for 3D Printing), which has also run a 3D printing competition.",
      source: "https://www.ntu.edu.sg/sc3dp/news-events/news/detail/sc3dp-3d-printing-competition-winners",
      sourceNote: "Search summary only (results published Nov 2025); page not opened.",
      status: "Unverified",
    },
  ],
  claimsSummary:
    "Printers and free design apps make the making easy, so the real skill is noticing a problem, measuring carefully and changing the design after someone uses it. We make no claim about jobs in 3D printing.",
  cards: [
    {
      id: "tkkyia",
      name: "Tan Kah Kee Young Inventors' Award",
      organiser: "Tan Kah Kee Foundation, with MOE and Science Centre Singapore",
      does: "Submit an invention that is \"original, practical and which can be commercialised\".",
      ageRule: "Primary, secondary, JC, polytechnic and ITE students, alone or in a team of up to 3 (no exact age on the page)",
      international: "not stated (an NLB summary says Singaporeans and PRs)",
      cost: "not stated",
      nextDate: "2027 registration open 1 Dec 2026 to 31 Mar 2027; awards 18 Sep 2027",
      howToJoin: "https://singaporetkkf.com.sg/tkkyia/",
      source: "https://singaporetkkf.com.sg/tkkyia/",
      lastChecked: "2026-12-04",
      status: "Partly",
      note: "Open now. Ask the foundation (TKKYIA@singaporetkkf.com.sg) whether international-school students may enter.",
      parentVouched: false,
      fitsRung: 4,
      round: { opens: "2026-12-01", closes: "2027-03-31", happens: "2027-09-18", repeats: "yearly" },
      kind: "live",
    },
    {
      id: "scs-dfs",
      name: "Digital Fabrication Space",
      organiser: "Science Centre Singapore",
      does: "Prints or laser-cuts a design file you send; 3D printers can be rented by booking, after a safety orientation.",
      ageRule: "not stated; training courses are for school groups only",
      international: "not stated",
      cost: "Science Centre admission applies for rental",
      nextDate: "Weekdays in opening hours; book at least 3 working days ahead",
      howToJoin: "https://www.science.edu.sg/stem-inc/digital-fabrication-space",
      source: "https://www.science.edu.sg/stem-inc/digital-fabrication-space",
      lastChecked: "2026-12-04",
      status: "Partly",
      note: "Useful if the family has no printer. Ask whether a child may book with a parent.",
      parentVouched: false,
      fitsRung: 2,
      round: { ongoing: true },
      kind: "live",
    },
    {
      id: "nlb-makeit",
      name: "MakeIT at Libraries: 3D printing starter sessions",
      organiser: "National Library Board",
      does: "Free sessions at selected libraries on finding designs and running a 3D printer.",
      ageRule: "13 and over at most libraries (15 and over at some); NLB members only",
      international: "not stated",
      cost: "not stated",
      nextDate: "Sessions run often at Woodlands, Punggol, Jurong and Tampines; the one read was 28 Nov 2025",
      howToJoin: "https://nlb.libcal.com/event/5854765",
      source: "https://nlb.libcal.com/event/5854765",
      lastChecked: "2026-12-04",
      status: "Partly",
      note: "From age 13, so a later-years option. The session is needed before you may book the library printers.",
      parentVouched: false,
      fitsRung: 1,
      round: { ongoing: true },
      kind: "live",
    },
    {
      id: "samsung-sft",
      name: "Solve for Tomorrow",
      organiser: "Samsung Singapore",
      does: "Teams design a solution to a community problem (2026 theme: AI-driven community solutions).",
      ageRule: "Ages 12 to 18, Secondary 1 to 5 or the same levels in international schools; teams of 2 to 4 with a teacher mentor (search summary)",
      international: "Includes international schools (search summary)",
      cost: "not stated",
      nextDate: "2026 entries ran 1 Jul to 18 Sep 2026; finals early Nov 2026",
      howToJoin: "https://www.samsung.com/sg/solvefortomorrow/",
      source: "https://images.samsung.com/is/content/samsung/assets/sg/solvefortomorrow/2026/SFT26_information_pack.pdf",
      lastChecked: null,
      status: "Unverified",
      note: "The official pages did not load. Needs a school teacher as mentor; watch for a 2027 call around July.",
      parentVouched: false,
      fitsRung: 4,
      round: { opens: "2026-07-01", closes: "2026-09-18", happens: "2026-11-02", repeats: "yearly" },
      kind: "live",
    },
    {
      id: "sutd-vjc-3d",
      name: "SUTD-VJC 3D Modelling Challenge",
      organiser: "SUTD and Victoria Junior College",
      does: "A 3D design and engineering challenge for secondary students.",
      ageRule: "\"Open to all secondary school students\"; up to 3 teams per school, run by a teacher",
      international: "not stated",
      cost: "not stated",
      nextDate: "Last edition found: 2022",
      howToJoin: null,
      source: "https://sites.google.com/vjc.sg/3dmodellingcompetition/home",
      lastChecked: "2026-12-04",
      status: "Partly",
      note: "Past example only (2022, a bridge design task), unless a new round is announced.",
      parentVouched: false,
      fitsRung: 4,
      round: { closes: "2022-05-26", happens: "2022-07-15" },
      kind: "past_example",
    },
  ],
  checkedNotUsed:
    "Paid weekend 3D bootcamps on event sites (no age rules or sources to check); a UK Tinkercad challenge (likely UK schools only); polytechnic toy design competitions (old editions, unclear age).",
  crossThemes: [
    { theme: "helping", how: "Print something that makes a task easier for someone; the adult note comes from them." },
    { theme: "business", how: "Print a small product and test whether people would want it; no selling without the parent's yes." },
    { theme: "sustainability", how: "Print a part that repairs something instead of replacing it." },
  ],
  followUps: { core: ["F1", "F3", "F7", "F9", "F11"], later: ["F4", "F8", "F10", "F12"], spec: "docs/SPEC_DISCOVERY.md" },
  safetyRules: [
    "A grown-up is nearby while the printer runs. The nozzle and the bed get very hot.",
    "Keep hands out while it moves. Let a print cool before you take it off.",
    "Print in a room with fresh air, and not where anyone sleeps.",
    "No parts for a gun, and nothing a person's safety depends on. Kit holders and cases are fine with your coach's yes.",
    "Ask before using someone else's design, and say whose it is.",
    "Write down the tools you used, AI tools too, in your own words.",
  ],
  guardrails: [
    "Nothing is shared or sold outside the family without the parent's yes.",
    "No scores or ranks. Downloaded models and AI tools are recorded, never passed off as the child's own design.",
  ],
  review:
    "Drafted by Claude on 4 Dec 2026 from docs/research/pack-3d-food.md. Not yet reviewed by the owner. Each opportunity card reaches the child only after the parent opens its source and taps \"Checked\".",
};

// ---- Food science and small business: a full pack ----

const food = {
  id: "food-science",
  name: "Food science",
  level: "full",
  promise: "Test food like a scientist, and make something people want.",
  version: 1,
  lastReviewed: "2026-12-04",
  draftedBy: "Claude",
  reviewed: false,
  tabLabel: "My food lab",
  icon: "food",
  source: "docs/research/pack-3d-food.md",
  triggerTags: ["cook"],
  narrowingTags: ["research", "help:organise"],
  ruleOutTags: [],
  toolNote:
    "The reflection asks what help or tools were used: recipes followed, adults who helped, and any AI tool, each in the child's own words.",
  stuckChips: [
    { tag: "stuck:idea", label: "Idea" },
    { tag: "stuck:recipe", label: "The recipe" },
    { tag: "stuck:testing", label: "Testing it" },
    { tag: "stuck:numbers", label: "The numbers" },
    { tag: "stuck:finishing", label: "Finishing" },
    { tag: "stuck:showing", label: "Showing it" },
  ],
  starters: [
    starter(
      "food-one-change", "Change one thing in a recipe",
      "Make the same thing twice with one change, and find out what it does.",
      ["cook"],
      ["Pick a simple recipe", "Make it once exactly as written", "Write down how it looks and tastes"],
      ["Make it again, changing only one thing", "Ask three people which they prefer, without saying which is which", "Write down what changed"],
      "food",
      { short: "Change one thing", teaser: "Same recipe. One change." },
    ),
    starter(
      "food-less-sugar", "A lower-sugar version people still like",
      "Cut the sugar in a snack or drink and see if people notice.",
      ["cook", "research"],
      ["Pick a snack or drink", "Find out how much sugar it has"],
      ["Make two versions with less sugar", "Ask three people which they prefer, without saying which is which", "Work out how much sugar you cut"],
      "maths",
    ),
    starter(
      "food-snack-lab", "Snack lab: one product, five families",
      "Make one snack, write its recipe card, and test it with five families.",
      ["cook", "help:organise"],
      ["Pick one snack you make well", "Write a recipe card with every ingredient", "Work out what one costs to make"],
      ["Make one batch for five families to try", "Collect a score and one comment from each", "Change one thing"],
      "steps",
      { short: "Snack lab", teaser: "One snack. Five families." },
    ),
    starter(
      "food-why", "Find out why food does something",
      "Why does bread rise, or a cut apple go brown? Test it.",
      ["cook", "research"],
      ["Write down the question", "Plan a fair test"],
      ["Run the test three times", "Explain what you found without notes"],
      "spark",
    ),
  ],
  arc: [
    {
      rung: "try", weeks: [1, 3], title: "Try it", blurb: "Make one thing and write it down.",
      steps: ["Pick one recipe or question", "Make it and write down exactly what you did", "Let one person taste it"],
    },
    {
      rung: "measure", weeks: [4, 8], title: "See what works", blurb: "One change. Three tasters.",
      steps: ["Make two versions with one change", "Ask 3 people which they prefer, without saying which is which", "Write down which worked and why"],
    },
    {
      rung: "use", weeks: [9, 16], title: "Make it for someone", blurb: "A grown-up helps you set it up.",
      steps: ["Make a batch for a group outside the family (a club, a class, a neighbour); an adult arranges it and checks allergies first"],
      need: "No curated partner yet: the family finds the group.",
    },
    {
      rung: "prove", weeks: [17, 22], title: "Show it", blurb: "Let people judge it.",
      steps: ["Let people judge it: a school-run stall, a food or science competition, or a small test sale only after you and your parent check the rules together"],
      need: "Home-made food has selling rules in Singapore (see the claims); the parent checks them first.",
    },
    {
      rung: "last", weeks: [23, 26], title: "Keep it going", blurb: "A better version, or teach someone.",
      steps: ["Make a final version from what tasters said, or teach a younger child the recipe", "An adult who knows the work writes a dated note"],
      need: "Adult note, planned in the partner flow.",
    },
  ],
  claims: [
    {
      id: "sfa-home-food",
      text: "In Singapore, home-based food businesses need no SFA licence but must follow food safety law. They may not sell to licensed food shops, sell home-made food at temporary fairs, or offer catering.",
      source: "https://www.sfa.gov.sg/food-retail/businesses-that-currently-do-not-need-licence-permit/home-based-food-businesses/requirements-for-home-based-food-businesses",
      sourceNote: "Read 4 Dec 2026 (page updated 12 Oct 2026). It says nothing about children running one; HDB/URA home business rules also apply.",
      status: "Verified",
    },
    {
      id: "nus-fst",
      text: "Food science and technology is taught as its own degree in Singapore, for example at NUS.",
      source: "https://www.science.nus.edu.sg/annual-report-2023/food-science-and-technology",
      sourceNote: "Search summary only; page not opened.",
      status: "Unverified",
    },
  ],
  claimsSummary:
    "Cooking becomes food science when you change one thing at a time, measure, and ask tasters fairly. Selling is a later step with rules the parent checks first. We make no claim about jobs in food.",
  cards: [
    {
      id: "my-first-1000",
      name: "My First $1000",
      organiser: "East Ventures Advisory (listed by the National Youth Council)",
      does: "A youth programme for turning a business idea into a first S$1,000 of sales.",
      ageRule: "Secondary 3 and 4, JC, polytechnic and ITE students (search summary; the page says \"Singaporean youths\")",
      international: "not stated",
      cost: "No fee; teams get S$250 seed money and return it plus S$50",
      nextDate: "2026 ran 13 Mar to 30 May 2026; 2027 not announced",
      howToJoin: "https://east.vc/news/press-release/108-teams-of-singaporean-youths-begin-my-first-1000-program",
      source: "https://east.vc/news/press-release/108-teams-of-singaporean-youths-begin-my-first-1000-program",
      lastChecked: "2026-12-04",
      status: "Partly",
      note: "Not open until Secondary 3 if the rule holds. An eight-week programme.",
      parentVouched: false,
      fitsRung: 5,
      round: { happens: "2026-03-13", ends: "2026-05-30" },
      kind: "live",
    },
    {
      id: "ja-company",
      name: "Junior Achievement Company Programme",
      organiser: "Junior Achievement, through schools",
      does: "Students run a small company over about 12 weeks; every company enters the Singapore Company of the Year competition.",
      ageRule: "not stated",
      international: "Yes: international schools have entered (one won in 2025)",
      cost: "not stated",
      nextDate: "2025 Singapore round had ten teams; next round not stated",
      howToJoin: null,
      source: "https://www.nexus.edu.sg/research-thoughts/nexus-wins-junior-achievement-2025-company-of-the-year/",
      lastChecked: "2026-12-04",
      status: "Partly",
      note: "JA's own page blocked us. A route is to ask the school whether it runs it.",
      parentVouched: false,
      fitsRung: 4,
      round: {},
      kind: "live",
    },
    {
      id: "nus-food-protein",
      name: "Food Protein Analysis Workshop",
      organiser: "NUS Department of Biological Sciences",
      does: "A one-day lab comparing protein in soybeans and plant-based meat.",
      ageRule: "Pre-university students",
      international: "Yes: a separate fee for non-MOE and international schools",
      cost: "SGD 118 (MOE schools) or 148 (non-MOE and international), 2026",
      nextDate: "2026 forms closed 1 Apr 2026; workshop 5 Jun 2026",
      howToJoin: "https://www.dbs.nus.edu.sg/outreach/workshops-and-field-trips/food-protein-analysis-workshop-for-pre-u-students",
      source: "https://www.dbs.nus.edu.sg/outreach/workshops-and-field-trips/food-protein-analysis-workshop-for-pre-u-students",
      lastChecked: null,
      status: "Unverified",
      note: "Search summary only. For later years (pre-university); booked through a school. Usually forms close 1 Apr for a June workshop.",
      parentVouched: false,
      fitsRung: 4,
      round: { closes: "2026-04-01", happens: "2026-06-05", repeats: "yearly" },
      kind: "live",
    },
    {
      id: "tkkyia-food",
      name: "Tan Kah Kee Young Inventors' Award",
      organiser: "Tan Kah Kee Foundation, with MOE and Science Centre Singapore",
      does: "Submit an invention that is \"original, practical and which can be commercialised\"; a food tool or process can count.",
      ageRule: "Primary, secondary, JC, polytechnic and ITE students, alone or in a team of up to 3 (no exact age on the page)",
      international: "not stated (an NLB summary says Singaporeans and PRs)",
      cost: "not stated",
      nextDate: "2027 registration open 1 Dec 2026 to 31 Mar 2027; awards 18 Sep 2027",
      howToJoin: "https://singaporetkkf.com.sg/tkkyia/",
      source: "https://singaporetkkf.com.sg/tkkyia/",
      lastChecked: "2026-12-04",
      status: "Partly",
      note: "Open now. Same award as in the 3D pack.",
      parentVouched: false,
      fitsRung: 4,
      round: { opens: "2026-12-01", closes: "2027-03-31", happens: "2027-09-18", repeats: "yearly" },
      kind: "live",
    },
  ],
  checkedNotUsed:
    "Polytechnic food hackathons and AI food product competitions (for polytechnic and ITE students); one school's own Junior Chef competition (for its own students).",
  crossThemes: [
    { theme: "business", how: "Cost, price and a test with real tasters; selling only after the parent checks the rules." },
    { theme: "science", how: "One change at a time, measured, tested three times." },
    { theme: "helping", how: "A lower-sugar or allergy-safe version for someone who needs it." },
  ],
  followUps: { core: ["F1", "F3", "F7", "F9", "F11"], later: ["F4", "F8", "F10", "F12"], spec: "docs/SPEC_DISCOVERY.md" },
  safetyRules: [
    "A grown-up is nearby when you use the hob, the oven or sharp knives.",
    "Wash your hands, keep raw and cooked food apart, and keep cold food cold.",
    "Ask every taster about allergies first, and list every ingredient on a card.",
    "Tasters under 18 need their parent's yes.",
    "No selling until you and your parent have checked the rules together.",
    "Write down the tools you used, AI tools too, in your own words.",
  ],
  guardrails: [
    "Nothing is sold or given outside the family without the parent's yes and an allergy check.",
    "No scores or ranks. Recipes followed and AI tools are recorded.",
  ],
  review:
    "Drafted by Claude on 4 Dec 2026 from docs/research/pack-3d-food.md. Not yet reviewed by the owner. Each opportunity card reaches the child only after the parent opens its source and taps \"Checked\".",
};

// ---- Light packs: starters and arc only ----

const lightPack = (id, name, promise, tag, starters, arc) => ({
  id,
  name,
  level: "light",
  icon: id,
  promise,
  version: 1,
  lastReviewed: "2026-12-02",
  draftedBy: "Claude",
  reviewed: false,
  source: null,
  triggerTags: [tag],
  narrowingTags: [],
  ruleOutTags: [],
  starters,
  arc,
  claims: [],
  cards: [],
  crossThemes: [],
  guardrails: LIGHT_GUARDRAILS,
  partnersNote: NO_PARTNERS,
  review: "Drafted by Claude on 2 Dec 2026 with no research note behind it. Check before a child sees it.",
});

const design = lightPack(
  "design", "Design", "Design something a real person will use.", "design",
  [
    starter("design-poster", "A poster for something that matters to someone",
      "Design one poster for a real event or cause.", ["design:graphic"],
      ["Pick who it is for", "Sketch three layouts", "Make one version"],
      ["Show it to three people", "Ask what they read first and what they missed"]),
    starter("design-room", "Rearrange or redesign one space",
      "Plan a better layout for a desk, a shelf or a room.", ["design:space"],
      ["Measure the space", "Draw a plan", "Try one change"],
      ["Ask the person who uses it what feels different", "Note one thing to change"]),
    starter("design-logo", "A logo for a club, a team or an idea",
      "Make a simple mark and test whether people remember it.", ["design:graphic"],
      ["Sketch five ideas", "Pick one and draw it clean"],
      ["Show it for five seconds, then ask people to draw it from memory", "Note what they kept"]),
  ],
  genericArc(
    ["Make the design for someone outside the family, with an adult arranging it"],
    ["Show it where people can judge it, such as a school display or an online post with the parent's consent"],
    ["Make a small set, or teach a younger child the basics", "An adult who knows the work writes a dated note"],
  ),
);

const build = lightPack(
  "build", "Build and fix", "Build or fix something that works.", "build",
  [
    starter("build-fix", "Fix something that is broken at home",
      "Find out why it broke and get it working again.", ["build:fix"],
      ["Choose something safe to take apart, with an adult", "Write down what you think is wrong", "Try one fix"],
      ["Note what worked and what did not", "Explain the fault to someone else"]),
    starter("build-model", "Build a model that does one thing",
      "Make something from simple materials that moves, holds or lifts.", ["build:model"],
      ["Sketch the idea", "Build a first version"],
      ["Test it three times and write down the results", "Change one thing and test again"]),
    starter("build-gadget", "Make a small useful gadget",
      "Solve one small problem for a real person with something you make.", ["build:gadget"],
      ["Ask someone what annoys them", "Sketch a way to help", "Make a rough version"],
      ["Let them try it", "Write down what to change"]),
  ],
  genericArc(
    ["Make or fix something for someone outside the family, with an adult arranging it"],
    ["Show it where people can judge it, such as a school fair or a maker event with the parent's consent"],
    ["Keep it working for a term and write down what you learned", "An adult who knows the work writes a dated note"],
  ),
);

const write = lightPack(
  "write", "Write and tell stories", "Write something people want to read.", "write",
  [
    starter("write-short-story", "A short story in 500 words",
      "Write a complete story with a beginning, a problem and an ending.", ["write:story"],
      ["Pick a character and a problem", "Write a first draft"],
      ["Ask two people to read it", "Ask where they got bored or confused", "Rewrite one scene"]),
    starter("write-explain", "Explain one idea you love",
      "Write a one-page explanation for someone who knows nothing about it.", ["write:explain"],
      ["Choose the idea", "Write a first draft in your own words"],
      ["Ask someone to explain it back", "Fix the part they misunderstood"]),
    starter("write-script", "A short script to be read aloud",
      "Write a two-minute scene and hear it spoken.", ["write:script"],
      ["Write a three-line idea", "Write the scene"],
      ["Have two people read it aloud", "Note which lines worked"]),
  ],
  genericArc(
    ["Write something for someone outside the family, such as a school newsletter or a club, with an adult arranging it"],
    ["Share it where people can judge it, such as a school magazine or a youth writing call, with the parent's consent"],
    ["Write a short series, or help a younger child write their own", "An adult who knows the work writes a dated note"],
  ),
);

const music = lightPack(
  "music", "Music and performing", "Make music or perform for people.", "music",
  [
    starter("music-song", "Learn and perform one piece",
      "Pick a piece you want to play and perform it for one person.", ["music:perform"],
      ["Pick the piece", "Practise a little each day for two weeks", "Play it for one person"],
      ["Record it twice", "Ask a listener which was better and why"]),
    starter("music-original", "Write sixteen bars of your own",
      "Make a short original tune or beat.", ["music:compose"],
      ["Make a four-bar idea", "Extend it to sixteen bars"],
      ["Play it for three people", "Note what they hummed back"]),
    starter("music-cover", "Record your own version of a song",
      "Change the style or the instruments and record it.", ["music:record"],
      ["Pick a song you may use", "Record a first take"],
      ["Try a second arrangement", "Ask which one people prefer"]),
  ],
  genericArc(
    ["Perform or share a piece for a group outside the family, with an adult arranging it"],
    ["Perform where people can judge it, such as a school or club concert, with the parent's consent"],
    ["Prepare a short set, or teach a younger child the basics", "An adult who knows the work writes a dated note"],
  ),
);

const games = lightPack(
  "games", "Games", "Make a game other people want to play.", "games",
  [
    starter("games-board", "Design a board or card game",
      "Make a game on paper that two or more people can play.", ["games:design"],
      ["Choose one rule that makes it fun", "Make a rough version on paper"],
      ["Watch three people play without helping", "Write down where they got confused", "Change one rule"]),
    starter("games-mod", "Change a game you already play",
      "Make one change to a game that lets you, such as a custom map or rule set.", ["games:mod"],
      ["Choose a game that supports changes", "Make one small change"],
      ["Let a friend try it", "Note what they liked and what they skipped"]),
    starter("games-analysis", "Work out why a game is good",
      "Study one game and explain what makes people keep playing.", ["games:study"],
      ["Pick a game and play it with a question in mind", "Write down three things it does well"],
      ["Explain it to someone", "Test the idea by changing a rule in a simple game"]),
  ],
  genericArc(
    ["Have people outside the family play your game, with an adult arranging it"],
    ["Show it where people can judge it, such as a school club or a youth game event, with the parent's consent"],
    ["Make a second version using what you learned, or teach a younger child to make a game", "An adult who knows the work writes a dated note"],
  ),
);

// ---- Fallback: generic starters by mode, when no tags match a pack ----

const fallbackStarter = (id, mode, title, pitch, try1, measure2) => ({
  ...starter(id, title, pitch, [`mode:${mode}`], try1, measure2),
  mode,
});

const fallback = {
  id: "fallback",
  name: "Something to try",
  level: "fallback",
  icon: "spark",
  promise: "Try one small thing and see what you notice.",
  version: 1,
  lastReviewed: "2026-12-02",
  draftedBy: "Claude",
  reviewed: false,
  source: null,
  triggerTags: [],
  narrowingTags: MODES.map((m) => `mode:${m}`),
  ruleOutTags: [],
  starters: [
    fallbackStarter("fallback-make", "make", "Make something small",
      "Make one thing from start to finish, however rough.",
      ["Pick something to make", "Make a first version", "Show one person"],
      ["Make a second version", "Ask three people what they noticed"]),
    fallbackStarter("fallback-perform", "perform", "Perform something for one person",
      "Choose something to say, play or act, and do it for someone you trust.",
      ["Pick what to perform", "Practise it three times", "Perform it for one person"],
      ["Perform it again for a second person", "Ask what they remembered"]),
    fallbackStarter("fallback-build", "build", "Build or fix one thing",
      "Take on one build or repair, with an adult if it is not safe alone.",
      ["Pick something to build or fix", "Try a first version"],
      ["Test it three times", "Write down what you would change"]),
    fallbackStarter("fallback-research", "research", "Answer one question you have",
      "Pick a question and find out two ways.",
      ["Write down the question", "Find two sources or plan one test"],
      ["Run the test or compare the sources", "Explain what you found without notes"]),
    fallbackStarter("fallback-organise", "organise", "Organise something with other people",
      "Plan one small event or project that needs other people.",
      ["Pick a small thing to organise", "List who and what you need"],
      ["Run it", "Ask the others what worked and what did not"]),
  ],
  arc: genericArc(
    ["Do it for someone outside the family, with an adult arranging it"],
    ["Show it where people can judge it, with the parent's consent"],
    ["Keep it going or teach a younger child", "An adult who knows the work writes a dated note"],
  ),
  claims: [],
  cards: [],
  crossThemes: [],
  guardrails: LIGHT_GUARDRAILS,
  partnersNote: NO_PARTNERS,
  review: "Drafted by Claude on 2 Dec 2026. Check before a child sees it.",
};

// ---- What each pack is worth, before a parent says yes (PRD C1, 5 Dec 2026) ----
// Shown to the parent on Child → What can show up. `skills` are keys of the
// Skills Builder skills in data/skills.js (shown by their framework names, each
// linking to its row in Plan → Guide); `proves` are keys of the six parts in
// data/profile.js. `isnt`, `time` and `cost` are NivUNI's own words. Safety comes
// from the pack's own rules. DRAFTED BY CLAUDE · CHECK FIRST: each card stays
// marked as a draft until the owner sets `reviewed: true` on it, and the child
// sees the "helps you get good at" line (PRD F2) only after that.
// `glance` is [time, cost] in a few words, for the one-line preview on the
// folded card (6 Dec 2026); same draft status as the rest.
const value = (skills, proves, isnt, time, cost, glance) => ({ skills, proves, isnt, time, cost, glance, draftedBy: "Claude", draftedOn: "2026-12-05", reviewed: false });
export const PACK_VALUES = {
  "film-video": value(["creativity", "planning", "listening", "adapting"], ["depth", "proof", "voice"],
    "Not a commitment to a film career. A short film is a way to practise telling a story, planning, taking feedback and finishing something.",
    "About an hour or two a week, in short sessions.",
    "A phone is enough. No paid course or app is needed.",
    ["1–2 h a week", "Phone only"]),
  "making-3d": value(["problem_solving", "creativity", "adapting", "planning"], ["impact", "beyond", "proof"],
    "Not a commitment to engineering. It is a way to practise designing for a real person, testing and fixing.",
    "About two hours a week; prints can take hours, so steps spread over days.",
    "Free design apps exist. Printing needs a printer at school, a library or a paid service; costs vary.",
    ["About 2 h a week", "Needs a printer"]),
  "food-science": value(["problem_solving", "planning", "listening", "teamwork"], ["beyond", "impact", "proof"],
    "Not a commitment to cooking or catering. It is a way to practise fair tests, measuring, and making something people want.",
    "An hour or two a week, often at weekends.",
    "Ingredients for small batches. An adult is around for heat and knives.",
    ["1–2 h a week", "Small-batch ingredients"]),
  design: value(["creativity", "listening", "problem_solving", "adapting"], ["impact", "proof"],
    "Not a commitment to a design career. It is a way to practise finding out what someone needs and making it better for them.",
    "About an hour a week.",
    "Paper and pencil, or a free app.",
    ["About 1 h a week", "Free"]),
  build: value(["problem_solving", "adapting", "planning", "teamwork"], ["impact", "depth"],
    "Not a commitment to engineering or a trade. It is a way to practise working out how things work and sticking with a fix.",
    "About an hour or two a week.",
    "Tools and parts you already have; an adult for anything sharp, hot or electrical.",
    ["1–2 h a week", "Tools you have"]),
  write: value(["creativity", "speaking", "listening", "planning"], ["voice", "beyond", "proof"],
    "Not a commitment to becoming a writer. It is a way to practise saying things clearly in your own words, and taking feedback.",
    "About an hour a week, in short sessions.",
    "Free.",
    ["About 1 h a week", "Free"]),
  music: value(["creativity", "speaking", "adapting", "teamwork"], ["depth", "proof"],
    "Not a commitment to a music career. It is a way to practise regular effort, performing for people, and coming back after a bad try.",
    "Short practice most days, or an hour or two a week.",
    "An instrument or a free recording app you already have.",
    ["Short, most days", "Instrument or free app"]),
  games: value(["problem_solving", "creativity", "planning", "listening"], ["depth", "impact", "proof"],
    "Not a commitment to a games career, and not more screen time for its own sake. Making a game is a way to practise planning, testing with real players and fixing.",
    "About an hour or two a week.",
    "Free tools exist; no paid course is needed.",
    ["1–2 h a week", "Free tools"]),
};

export default {
  draftedBy: "Claude",
  draftedOn: "2026-12-02",
  packs: [film, print3d, food, design, build, write, music, games].map((p) => ({ ...p, value: PACK_VALUES[p.id] ?? null })),
  fallback,
};

// Parent-only until Verified (or the parent has tapped "Checked", kept outside
// this file). A past example is never something to join.
export const isParentOnly = (item) => item.status !== "Verified";
export const isJoinable = (card) => card.kind !== "past_example";
