// PRD I3: what to do next, from results. Rules, not AI. Each school subject
// family has at most one "going well" next step (a source or a pack) and one
// "could use a lift" step (a worth-growing card from data/guidance.js
// OPPORTUNITIES). A family with no rule for a side suggests nothing there,
// rather than a step with no source. Drafted by Claude · check first.

export const NEXT_STEPS_REVIEWED = false;

export const SUBJECT_FAMILIES = [
  {
    key: "maths", match: /\bmath|\bmaths\b|mathematic/i,
    stretch: {
      text: "Try an age-suitable maths challenge, such as a UKMT challenge (the Junior one is for Year 8 and below).",
      source: { label: "UKMT (entry rules to check)", url: "https://ukmt.org.uk/", checked: false },
    },
    lift: { grow: "maths" },
  },
  {
    key: "english", match: /english|literature|reading|writing|language arts/i,
    stretch: { text: "A writing project: something written for a real reader, with their feedback.", pack: "write" },
    lift: { grow: "reading" },
  },
  {
    key: "computing", match: /comput|\bict\b|coding|programming/i,
    stretch: { text: "A game project: make a small game someone else can play.", pack: "games" },
  },
  {
    key: "science", match: /science|physics|chemistry|biology/i,
    stretch: { text: "A food science project: fair tests and measuring, on something people eat.", pack: "food-science" },
  },
  {
    key: "design", match: /\bart\b|design|d ?& ?t|technology/i,
    stretch: { text: "A design project: find out what one person needs and make it better for them.", pack: "design" },
  },
  {
    key: "music", match: /music/i,
    stretch: { text: "A music project: make and share a short piece.", pack: "music" },
  },
  {
    key: "media", match: /drama|media|film/i,
    stretch: { text: "A short film project: plan it, shoot it, finish it.", pack: "film-video" },
  },
];
