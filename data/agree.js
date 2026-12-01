// "Do we agree?": the same few questions for the parent and the student,
// answered apart and then shown side by side. No scores. Drafted by Claude;
// edit freely. Keys are stored, so keep existing ones when changing wording.
//
// parent / student  the question as each one reads it
// short             the topic, shown in the side-by-side view
// ns: true          asked only on the National Service branch

export const AGREE_INTRO = {
  parent: "You and your child answer the same questions on your own. When you have both answered, the answers show side by side. There are no right answers.",
  student: "Your parent answers the same questions. When you have both answered, you will see them side by side. There are no right answers.",
};

export const AGREE_QUESTIONS = [
  {
    key: "country",
    short: "Where to study",
    parent: "Where would you like your child to study?",
    student: "Where would you like to study?",
    options: [["UK", "UK"], ["US", "US"], ["SG", "Singapore"], ["other", "Somewhere else"], ["unsure", "Not sure yet"]],
  },
  {
    key: "distance",
    short: "Distance from home",
    parent: "How far from home is fine?",
    student: "How far from home is fine?",
    options: [["near", "Close to home"], ["flight", "A few hours' flight"], ["anywhere", "Anywhere"], ["unsure", "Not sure yet"]],
  },
  {
    key: "subject",
    short: "Kind of subject",
    parent: "Which kind of subject suits your child?",
    student: "Which kind of subject do you like most?",
    options: [
      ["science", "Science and maths"],
      ["business", "Business and economics"],
      ["humanities", "History, languages and people"],
      ["arts", "Art, design and music"],
      ["unsure", "Not sure yet"],
    ],
  },
  {
    key: "matters",
    short: "What matters most",
    parent: "What matters most in choosing a university?",
    student: "What matters most to you in a university?",
    options: [
      ["course", "The course"],
      ["place", "Where it is"],
      ["cost", "The cost"],
      ["name", "Its name"],
      ["life", "Friends and life there"],
      ["unsure", "Not sure yet"],
    ],
  },
  {
    key: "pace",
    short: "Time on things outside school",
    parent: "How much should your child be doing outside school right now?",
    student: "How much do you want to be doing outside school right now?",
    options: [["less", "Less"], ["same", "About the same"], ["more", "More"], ["unsure", "Not sure"]],
  },
  {
    key: "ns",
    short: "Apply before or after National Service",
    ns: true,
    parent: "Apply to university before National Service, or after?",
    student: "Apply to university before National Service, or after?",
    options: [["before", "Before"], ["after", "After"], ["unsure", "Not sure yet"]],
  },
];
