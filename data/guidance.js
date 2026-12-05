// Starter questions and strength guidance. Edit freely: new strengths, weeks or
// age bands are added here. A new strength key must also be listed in
// STRENGTH_KEYS in js/schema.js.
//
// Drafted by Claude and not yet reviewed by a teacher or counsellor.

import { SKILLS } from "./skills.js";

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
  // PRD A1 card 2 and K4 (owner, 5 Dec 2026, Q10): the eight Skills Builder names,
  // word for word, each with its "what you might notice" line from the parent
  // skills table (data/skills.js), so it reads like the child, not a framework.
  {
    key: "goodAt", label: "What have you seen them be good at?",
    options: [...SKILLS.map((s) => ({ tag: `skill:${s.key}`, label: s.name, notice: s.notice })), opt("none", "Not sure yet")],
  },
];

// ---- The 4-card first questions (PRD A1, 5 Dec 2026) ----
// One card per screen, up to 2 picks each, always with "Not sure yet". Card 1
// asks about areas, then narrows only the areas picked to the pack tags above,
// so packs still get their tags (saved under "makes"; areas under "longTime").
// Card 2 uses the Skills Builder names (the goodAt question). Card 3 words the
// existing "avoids" tags as what to grow in (parent only). Card 4 is the menu.
// Wording from the PRD draft; drafted by Claude · check first (owner to review).
export const FIRST_CARDS_REVIEWED = false;
export const FIRST_MAX_PICKS = 2;
export const NOT_SURE = { tag: "none", label: "Not sure yet" };
export const REACH_AREAS = [
  { tag: "area:hands", label: "Making things with their hands",
    narrow: [opt("build", "Models or builds"), opt("3d", "3D designs or prints"), opt("design", "Designs (clothes, rooms, logos)")] },
  { tag: "area:screens", label: "Creating on screens",
    narrow: [opt("film", "Videos or photos"), opt("design:art", "Digital art"), opt("games", "Games or code"), opt("music", "Music or recordings")] },
  { tag: "area:words", label: "Words (reading, writing, stories)",
    narrow: [opt("write", "Stories or scripts"), opt("research", "Reading up on a topic")] },
  { tag: "area:people", label: "People (organising, performing, helping)",
    narrow: [opt("help:organise", "Organising"), opt("music", "Performing"), opt("help:care", "Helping others")] },
  { tag: "area:sport", label: "Sport or the outdoors", narrow: [] },
  // One kind only: picking the area is enough, so no follow-up is asked.
  { tag: "area:food", label: "Food, plants or animals", narrow: [opt("cook", "Cooking or growing")] },
];
// PRD B3: what the child can pick for "I'd like to try…", in "you" words. Areas,
// never pack names, so the list shows nothing of the parent's menu. Drafted by
// Claude · check first (owner to review).
export const CHILD_TRY_OPTIONS = [
  "Making things with my hands", "Creating on screens", "Words (reading, writing, stories)",
  "People (organising, performing, helping)", "Sport or the outdoors", "Food, plants or animals",
];
export const GROW_OPTIONS = [
  opt("avoid:finishing", "Finishing what they start"), opt("avoid:starting", "Starting without a push"),
  opt("avoid:speaking", "Speaking up"), opt("avoid:showing", "Sharing their work"),
  opt("avoid:team", "Working with others"), opt("avoid:long", "Sticking with longer tasks"),
  opt("avoid:maths", "Confidence with numbers"), opt("avoid:reading", "Reading and writing"),
];
export const FIRST_CARDS = [
  { key: "reach", title: "In free time, what do they reach for?", why: "So the first ideas start from what they already enjoy." },
  { key: "goodAt", title: "What have you seen them be good at?", why: "Skill names schools use (Skills Builder), so the start and the projects speak one language." },
  { key: "grow", title: "What would you like them to grow in?", why: "Only you see this. It sets the pace of steps; your child is never told it as a weakness." },
  { key: "menu", title: "Which ideas can show up for them?", why: "Your child only sees ideas you allow, and chooses from those. You can change this any time in Child." },
];
export const FIRST_OWN_WORDS = "Anything else about them, in your own words? (optional)";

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
// A skill's four weeks, written flat: four groups of (step, ask, task, question), then notKnown.
const skillGuide = (key, ...texts) => ({
  key,
  label: SKILLS.find((s) => s.key === key).name,
  weeks: [0, 4, 8, 12].map((i) => week(texts[i], texts[i + 1], texts[i + 2], texts[i + 3])),
  notKnown: texts[16],
  draft: true,
});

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
  // The eight Skills Builder skills (PRD A1 card 2, K4). The label is the
  // framework's name, word for word; every week below is NivUNI's own wording.
  // Drafted by Claude on 5 Dec 2026 · check first (owner to review).
  skillGuide("listening", "Ask your child to choose one thing they want to get better at, from someone who knows more.", "Who could you learn this from?",
    "Pick one thing to learn from someone who knows more.", "Who could you learn it from?",
    "Let them ask that person for one piece of feedback. Stay out of the conversation.", "What did they say, in your own words?",
    "Ask for one piece of feedback on your work.", "What did they say, in your own words?",
    "Give time to change one thing because of the feedback.", "What did you change, and why?",
    "Change one thing because of what you heard.", "What did you change, and why?",
    "Ask your child to explain back what someone else thinks, before they disagree.", "What was their best point?",
    "Explain someone else's view back to them before you give yours.", "What was their best point?",
    "Whether listening shows up with adults outside the family as well as at home."),
  skillGuide("speaking", "Ask your child to explain their project to you in two minutes. Listen; don't correct.", "What's the one thing you want me to remember?",
    "Explain your project to someone in two minutes.", "What's the one thing you want them to remember?",
    "Ask them to record a short voice note about what they did this week.", "What would you say differently next time?",
    "Record a short voice note about what you did this week.", "What would you say differently next time?",
    "Help them explain it to an adult who doesn't know the work. Go along if they are not family.", "What did they ask you?",
    "Explain your work to an adult who doesn't know it.", "What did they ask you?",
    "Let them answer one question about it without notes.", "What was easy to explain, and what was hard?",
    "Answer one question about your work without notes.", "What was easy to explain, and what was hard?",
    "Whether speaking comes easily only about topics your child already loves."),
  skillGuide("problem_solving", "Let your child pick one real problem at home or in their project.", "What exactly is going wrong?",
    "Pick one real problem in your project or at home.", "What exactly is going wrong?",
    "Ask for two different ways to fix it before trying one.", "Which way will you try first, and why?",
    "Think of two ways to fix it before you start.", "Which way will you try first, and why?",
    "When the first fix fails, wait before helping.", "What did the failed try tell you?",
    "Try one fix. If it fails, try the other.", "What did the failed try tell you?",
    "Ask them to explain the fix to someone else.", "How would you spot this problem sooner next time?",
    "Explain your fix to someone.", "How would you spot this problem sooner next time?",
    "Whether problem solving in one area, such as games or building, carries into schoolwork."),
  skillGuide("creativity", "Let your child make something nobody asked for, however small.", "Where did the idea come from?",
    "Make one small thing nobody asked you to make.", "Where did the idea come from?",
    "Ask for three rough ideas before they choose one.", "Which idea surprised you?",
    "Write or sketch three rough ideas, then pick one.", "Which idea surprised you?",
    "Encourage them to change one rule of how it's normally done.", "What did you change, and did it work?",
    "Change one thing about how it's normally done.", "What did you change, and did it work?",
    "Ask them to show it to someone and hear their reaction.", "What would you try next?",
    "Show it to someone and listen to what they say.", "What would you try next?",
    "Whether the creativity is in the ideas, the making or the topic."),
  skillGuide("adapting", "Let your child choose something a bit hard, where a first try may fail.", "What will you do if it doesn't work first time?",
    "Pick something a bit hard to try.", "What will you do if it doesn't work first time?",
    "When a try goes badly, say nothing for a minute.", "What went wrong, in one sentence?",
    "After a bad try, write one sentence on what went wrong.", "What went wrong, in one sentence?",
    "Ask them to try again a different way, not the same way harder.", "What did you change?",
    "Try again a different way.", "What did you change?",
    "Look back together at the first try and the latest one.", "What helped you keep going?",
    "Compare your first try with your latest.", "What helped you keep going?",
    "Whether bouncing back holds when the activity was not your child's choice."),
  skillGuide("planning", "Ask your child to set one goal they could finish in about four weeks.", "How will you know it's done?",
    "Set one goal you could finish in about four weeks.", "How will you know it's done?",
    "Help them split it into steps, then let them put the steps in order.", "Which step comes first?",
    "Split your goal into steps and put them in order.", "Which step comes first?",
    "Ask them to check their plan halfway and change it if needed.", "What took longer than you thought?",
    "Check your plan halfway. Change it if you need to.", "What took longer than you thought?",
    "Let them finish and compare the result with the plan.", "What would you plan differently?",
    "Finish, then compare what happened with your plan.", "What would you plan differently?",
    "Whether planning sticks without a reminder from you."),
  skillGuide("leadership", "Let your child invite one person to help with something they care about.", "What part would you ask them to do?",
    "Ask one person to help with something you care about.", "What part would you ask them to do?",
    "Let them explain the goal to the helper. Stay in the background.", "How did you make the goal clear?",
    "Explain the goal to your helper.", "How did you make the goal clear?",
    "Encourage them to help a younger child or a newer person learn one thing.", "What did they find hard?",
    "Help someone younger or newer learn one thing.", "What did they find hard?",
    "Ask them to thank the helper and say what went well.", "What would you do differently as the leader?",
    "Thank your helper and tell them what went well.", "What would you do differently next time?",
    "Whether your child enjoys leading, or does it only when nobody else will."),
  skillGuide("teamwork", "Help your child find one group effort where they can own one clear part.", "Which part is yours?",
    "Join one group effort and own one clear part.", "Which part is yours?",
    "Ask them how their part fits with the others.", "Who do you need to talk to?",
    "Find out how your part fits with the others.", "Who do you need to talk to?",
    "When the group disagrees, let them work it out before you step in.", "What did the group decide, and how?",
    "When the group disagrees, help find a way forward.", "What did the group decide, and how?",
    "Ask them what their part added to the whole.", "What did someone else do well?",
    "Say what your part added to the whole.", "What did someone else do well?",
    "Whether teamwork comes easily in some groups but not others."),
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
