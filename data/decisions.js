// Which roadmap rows are shown up front, and questions to help with each.
// The questions are discussion prompts drafted by Claude, not admissions rules.
// Edit them freely: keep 3 to 5 per entry.
//
// item   id of a roadmap row (data/pathway.js or a school file). The row
//        supplies the timing, facts and verified status.
// kind   "decide" a choice to make, "do" an action to take
// short  label on the year path
// student  the same entry for the student: what it is, why it matters, and
//          questions in their own voice

export const DECISIONS = [
  {
    item: "ns-exit-permit",
    student: {
      heading: "Travel rules from age 13",
      what: "National Service (NS) is full-time service that male Singapore citizens and permanent residents do from age 18. Before then, from age 13, trips abroad may need an exit permit (official permission) and a bond (a money guarantee).",
      why: "Knowing early means a trip is not held up by missing permission.",
      questions: [
        "Do you know of any trips abroad coming up?",
        "Have you told a parent about school trips overseas?",
        "What would you like to ask about National Service?",
      ],
    },
    kind: "do",
    short: "Exit permit",
    heading: "Check exit permit rules before overseas travel",
    questions: [
      "Which overseas trips are planned after the 13th birthday?",
      "What does CMPB currently require for trips of that length?",
      "Who will apply, and how far ahead of the first trip?",
    ],
  },
  {
    item: "tts-options",
    student: {
      heading: "Pick your (I)GCSE subjects",
      what: "(I)GCSEs are the courses you study in Years 10 and 11, with exams in Year 11. During Year 9 your school helps you choose them.",
      why: "You will spend two years on these subjects, and they can affect what you are able to study later.",
      questions: [
        "Which subjects do you enjoy even when the work is hard?",
        "What do your teachers say you do well?",
        "Can you say why you want each one?",
      ],
    },
    kind: "decide",
    short: "(I)GCSE choices",
    heading: "Which (I)GCSE subjects?",
    questions: [
      "Which subjects do they choose to spend time on without being asked?",
      "Where are they doing well now, and what do teachers say?",
      "Which later options could dropping a subject close? Ask the school.",
      "Does the mix leave time for rest, sport and their own interests?",
      "Can they explain each choice in their own words?",
    ],
  },
  {
    item: "tts-pathway-choice",
    student: {
      heading: "IB Diploma or A Levels?",
      unchecked: "The comparison of the two routes is not yet checked with your school.",
      what: "Sixth Form is Years 12 and 13, the last two years of school. Your school offers two routes. Broadly, A Levels go deeper into fewer subjects, and the IB Diploma covers a wider mix. Ask your school how they differ.",
      why: "Universities look at these results, and some courses ask for particular subjects.",
      questions: [
        "Do you like many subjects, or going deep into a few?",
        "How do you manage when several deadlines arrive together?",
        "What might you like to study after school?",
      ],
    },
    kind: "decide",
    short: "IB or A Levels",
    heading: "IB Diploma or A Levels?",
    sixthForm: true,
    questions: [
      "Do they prefer breadth across several subjects, or depth in a few?",
      "What do the likely courses and countries ask for from each route?",
      "How do they cope when several deadlines run at once?",
      "What do their teachers recommend, and why?",
      "Which would they pick on their own, and can they defend it?",
    ],
  },
  {
    item: "uk-test-choice",
    student: {
      heading: "Find out which tests you may need",
      what: "Some UK university courses ask for an extra admissions test, such as ESAT, TMUA, TARA, LNAT (for law) or UCAT (for medicine and dentistry). Which one depends on the course.",
      why: "Finding out in Year 11 leaves time to choose subjects and get ready.",
      questions: [
        "Which courses interest you most right now?",
        "Where could you check what each course asks for?",
        "Which school subjects would help with them?",
      ],
    },
    kind: "do",
    short: "Test check",
    heading: "Which admissions tests will be needed?",
    questions: [
      "Which two or three courses are they most seriously considering?",
      "What does each university's current course page require?",
      "Do their planned Sixth Form subjects cover what the test assumes?",
    ],
  },
  {
    item: "ns-registration",
    student: {
      heading: "Register for National Service",
      unchecked: "Whether deferment applies to your school is still to be confirmed.",
      what: "At age 16 and a half you register for NS. You can ask to delay it (deferment) until you finish A Levels or the IB. At some schools it may only be possible case by case. Deferment is not given for university.",
      why: "Registering and asking for deferment lets you plan Sixth Form with confidence.",
      questions: [
        "What do you want to know about the process?",
        "Which documents could you help to gather?",
        "Is there a health question you want to raise?",
      ],
    },
    kind: "do",
    short: "NS registration",
    heading: "Register for NS and apply for deferment",
    questions: [
      "Has CMPB confirmed that the Sixth Form course qualifies for deferment?",
      "Which documents does registration need, and who will gather them?",
      "Is there any health matter to raise at the medical screening?",
    ],
  },
  {
    item: "ns-applications",
    student: {
      heading: "Apply to university now, or later?",
      what: "National Service comes between school and university. Your family decides whether to apply in Year 13 and ask the university to hold your place, or to apply later. Universities differ, so each one must be checked.",
      why: "The choice changes when you apply, who writes your references and how long you wait to start.",
      questions: [
        "How sure are you about your course?",
        "What would you want to keep learning before university?",
        "What worries you about either choice?",
      ],
    },
    kind: "decide",
    short: "Apply now or later",
    heading: "Apply to university now, or after NS?",
    questions: [
      "Does each target university confirm that it will hold a place during NS?",
      "How would applying later affect references and predicted grades?",
      "How sure are they about the course they would be applying for?",
      "What is the fallback if a deferred place is refused?",
    ],
  },
  {
    item: "apply-shortlist",
    student: {
      heading: "Choose where to apply",
      what: "At the start of Year 13 you settle which universities and courses to apply for. Deadlines differ: some come in October, others in January or later.",
      why: "A settled list tells you what to prepare and by when.",
      questions: [
        "Would you be happy at every place on your list?",
        "What matters most to you about a university?",
        "What do you need to get ready first?",
      ],
    },
    kind: "decide",
    short: "Where to apply",
    heading: "Where to apply?",
    questions: [
      "Would they be glad to attend every university on the list?",
      "Do predicted grades and tests meet each course's published requirements?",
      "Which choices are ambitious, likely and safe?",
      "Can the family meet the cost of each, including living costs?",
      "Which deadline comes first, and what must be ready by then?",
    ],
  },
];

// Colour and name for each stretch of the year path.
export const PHASES = [
  { id: "explore", label: "Explore", from: 7, to: 9, student: "Try things. Notice what you enjoy." },
  { id: "courses", label: "Exam courses", from: 10, to: 11, student: "Build steady habits and ask for help early." },
  { id: "sixth", label: "Sixth Form", from: 12, to: 13, student: "Go deeper into what you chose." },
];
