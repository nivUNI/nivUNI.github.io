// Library packs: one bundle of content per interest. Edit freely; adding an
// interest means adding a pack here, never changing code. Shape and rules are in
// docs/SPEC_LIBRARY_PACK.md. Film content is copied from docs/research/pack-film-video.md.
//
// DRAFTED BY CLAUDE, NOT YET REVIEWED. Every pack stays "check first" until the
// owner sets `reviewed: true`.
//
// Levels:
// - full: starters, arc, claims and opportunity cards (film only, for now).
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
  // Read on 2 Dec 2026 unless lastChecked is null. "not stated" means the page
  // read did not say. Few cards are confirmed open to a 12-year-old.
  cards: [
    {
      id: "syff",
      name: "Singapore Youth Film Festival",
      organiser: "*SCAPE",
      does: "Watch screenings; talks and workshops for \"aspiring filmmakers\". A student category was named in search summaries.",
      ageRule: "not stated",
      international: "not stated",
      cost: "Screenings free with a code that expired 28 Jan 2026",
      nextDate: "2026 edition ran 29 Jan to 8 Feb; no 2027 edition shown",
      howToJoin: "https://scape.sg/media-entertainment/syff",
      source: "https://scape.sg/media-entertainment/syff",
      lastChecked: "2026-12-02",
      status: "Partly",
      note: "Ask *SCAPE for submission rules and age.",
      parentVouched: false,
      fitsRung: 4,
      kind: "live",
    },
    {
      id: "make-the-cut",
      name: "Make the Cut: Keep Singapore Clean video competition",
      organiser: "Public Hygiene Council",
      does: "Make a video for the competition.",
      ageRule: "School students aged 13 to 17; individual or a team of up to 3 from the same school",
      international: "not stated",
      cost: "not stated",
      nextDate: "2026 edition; later round unknown",
      howToJoin: null,
      source: null,
      lastChecked: null,
      status: "Unverified",
      note: "Search summary only; no official page found. Not open until age 13 if the rule holds.",
      parentVouched: false,
      fitsRung: 4,
      kind: "live",
    },
    {
      id: "storymakers",
      name: "StoryMakers",
      organiser: "Mental Health Film Festival Singapore",
      does: "Short films on mental health themes.",
      ageRule: "not stated",
      international: "not stated",
      cost: "not stated",
      nextDate: "not stated",
      howToJoin: "https://filmfreeway.com/StoryMakers2026",
      source: "https://filmfreeway.com/StoryMakers2026",
      lastChecked: null,
      status: "Unverified",
      note: "Page blocked, so not read. A heavy theme; the parent decides.",
      parentVouched: false,
      fitsRung: 4,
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

export default {
  draftedBy: "Claude",
  draftedOn: "2026-12-02",
  packs: [film, design, build, write, music, games],
  fallback,
};

// Parent-only until Verified (or the parent has tapped "Checked", kept outside
// this file). A past example is never something to join.
export const isParentOnly = (item) => item.status !== "Verified";
export const isJoinable = (card) => card.kind !== "past_example";
