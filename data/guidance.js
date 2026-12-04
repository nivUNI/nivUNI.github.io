// Starter questions and strength guidance. Edit freely: new strengths, weeks or
// age bands are added here. A new strength key must also be listed in
// STRENGTH_KEYS in js/schema.js.
//
// Drafted by Claude and not yet reviewed by a teacher or counsellor.

export const REVIEW_NOTE = "Draft guidance, not yet checked by a teacher or counsellor.";

export const CAVEAT =
  "This is a first guess from a few answers. It may be wrong, and it will change as your child adds work.";

export const PARENT_QUESTIONS = [
  { key: "unprompted", label: "What does your child do when nobody asks them to?" },
  { key: "strength", label: "What strength do you see? Give an example." },
  { key: "worry", label: "What worries you most right now?" },
  { key: "success", label: "In 12 weeks, what would make you say this helped?" },
];

// The five tap questions at the top of the parent's starter form (docs/SPEC_DISCOVERY.md).
// Observed behaviour, not labels. Up to three picks each. Each option stores a
// tag; "film", "3d", "cook", "design", "build", "write", "music" and "games" are
// the trigger tags of the packs in data/packs.js. "other" and "none" are kept so the form
// remembers the answer, but they match no pack. The "avoids" question is for the
// parent only and is never shown to the student.
export const MAX_PICKS = 3;

const opt = (tag, label) => ({ tag, label });
const DOING = [
  opt("film", "Make or edit videos"), opt("design", "Draw or design"), opt("build", "Build or fix things"),
  opt("write", "Write or tell stories"), opt("music", "Music or performing"), opt("games", "Play and study games"),
  opt("research", "Read or research a topic"), opt("sport", "Sport or outdoors"),
  opt("cook", "Cook or grow things"), opt("other", "Other"),
];

export const INTEREST_PROMPTS = [
  { key: "longTime", label: "What do they do for a long time without being asked?", options: DOING },
  {
    key: "makes", label: "What do they make or change, even if it is rough?",
    options: [
      opt("film", "Videos or photos"), opt("design:art", "Drawings or digital art"), opt("write", "Stories or scripts"),
      opt("build", "Models or builds"), opt("games", "Code, mods or games"), opt("music", "Music or recordings"),
      opt("design", "Designs (clothes, rooms, logos)"), opt("3d", "3D designs or prints"), opt("cook", "Food or recipes"),
      opt("none", "Nothing yet"), opt("other", "Other"),
    ],
  },
  {
    key: "helpWith", label: "What do other people ask them for help with?",
    options: [
      opt("help:tech", "Tech or devices"), opt("help:looks", "Making something look good"),
      opt("help:explain", "Explaining ideas"), opt("help:organise", "Organising people"),
      opt("help:ideas", "Ideas and jokes"), opt("help:care", "Looking after others"),
      opt("none", "Nothing yet"), opt("other", "Other"),
    ],
  },
  {
    key: "avoids", label: "What do they avoid, or give up on quickly?", parentOnly: true,
    hint: "Only you see this. It is never shown to your child.",
    options: [
      opt("avoid:finishing", "Finishing"), opt("avoid:starting", "Starting"),
      opt("avoid:speaking", "Speaking in front of people"), opt("avoid:showing", "Showing work to others"),
      opt("avoid:team", "Working in a team"), opt("avoid:long", "Long tasks"),
      opt("avoid:maths", "Maths or numbers"), opt("avoid:reading", "Reading or writing"),
      opt("other", "Other"),
    ],
  },
  { key: "wantToTry", label: "What have they said they want to try but never have?", options: DOING },
  {
    key: "share", label: "Who are they happy to show their work to?", parentOnly: true,
    hint: "Only you see this. Nothing is shown outside the family without your yes.",
    options: [
      opt("share:nobody", "Nobody yet"), opt("share:family", "Family"), opt("share:friend", "A friend"),
      opt("share:group", "A class or club"), opt("share:online", "Online, with a grown-up"),
    ],
  },
];

// The child's own tap answers to three of the parent's questions, in "you"
// words, so the parent can see both views side by side (docs/SPEC_DISCOVERY.md,
// 4 Dec 2026). Same options and tags as the parent's, saved with who "student".
// Draft wording: the owner reviews it (docs/OPEN_ITEMS.md).
const promptFor = (key) => INTEREST_PROMPTS.find((q) => q.key === key);
export const CHILD_TAP_PROMPTS = [
  { key: "longTime", label: "What do you do for ages without anyone asking?", options: promptFor("longTime").options },
  { key: "makes", label: "What do you make or change, even if it's rough?", options: promptFor("makes").options },
  { key: "helpWith", label: "What do people ask you for help with?", options: promptFor("helpWith").options },
];

// Worth growing next: one per "avoids" answer (key = the tag after "avoid:").
// Shown to the child only once the owner sets reviewed: true on it; until then
// only the parent sees it. "Worth growing", never "weak at". Each has two or
// three reasons it matters and one small step that fits the child as they are.
// Drafted by Claude on 4 Dec 2026; no university claims. All eight reviewed by
// the owner on 4 Dec 2026. A new card starts with reviewed: false.
const growth = (key, label, why, step, reviewed = true) => ({ key, label, why, step, reviewed });
export const OPPORTUNITIES = [
  growth("team", "Working with a team", [
    "Most big projects, at school, university and work, are made by several people.",
    "You don't have to love groups. Owning one clear part of a shared project counts.",
    "Working with others brings ideas you wouldn't have had alone.",
  ], "Join one group project where you own one clear part, like making the parts or doing the sound."),
  growth("speaking", "Explaining out loud", [
    "Explaining your work out loud shows you really understand it.",
    "It gets easier with practice, starting with one person.",
  ], "Explain one thing you made to one person for two minutes."),
  growth("showing", "Showing your work", [
    "Other people's reactions help you make things better.",
    "Work someone has seen or used counts for more than work nobody sees.",
  ], "Show one rough piece to one person you trust, and ask them one question about it."),
  growth("finishing", "Finishing things", [
    "A small finished thing teaches more than a big unfinished one.",
    "Finished work is something you can show and build on.",
  ], "Pick one small thing and finish a rough version this week."),
  growth("starting", "Getting started", [
    "The first five minutes are usually the hardest part.",
    "A tiny first step makes the rest much easier.",
  ], "Set a timer for five minutes and do only the first step."),
  growth("long", "Sticking with longer tasks", [
    "Big projects are many short steps in a row.",
    "Keeping going over weeks is what turns an idea into something real.",
  ], "Split one task into three short steps and do the first one today."),
  growth("maths", "Using numbers", [
    "Numbers tell you whether something really worked.",
    "Most making, science and business uses a little maths.",
  ], "Measure one thing in your project and write the number down."),
  growth("reading", "Reading and writing", [
    "Writing down what you tried helps you remember it and explain it.",
    "Reading what others did gives you new ideas.",
  ], "Write three sentences about what you did today."),
];

export const CHILD_QUESTIONS = [
  { key: "absorbed", label: "When did you last get so into something that you lost track of time?" },
  { key: "better", label: "What did you get better at this year? How?" },
  { key: "wantToTry", label: "What would you like to try that you haven't yet?" },
];

export const MILESTONES = [
  { ages: "Ages 11–13", focus: "Notice and try" },
  { ages: "Ages 14–15", focus: "Go deeper" },
  { ages: "Ages 16–18", focus: "Choose and apply" },
];

// Every strength follows the same four weeks. Each week has the parent's step and
// question, and the child's task and question.
const week = (step, ask, task, question) => ({ step, ask, task, question });

export const STRENGTHS = [
  {
    key: "focus",
    label: "Focus",
    weeks: [
      week("Let your child choose one detailed project.", "What will it look like when it's done?",
        "Choose one detailed project.", "What will it look like when it's done?"),
      week("Agree two quiet blocks of about 30 minutes. Your child picks when.", "What helped you stay with it?",
        "Do two quiet blocks. You pick when.", "What helped you stay with it?"),
      week("Make the task a little harder, not longer.", "What did you try the second time?",
        "Add one harder part.", "What did you try the second time?"),
      week("Use the same start routine for 15 minutes of maths.", "What was the same, and what was different?",
        "Start 15 minutes of maths the way you start your project.", "What was the same, and what was different?"),
    ],
    notKnown: "Whether focus in one activity carries into others. Do not assume it will.",
  },
  {
    key: "making",
    label: "Making",
    weeks: [
      week("Let your child pick something to make for a real person.", "Who is it for, and what do they need?",
        "Pick something to make for a real person.", "Who is it for, and what do they need?"),
      week("Ask for two or three rough ideas before building.", "Which idea do you like, and why?",
        "Sketch two or three ideas.", "Which one do you like, and why?"),
      week("Help your child test a first version.", "What did the test tell you?",
        "Make a first version and test it.", "What did the test tell you?"),
      week("Ask the person it is for to try it. Go along if they are not family.", "What will you change?",
        "Let your person try it, with an adult.", "What will you change?"),
    ],
    notKnown: "Whether the interest is in the making, the topic or the person it helps.",
  },
  {
    key: "curiosity",
    label: "Curiosity",
    weeks: [
      week("Write down the questions your child asks. Let them pick one.", "Why that question?",
        "Pick one question you really want answered.", "Why that question?"),
      week("Help find two sources or one simple test.", "What do you think the answer is?",
        "Find two sources or plan one test.", "What do you think the answer is?"),
      week("Give time to run the test or compare the sources.", "What surprised you?",
        "Run your test or compare your sources.", "What surprised you?"),
      week("Let your child explain it to someone without notes.", "What do you want to know next?",
        "Explain what you found, without notes.", "What do you want to know next?"),
    ],
    notKnown: "Which subjects hold the curiosity over a whole term.",
  },
  {
    key: "persistence",
    label: "Persistence",
    weeks: [
      week("Let your child choose a goal that is just out of reach.", "How will you know you got there?",
        "Choose a goal that is a bit hard.", "How will you know you got there?"),
      week("Break the goal into small steps together.", "Which step comes first?",
        "Split your goal into small steps.", "Which step comes first?"),
      week("When progress stalls, wait before helping.", "What else could you try?",
        "When you stall, try one different way.", "What else could you try?"),
      week("Look back at the first attempt together.", "What can you do now that you couldn't before?",
        "Compare today with your first try.", "What can you do now that you couldn't before?"),
    ],
    notKnown: "Whether persistence holds when the activity was not chosen by your child.",
  },
  {
    key: "own",
    label: "My own words",
    weeks: [
      week("Let your child choose one activity that uses this strength.", "What do you want to do with it?",
        "Choose one activity you want to do.", "What do you want to do with it?"),
      week("Agree when in the week it happens. Your child picks.", "What did you enjoy?",
        "Make time for it twice this week.", "What did you enjoy?"),
      week("Add one new challenge.", "Where did you get stuck?",
        "Try one new, harder thing.", "Where did you get stuck?"),
      week("Ask your child to show someone what they did.", "Do you want more of this?",
        "Show someone what you did.", "Do you want more of this?"),
    ],
    notKnown: "Whether this strength shows up outside the activity you noticed it in.",
  },
];

// What a term's experiment can be about. A new key must also be listed in
// THEME_KEYS in js/schema.js. Ideas are written to the child.
export const THEMES = [
  { key: "sustainability", icon: "♻️", label: "Sustainability", idea: "Cut one kind of waste at home." },
  { key: "helping", icon: "🤝", label: "Helping others",
    idea: "Make an aid for something a neighbour finds awkward. Go with an adult." },
  { key: "science", icon: "🔬", label: "Science", idea: "Test a question you have asked." },
  { key: "art", icon: "🎨", label: "Art and design", idea: "Design something for a real person." },
  { key: "business", icon: "🛒", label: "Small business",
    idea: "Make, cost and offer one product, with an adult." },
  { key: "own", icon: "✏️", label: "My own", idea: "Name it and choose a first step." },
];

export const TERM_DEFAULTS = { weeks: 12, weeklyMinutes: 120 };
export const CONTACT_NOTE = "An adult arranges and attends any contact with people outside the family.";

// Shown with every strength.
export const WHEN_STUCK = "Breathe, say what you know, try one small step, then ask. Parent: wait before helping.";
export const GOOD_SIGNS = "Starts without a reminder, restarts after getting stuck, wants to show you.";
export const WHEN_TO_STOP = "Make it shorter or switch activity. Stop if it causes dread.";
