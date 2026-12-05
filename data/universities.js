// Universities a family can choose. Facts mirror PATHWAY_INFO.md
// (regenerate that section with: node scripts/uni_info.js).
//
// status   "verified"    read on the university's own admissions pages
//          "unverified"  taken from search summaries, or not checked
// asks     what an applicant needs, in the same rows for every university
//          (PRD J3; ASK_ROWS). Each row: text (the university's words, shortened),
//          need (an optional short label for comparing, such as "required"),
//          cutOff: "none" where the university says there is no cut-off.
//          A row left out shows "Not checked yet". A row takes the university's
//          url, UNIVERSITY_CHECKED and status unless it names source, checked, status.
// look     what the university says it looks for
// standOut the university's own advice. Leave a list empty if not checked: the
//          app then says so. Never fill gaps from memory.
// qsRank   QS World University Rankings 2027 position (from search results,
//          unverified)

export const UNIVERSITY_CHECKED = "2026-11-30";
export const UNIVERSITY_CYCLE = "2027 entry";

// The rows of PRD J3, in order.
export const ASK_ROWS = [
  { key: "grades", label: "Grades or offer" },
  { key: "tests", label: "Tests" },
  { key: "writing", label: "Writing" },
  { key: "references", label: "References" },
  { key: "interview", label: "Interview" },
  { key: "deadlines", label: "Deadlines" },
];

export const UNIVERSITIES = [
  {
    id: "mit", name: "MIT", country: "US", qsRank: "1", status: "verified",
    url: "https://mitadmissions.org/apply/",
    asks: {
      grades: { text: "No required school subjects, but you must show you can handle the field you want to study." },
      tests: { need: "required", text: "SAT or ACT is required.", cutOff: "none" },
      deadlines: { text: "Early deadline 1 November; regular deadline 4 January." },
    },
    look: ["A good match with MIT: curiosity, initiative, teamwork, hands-on creativity, willingness to take risks, and balance."],
    standOut: ["Choose quality over quantity.", "Put your heart into a few things you care about."],
  },
  {
    id: "imperial", name: "Imperial College London", country: "UK", qsRank: "2=", status: "unverified",
    url: "https://www.imperial.ac.uk/study/apply/undergraduate/",
    asks: {
      grades: { text: "Offers differ by course. Example, Chemistry: typically A*AA to A*A*A, or IB 39 to 40." },
      tests: { need: "some courses", text: "Some departments require an admissions test, such as TMUA for Mathematics." },
      deadlines: { text: "Apply through UCAS, usually by mid-January (medicine closes 15 October)." },
    },
    look: ["For Mathematics: grades, school reference, predicted grades, test results and clear motivation for the subject."],
    standOut: [],
  },
  {
    id: "stanford", name: "Stanford", country: "US", qsRank: "2=", status: "verified",
    url: "https://admission.stanford.edu/apply/",
    asks: {
      grades: { text: "Near-perfect grades in demanding courses. Recommended: four years of English and maths (including calculus), and three or more each of history, science and one language." },
      tests: { need: "required", text: "SAT or ACT is required." },
      deadlines: { text: "Early deadline 1 November; regular 5 January." },
    },
    look: ["How you would grow and contribute: academic excellence, curiosity about ideas, and impact beyond lessons."],
    standOut: [
      "Real depth in one or two activities can show more than joining five or six clubs.",
      "Take courses among the most demanding your school offers.",
    ],
  },
  {
    id: "oxford", name: "Oxford", country: "UK", qsRank: "4", status: "unverified",
    url: "https://www.ox.ac.uk/admissions/undergraduate",
    asks: {
      grades: { text: "Very high grades; the offer depends on the course." },
      tests: { need: "some courses", text: "Many courses have an admissions test." },
      writing: { need: "personal statement", text: "The personal statement and written work are considered." },
      references: { text: "References are considered." },
      interview: { need: "shortlisted", text: "Shortlisted applicants are interviewed in December." },
      deadlines: { text: "Apply through UCAS by 15 October." },
    },
    look: ["Grades, tests, written work, interviews, references and the personal statement, considered together."],
    standOut: [],
  },
  {
    id: "harvard", name: "Harvard", country: "US", qsRank: "5", status: "verified",
    url: "https://college.harvard.edu/admissions/apply",
    asks: {
      tests: { need: "required", text: "SAT or ACT is required." },
      references: { text: "Your school sends a report, a counsellor letter and your transcript." },
      deadlines: { text: "Early deadline 1 November; regular deadline 1 January." },
    },
    look: [
      "Academic achievement, what you would add to the community, special talents, and willingness to engage with different views.",
      "Harvard says there is no ideal applicant.",
    ],
    standOut: ["Start planning early. Harvard says applying early gives no advantage."],
  },
  {
    id: "cambridge", name: "Cambridge", country: "UK", qsRank: "6", status: "verified",
    url: "https://www.undergraduate.study.cam.ac.uk/apply",
    asks: {
      grades: { text: "Top grades; the exact offer depends on the course and College." },
      tests: { need: "some courses", text: "Many courses need a test, for example TMUA, ESAT, LNAT (Law) or UCAT (Medicine)." },
      interview: { need: "many applicants", text: "Many applicants are interviewed." },
      deadlines: { text: "Apply through UCAS by 15 October, then complete Cambridge's own form." },
    },
    look: ["Your own thinking, curiosity, openness to new ideas, and passion for your subject."],
    standOut: [
      "Explore your subject beyond school: reading, lectures, museums, competitions or related volunteering.",
      "What you learned matters more than how many things you did.",
      "Activities unrelated to your subject are not taken into consideration.",
    ],
  },
  {
    id: "caltech", name: "Caltech", country: "US", qsRank: "7", status: "verified",
    url: "https://www.admissions.caltech.edu/apply",
    asks: {
      grades: { text: "Four years of maths including calculus, plus physics and chemistry; biology is recommended. Four years of English." },
      tests: { need: "required", text: "SAT or ACT is required." },
      deadlines: { text: "Early deadline 1 November; regular deadline 4 January." },
    },
    look: ["Readiness for very demanding study, scholarly character and a drive for science."],
    standOut: [
      "Be yourself and show what inspires you.",
      "Show science and maths in action: projects, research, competitions or clubs.",
      "Do not keep retaking tests to chase a perfect score.",
    ],
  },
  {
    id: "eth", name: "ETH Zurich", country: "Switzerland", qsRank: "8=", status: "unverified",
    url: "https://ethz.ch/en/studies/bachelor/application.html",
    asks: {
      grades: { text: "German language requirements, met by the application deadline." },
      tests: { need: "some certificates", text: "Some certificates also require ETH's entrance examination." },
      deadlines: { text: "Applications with foreign school certificates run 1 December to 31 March." },
    },
    look: [],
    standOut: [],
  },
  {
    id: "ucl", name: "UCL", country: "UK", qsRank: "8=", status: "unverified",
    url: "https://www.ucl.ac.uk/study/prospective-students/undergraduate/how-apply",
    asks: {
      grades: { text: "A-level offers range from A*A*A to ABB, depending on the course." },
      tests: { need: "some courses", text: "Some courses need a test, such as LNAT for Law." },
    },
    look: [],
    standOut: [],
  },
  {
    id: "nus", name: "National University of Singapore", country: "Singapore", qsRank: "10", status: "unverified",
    url: "https://www.nus.edu.sg/oam",
    asks: {
      grades: { text: "Grade expectations differ by programme and change each year. IB applicants are assessed on the Diploma score; successful scores are typically very strong." },
      tests: { need: "some courses", text: "Some programmes, such as Medicine and Law, add interviews, tests or portfolios." },
      interview: { need: "some courses", text: "Some programmes, such as Medicine and Law, add interviews, tests or portfolios." },
    },
    look: ["Interest, aptitude and preparation, alongside grades."],
    standOut: ["The aptitude-based route lets you describe up to four achievements and answer short questions."],
  },
  {
    id: "lse", name: "LSE", country: "UK", status: "verified",
    url: "https://www.lse.ac.uk/study-at-lse/Undergraduate/Prospective-Students/How-to-Apply",
    asks: {
      grades: { text: "IB offers from 37 points (6 6 6 at Higher Level) to 39 points (7 6 6). A-level offers are set for each programme." },
      tests: { need: "some courses", text: "TMUA is required for some economics programmes, and LNAT for Law." },
      writing: { need: "personal statement", text: "Your personal statement is read." },
      references: { text: "A school reference is read." },
      interview: { need: "no", text: "There are no interviews." },
      deadlines: { text: "Apply through UCAS by mid-January." },
    },
    look: ["Your personal statement, achieved and predicted grades, subject mix, background and school reference."],
    standOut: [
      "Make most of your statement about your interest in the subject, and think critically about it.",
      "Go further with extra reading, lectures or podcasts.",
      "Write it yourself. LSE may reject AI-generated or copied statements.",
    ],
  },
  {
    id: "princeton", name: "Princeton", country: "US", status: "verified",
    url: "https://admission.princeton.edu/apply",
    asks: {
      grades: { text: "The most demanding courses available to you. Suggested: four years of English, maths and one language, and at least two each of lab science and history." },
      tests: { need: "required", text: "SAT or ACT is required from autumn 2028 entry." },
      deadlines: { text: "Early deadline 1 November; regular 1 January." },
    },
    look: ["Intellectual curiosity, academic excellence, and strong personal and activity achievements."],
    standOut: ["Take the most rigorous courses you can.", "Tell your own story and show what is special about you."],
  },
  {
    id: "yale", name: "Yale", country: "US", status: "verified",
    url: "https://admissions.yale.edu/what-yale-looks-for",
    asks: {
      grades: { text: "A broad range of challenging courses, done well. Your school record matters most." },
      tests: { need: "required", text: "SAT or ACT is required." },
      references: { text: "Get to know two teachers well enough to write for you." },
      deadlines: { text: "Early deadline 1 November; regular deadline 2 January." },
    },
    look: ["Who will make the most of Yale and contribute to its community, including by supporting others."],
    standOut: [
      "Challenge yourself across a wide range of subjects.",
      "Get to know two teachers well enough to write for you.",
      "Write about something that matters to you.",
    ],
  },
  {
    id: "ntu", name: "Nanyang Technological University", country: "Singapore", status: "verified",
    url: "https://www.ntu.edu.sg/admissions/undergraduate",
    asks: {
      grades: { text: "Grades differ by programme. Example, Computer Science A-level profile: about AAB/C to AAA/A. IB: a very good mix of 5s, 6s and 7s, with good Extended Essay and Theory of Knowledge grades." },
      tests: { need: "some courses", text: "Medicine also needs the UCAT." },
      deadlines: { text: "IB applications for 2027 run 15 October to 19 March." },
    },
    look: ["Academic performance first, and also exceptional talents or achievements."],
    standOut: ["The aptitude-based route: describe your achievements and send one or two appraisals."],
  },
  {
    id: "smu", name: "Singapore Management University", country: "Singapore", status: "unverified",
    url: "https://admissions.smu.edu.sg/",
    asks: {
      grades: { text: "IB applicants can apply with predicted scores confirmed by the school." },
      writing: { need: "some programmes", text: "Some programmes add an essay." },
      interview: { need: "yes", text: "Grades, activities and an interview are assessed." },
      deadlines: { text: "Applications for 2027 run 16 November to 19 March." },
    },
    look: ["Grades, activities and an interview; some programmes add an essay."],
    standOut: [],
  },
];
