// "What can I start now?" for the student view.
//
// satFacts   from College Board pages; mirrored in PATHWAY_INFO.md.
// habits and practice   drafted by Claude for a parent to review. The practice
//            questions are original and are not official SAT questions.

const checked = { status: "verified", lastVerified: "2026-11-30", source: "College Board" };

export const TOPICS = [
  {
    id: "words",
    name: "Words",
    question: "Can I start SAT vocab now?",
    answer: "Yes. Start small, with words you meet in real reading.",
    satFacts: {
      text: "Vocabulary is tested through “Words in Context”: useful, widely used words and phrases, understood from the passage around them.",
      list: [],
      ...checked,
    },
    habits: [
      "When a word stops you, guess its meaning from the sentence, then check it.",
      "Collect three new words a week, each with the sentence where you found it.",
      "Use one of them out loud in your own sentence.",
    ],
    practice: [
      {
        prompt: "The first results looked exciting, but Mei stayed ______ and ran the test twice more before telling anyone.",
        choices: ["cautious", "generous", "distant", "cheerful"],
        answer: 0,
        why: "Running the test twice more shows care before trusting a result.",
      },
      {
        prompt: "“The claim is bold, but the evidence for it is thin.” Here, “thin” is closest in meaning to:",
        choices: ["narrow", "weak", "light", "sharp"],
        answer: 1,
        why: "Thin evidence is evidence that does not support much.",
      },
    ],
  },
  {
    id: "maths",
    name: "Maths",
    question: "What maths do I need?",
    answer: "Four areas. You grow into them through school maths, so make today's topics solid.",
    // The list is the answer itself, so it is not folded away.
    showFacts: true,
    satFacts: {
      text: "The SAT Math section covers:",
      list: [
        "Algebra: linear equations, functions, inequalities and pairs of equations",
        "Advanced maths: equivalent expressions, and curved (nonlinear) equations and functions",
        "Problem-solving and data: ratios, percentages, statistics, probability and judging claims",
        "Geometry and trigonometry: area, volume, angles, triangles and circles",
      ],
      ...checked,
    },
    habits: [
      "Ask your maths teacher which topics you have met and which come next.",
      "Redo one question you got wrong, without looking at the solution.",
      "Explain one method out loud, as if teaching it.",
    ],
    practice: [
      {
        prompt: "3 notebooks cost $7.50. At the same price each, what do 8 notebooks cost?",
        choices: ["$18.00", "$20.00", "$22.50", "$60.00"],
        answer: 1,
        why: "One costs $2.50, so eight cost $20.00.",
      },
      {
        prompt: "A $40 shirt is reduced by 25%, and the new price is then reduced by 10%. What is the final price?",
        choices: ["$26.00", "$27.00", "$30.00", "$36.00"],
        answer: 1,
        why: "25% off $40 is $30. 10% off $30 is $27. The two discounts do not add to 35%.",
      },
      {
        prompt: "If 4x − 7 = 2x + 9, what is x?",
        choices: ["1", "2", "8", "16"],
        answer: 2,
        why: "Subtract 2x and add 7 to get 2x = 16, so x = 8.",
      },
    ],
  },
  {
    id: "reading",
    name: "Reading",
    question: "What reading comprehension do I need?",
    answer: "Read often, across different subjects, and say what each piece is arguing.",
    satFacts: {
      text: "Passages are short, 25 to 150 words, from:",
      list: ["Literature", "History and social studies", "Humanities", "Science"],
      ...checked,
    },
    habits: [
      "Read something you chose for 15 minutes, a few times a week.",
      "Mix stories with history and science.",
      "Afterwards, say the main point in one sentence, then one reason the writer gives.",
    ],
    passage: "Many city trees are planted for shade, but their roots need room. When paving covers the ground right up to the trunk, rain runs off instead of soaking in. Some towns now leave a wider ring of open soil around young trees. Early records suggest that these trees lose fewer leaves in dry months.",
    practice: [
      {
        prompt: "Which conclusion does the passage best support?",
        choices: [
          "A wider ring of soil may help young trees get water.",
          "Every city tree dies without a wide ring of soil.",
          "Paving helps rain reach tree roots.",
          "Towns no longer plant trees for shade.",
        ],
        answer: 0,
        why: "Open soil lets rain soak in, and those trees seem to cope better in dry months.",
      },
      {
        prompt: "What do the words “Early records suggest” tell you?",
        choices: [
          "The result is proven.",
          "The finding is promising but not yet certain.",
          "Nobody has looked at the trees.",
          "The records disagree with each other.",
        ],
        answer: 1,
        why: "“Early” and “suggest” both leave room for later evidence to change the answer.",
      },
    ],
  },
];

// Shown in place of the SAT wording when the profile does not target the US.
export const WITHOUT_SAT = {
  words: { question: "Can I build my vocabulary now?" },
  maths: { answer: "Make today's school maths solid. Later topics build on it." },
};
