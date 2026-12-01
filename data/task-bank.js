// Starter tasks a parent can set with one tap from the parent Tasks tab.
//
// DRAFTED BY CLAUDE, NOT YET REVIEWED. Check each task (and its answer) before
// setting it, and edit or delete any that do not suit your child. The app
// shows every task here as "Drafted by Claude" until `reviewed` is true.
//
// How to edit:
// - Keep each `id` once a task is in use: the app uses it to show which
//   starter tasks were already set. A new task needs a new, unique id
//   (lower-case letters, digits and dashes).
// - `prompt` is what the student sees. Keep it to 250 words or fewer, with no
//   names or personal details (tests check both).
// - `hints` stay hidden until the student asks for one.
// - `parentNote` is for the parent only: the answer and what to listen for.
//   It becomes the task's "Note to yourself" and is never shown to the student.
// - Tasks are generic: no category, school or child. More fields (for
//   example themes or a level, for suggestions later) can be added to an item
//   without changing the ones already here.

export default {
  draftedBy: "Claude",
  draftedOn: "2026-12-01",
  pitchedAt: "Year 8 (age 12 to 13)",
  tasks: [
    {
      id: "consecutive-sums",
      title: "Sums in a row",
      durationMin: 30,
      reviewed: false,
      prompt:
        "Some numbers can be made by adding two or more whole numbers that come one after another. " +
        "For example, 9 = 4 + 5 and 9 = 2 + 3 + 4.\n\n" +
        "Find out which numbers from 1 to 30 can be made this way, and which cannot.\n\n" +
        "Then record yourself explaining the pattern in the numbers that cannot be made, and why you think it happens.",
      hints: [
        "Make a table: one row for each number, and write every way you find.",
        "Look hard at the numbers with no way at all. What do they have in common?",
      ],
      parentNote:
        "Answer: every number from 1 to 30 works except 1, 2, 4, 8 and 16 (the powers of 2). " +
        "Listen for: a clear table, spotting the doubling pattern, and an honest guess at why. " +
        "A full proof is not expected at this age; a reason such as 'an odd number of terms needs an odd factor' is a strong answer.",
    },
    {
      id: "locker-doors",
      title: "The locker corridor",
      durationMin: 30,
      reviewed: false,
      prompt:
        "A corridor has 50 closed lockers, numbered 1 to 50. Fifty students walk past, one after another.\n\n" +
        "Student 1 opens every locker. Student 2 changes every 2nd locker (closes it if open, opens it if closed). " +
        "Student 3 changes every 3rd locker, and so on, until student 50 changes only locker 50.\n\n" +
        "Which lockers are open at the end? Record yourself explaining why those ones, and not the others.",
      hints: [
        "Try it with 10 lockers first, on paper.",
        "Locker 12 is changed by students 1, 2, 3, 4, 6 and 12. How many times is that?",
      ],
      parentNote:
        "Answer: 7 lockers are open: 1, 4, 9, 16, 25, 36 and 49 (the square numbers). " +
        "Why: a locker is changed once for each of its factors, and only square numbers have an odd number of factors. " +
        "Listen for: trying a smaller case first, and the link between factors and open or closed.",
    },
    {
      id: "squares-on-a-board",
      title: "How many squares?",
      durationMin: 25,
      reviewed: false,
      prompt:
        "A chessboard has 64 small squares in an 8 by 8 grid. But there are bigger squares too: " +
        "2 by 2 squares, 3 by 3 squares, and so on, up to the whole board.\n\n" +
        "How many squares of any size are there on the board altogether?\n\n" +
        "Record yourself explaining how you counted, and how you know you did not miss any or count any twice.",
      hints: [
        "Start with a 2 by 2 board, then 3 by 3. Count carefully.",
        "On an 8 by 8 board, in how many places can a 7 by 7 square sit?",
      ],
      parentNote:
        "Answer: 204, which is 64 + 49 + 36 + 25 + 16 + 9 + 4 + 1. " +
        "Listen for: a system (counting one size at a time) rather than counting by eye, and noticing the square numbers.",
    },
    {
      id: "last-digit",
      title: "The last digit",
      durationMin: 20,
      reviewed: false,
      prompt:
        "7 × 7 = 49, so 7 to the power 2 ends in 9.\n\n" +
        "What is the last digit of 7 to the power 100? You may not use a calculator for the big powers.\n\n" +
        "Record yourself explaining your method, then say what the last digit of 3 to the power 100 would be, and why.",
      hints: [
        "Work out the last digit of 7, 7², 7³, 7⁴ and 7⁵. You only need the last digit each time.",
        "Does the pattern of last digits repeat? How often?",
      ],
      parentNote:
        "Answer: 1. The last digits of powers of 7 repeat 7, 9, 3, 1, every 4 powers, and 100 is a multiple of 4. " +
        "For 3: the cycle is 3, 9, 7, 1, so 3 to the power 100 also ends in 1. " +
        "Listen for: only tracking the last digit, and using the repeat instead of multiplying 100 times.",
    },
    {
      id: "reading-floating",
      title: "Why does a steel ship float?",
      durationMin: 20,
      reviewed: false,
      prompt:
        "Read this, then record yourself explaining it in your own words to someone younger. " +
        "End by saying one thing you would like to test or find out.\n\n" +
        "A steel bolt sinks in water, but a ship made of thousands of tonnes of steel floats. Why?\n\n" +
        "When something is put in water, it pushes some water out of the way. The water pushes back up. " +
        "This upward push is called buoyancy, and it equals the weight of the water that has been pushed aside. " +
        "Over two thousand years ago, the Greek thinker Archimedes described this idea.\n\n" +
        "A solid steel bolt is small, so it pushes aside only a little water. That little water weighs less than the bolt, " +
        "so the bolt sinks. A ship's steel is shaped into a wide hull that is mostly air inside. " +
        "The hull pushes aside a huge amount of water before it sinks very far. Once the water pushed aside weighs as much " +
        "as the whole ship, the push up matches the pull down, and the ship floats.\n\n" +
        "This is also why a loaded ship sits lower in the water than an empty one: it must push aside more water " +
        "to balance its extra weight.",
      hints: ["Try explaining it with a lump of modelling clay: a ball, then a boat shape."],
      parentNote:
        "Listen for: 'the water pushed aside' as the key idea, and why shape matters, not just the material. " +
        "A good question to test: does a ship float higher in sea water than in fresh water? (Yes: sea water is denser.)",
    },
    {
      id: "reading-opportunity-cost",
      title: "What does it really cost?",
      durationMin: 20,
      reviewed: false,
      prompt:
        "Read this, then record yourself explaining opportunity cost with an example from your own week. " +
        "Say whether you think the idea is useful, and why.\n\n" +
        "Economists say every choice has a hidden cost. It is called opportunity cost: the value of the best thing " +
        "you gave up when you chose.\n\n" +
        "Imagine you have a free Saturday afternoon. You could go to a friend's party, practise for a match, " +
        "or earn some money helping a neighbour. If you go to the party, the price is not only the bus fare. " +
        "It is also the practice you missed, or the money you did not earn, whichever you would have picked next.\n\n" +
        "Businesses and governments face the same problem. A town council with money for one project might choose " +
        "a new library. The opportunity cost is the park, or the bus route, that could have been built instead.\n\n" +
        "Opportunity cost explains why 'free' things are rarely free. A free ticket still costs the time you spend " +
        "using it. It also explains why two sensible people can make different choices: they may value what they " +
        "give up differently.",
      hints: ["Think of the last time you had to choose between two things you wanted."],
      parentNote:
        "Listen for: naming the next-best option given up, not just the money spent. " +
        "A strong answer notices that opportunity cost is personal, because people value things differently.",
    },
    {
      id: "reading-sources",
      title: "How do we know what happened?",
      durationMin: 20,
      reviewed: false,
      prompt:
        "Read this, then record yourself answering: which kind of source would you trust more to learn about " +
        "a school sports day 50 years ago, and why? Name one way your choice could still mislead you.\n\n" +
        "Historians cannot visit the past, so they work like detectives with evidence called sources.\n\n" +
        "A primary source was made at the time: a diary, a letter, a photograph, a newspaper from that day. " +
        "A secondary source was made later by someone studying the past, such as a textbook or a documentary.\n\n" +
        "Primary sources feel closer to the truth, but they have problems too. A diary shows only what one person " +
        "saw and chose to write. A newspaper might take one side. A photograph shows one moment, chosen by the " +
        "photographer, and leaves out what was outside the frame.\n\n" +
        "Secondary sources can bring many primary sources together and give the bigger picture, but the author " +
        "has also made choices about what to include.\n\n" +
        "So historians ask questions about every source: Who made it? When? Why? Who was it for? What might it leave out? " +
        "Then they compare several sources and see where they agree and where they do not.",
      hints: ["For your answer, pick one real source you could find, such as an old photo or a school magazine."],
      parentNote:
        "Listen for: a reason for the choice (not just 'primary is better'), and a real limit of that source, " +
        "such as who made it and what it leaves out.",
    },
    {
      id: "mistake-breakfast",
      title: "Find the mistake: breakfast and grades",
      durationMin: 15,
      reviewed: false,
      prompt:
        "Read this argument. It has a mistake in its reasoning.\n\n" +
        "\"A survey of 2,000 students found that those who eat breakfast every day get higher test scores " +
        "than those who skip it. This proves that eating breakfast makes you better at tests. " +
        "Schools should make every student eat breakfast, and test scores will go up.\"\n\n" +
        "Record yourself saying: what is the mistake, why it matters, and what evidence would make the argument stronger.",
      hints: ["Could something else explain why breakfast-eaters score higher?"],
      parentNote:
        "The planted mistake: it treats a link (correlation) as proof that one thing causes the other. " +
        "Other things could explain both, such as sleep, routine or home support. " +
        "Stronger evidence: a fair test, for example comparing similar students where only breakfast changes. " +
        "Listen for: at least one other possible cause, named in their own words.",
    },
    {
      id: "mistake-percent",
      title: "Find the mistake: the half-price sale",
      durationMin: 15,
      reviewed: false,
      prompt:
        "Read this argument. It has a mistake in its reasoning.\n\n" +
        "\"A shop raised the price of a $40 game by 50%. A month later it had a sale with 50% off. " +
        "Up 50% and down 50% cancel out, so the game is back to its old price of $40. The sale is no better " +
        "and no worse than before.\"\n\n" +
        "Record yourself saying what the real sale price is, where the argument goes wrong, " +
        "and how you would explain the mistake to a friend.",
      hints: ["Work out the price after the rise first. Then take 50% off that new price."],
      parentNote:
        "Answer: $40 up 50% is $60; 50% off $60 is $30, so the sale price is $30, not $40. " +
        "The mistake: the two 50%s are of different amounts, so they do not cancel. " +
        "Listen for: working with real numbers, and saying 'percent of what?'.",
    },
    {
      id: "mistake-sample",
      title: "Find the mistake: what teenagers want",
      durationMin: 15,
      reviewed: false,
      prompt:
        "Read this argument. It has a mistake in its reasoning.\n\n" +
        "\"I asked six friends in my basketball team what they most want to do after school. " +
        "Five of them said sport. So most teenagers in the country want more sport after school, " +
        "and the government should spend its youth money on sports halls.\"\n\n" +
        "Record yourself saying what the mistake is, and how you would design a fairer survey to find out " +
        "what teenagers really want.",
      hints: ["Who was asked? Who was not asked?"],
      parentNote:
        "The planted mistake: a tiny sample that is not representative (all from a sports team), " +
        "used to make a claim about all teenagers. " +
        "Listen for: both problems (too few people, and the wrong mix of people), and a fairer design, " +
        "such as asking many teenagers chosen at random from different places.",
    },
  ],
};
