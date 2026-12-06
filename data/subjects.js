// Standard school subject names for Plan → Results, so the same subject keeps
// the same name term after term (the trend table and next steps group by name).
// Common names across international schools: (I)GCSE, A Level, IB and the
// years before them. Not one school's option list. A subject not here is typed
// in through "Other subject". Edit freely: saved results keep their own text.

export const SUBJECT_GROUPS = [
  { group: "English and maths", subjects: [
    "English", "English Language", "English Literature", "English as a Second Language",
    "Mathematics", "Additional Mathematics", "Further Mathematics",
  ] },
  { group: "Sciences", subjects: [
    "Science", "Biology", "Chemistry", "Physics", "Environmental Systems and Societies",
  ] },
  { group: "Humanities and social sciences", subjects: [
    "Geography", "History", "Religious Studies", "Philosophy", "Global Perspectives",
    "Economics", "Business", "Psychology", "Sociology", "Politics", "Classics",
  ] },
  { group: "Languages", subjects: [
    "Mandarin Chinese", "French", "German", "Spanish", "Italian", "Japanese", "Korean",
    "Hindi", "Malay", "Tamil", "Arabic", "Latin",
  ] },
  { group: "Arts", subjects: [
    "Art and Design", "Music", "Drama", "Dance", "Film Studies", "Media Studies", "Photography",
  ] },
  { group: "Technology", subjects: [
    "Computer Science", "ICT", "Design and Technology", "Food and Nutrition",
  ] },
  { group: "Other courses", subjects: [
    "Physical Education", "Theory of Knowledge", "Extended Essay", "Extended Project",
  ] },
];

export const SUBJECTS = SUBJECT_GROUPS.flatMap((g) => g.subjects);

// The list's own spelling of a typed subject ("maths" stays as typed; "physics"
// becomes "Physics"), or null when it is not in the list.
export const standardSubject = (name) => {
  const key = String(name ?? "").trim().toLowerCase();
  return SUBJECTS.find((s) => s.toLowerCase() === key) ?? null;
};
