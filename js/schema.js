// Schema version 10: constructors and strict validation.
// Every record is rebuilt from known fields only, so unknown data (including
// anything resembling an API key) never enters storage or an export.

import { APP_ID, SCHEMA_VERSION } from "./version.js";

export const SEXES = ["male", "female"];
export const RESIDENCIES = ["citizen_or_PR", "other"];
export const REGIONS = ["UK", "US", "SG"];
export const SIXTH_FORMS = ["IB", "ALevel"];
export const SCHOOL_IDS = ["tanglin", "other"];
export const CUSTOM_COUNTRIES = ["US", "UK"];
export const SCHOOL_YEARS = [7, 8, 9, 10, 11, 12, 13];
export const REFLECTION_SOURCES = [
  "typed",
  "spoken_typed_by_student",
  "api_transcribed_then_edited",
  "imported_v1",
];
export const SCORE_KEYS = ["reasoning", "transparency", "counterArgs", "iteration"];
export const ALLOCATION_KEYS = ["stem", "humanities", "inquiry", "viva", "rest"];
export const COLLECTIONS = ["effort", "wellbeingChecks", "tasks", "reflections", "vivaReviews", "strengths", "terms", "doneSteps", "agreeAnswers", "projects", "profileEvents", "skippedNudges", "interests", "cardChecks", "opportunities", "packChoices", "results", "reports", "themeRequests"];
export const STARTER_KEYS = {
  // reachOther, goodAtOther, growOther: the parent's own words under the first
  // three tap cards ("Something else?", 6 Dec 2026). Missing keys load as "".
  parent: ["unprompted", "strength", "worry", "success", "reachOther", "goodAtOther", "growOther"],
  child: ["absorbed", "better", "wantToTry"],
};
// The five parent tap questions (docs/SPEC_DISCOVERY.md) and "stuck", which the
// student taps in a project. "avoids" is for the parent only and is never shown
// to the student.
// "goodAt" (5 Dec 2026, PRD A1 card 2): the Skills Builder skill keys a parent has
// seen the child be good at, tagged skill:<key>.
export const INTEREST_QUESTIONS = ["longTime", "makes", "helpWith", "avoids", "wantToTry", "share", "stuck", "status", "goodAt"];
export const INTEREST_WHO = ["parent", "student"];
const TAG_PATTERN = /^[a-z0-9][a-z0-9:_-]{0,59}$/;
// The eight Skills Builder Universal Framework 2.0 skills (PRD K4, A1) join the
// older keys, which stay so saved guesses still load.
export const SKILL_KEYS = ["listening", "speaking", "problem_solving", "creativity", "adapting", "planning", "leadership", "teamwork"];
export const STRENGTH_KEYS = ["focus", "making", "curiosity", "persistence", "own", ...SKILL_KEYS];
export const STRENGTH_STATUSES = ["guess", "kept", "changed", "dropped"];
// The child's answer to "Here's what we noticed" (docs/SPEC_DISCOVERY.md).
export const CHILD_SAYS = ["yes", "not_me"];
// Keys of the "worth growing next" list in app/data/guidance.js (OPPORTUNITIES).
export const OPPORTUNITY_KEYS = ["team", "speaking", "showing", "finishing", "starting", "long", "maths", "reading"];
export const OPPORTUNITY_STATUSES = ["guess", "dropped"];
export const THEME_KEYS = ["sustainability", "helping", "science", "art", "business", "own"];
export const RUNG_KEYS = ["try", "measure", "use", "prove", "last"];
export const PROJECT_STATUSES = ["going", "paused", "stopped"];
export const EVIDENCE_KINDS = ["rung", "beyond", "proof", "teacher", "duty"];
// The parent's menu (PRD B1): what each pack may do on the child's screens.
export const PACK_CHOICES = ["allowed", "not_now", "hidden"];
// A parent's answer to a child's "I'd like to try..." (PRD B3).
export const REQUEST_ANSWERS = ["allowed", "not_now", "talk"];
// From which school year the child sees universities (PRD J1); Year 10 unless the parent changes it.
export const DEFAULT_SHOW_UNIS_FROM = 10;
// A school report file kept on the device: types a parent may attach (PRD I2).
export const REPORT_TYPES = ["application/pdf", "image/jpeg", "image/png", "image/heic", "image/webp"];
const MAX_ANSWER = 2000;

const MAX_SHORT = 200;
const MAX_LONG = 20000;
const ID_PATTERN = /^[A-Za-z0-9_-]{1,80}$/;

export class ValidationError extends Error {
  constructor(errors) {
    super(errors.join(" "));
    this.name = "ValidationError";
    this.errors = errors;
  }
}

export function newId(prefix) {
  const bytes = new Uint8Array(12);
  globalThis.crypto.getRandomValues(bytes);
  const hex = Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  return `${prefix}-${hex}`;
}

export function nowIso() {
  return new Date().toISOString();
}

export function createFamily() {
  return { id: newId("fam"), createdAt: nowIso() };
}

export function createStarter() {
  const blank = (keys) => Object.fromEntries(keys.map((key) => [key, ""]));
  return { parent: blank(STARTER_KEYS.parent), child: blank(STARTER_KEYS.child) };
}

export function createStudent(fields = {}) {
  const now = nowIso();
  return {
    id: newId("stu"),
    nickname: "",
    sex: null,
    residency: null,
    birthMonth: null,
    schoolId: "tanglin",
    schoolName: "",
    schoolYear: null,
    schoolYearSetFor: null,
    targetRegions: [...REGIONS],
    pathway: { sixthForm: null },
    universities: [],
    customUniversities: [],
    allocation: null,
    effort: [],
    wellbeingChecks: [],
    tasks: [],
    reflections: [],
    vivaReviews: [],
    strengths: [],
    terms: [],
    doneSteps: [],
    agreeAnswers: [],
    projects: [],
    profileEvents: [],
    skippedNudges: [],
    interests: [],
    cardChecks: [],
    opportunities: [],
    packChoices: [],
    results: [],
    reports: [],
    themeRequests: [],
    showUnisFrom: DEFAULT_SHOW_UNIS_FROM,
    starter: createStarter(),
    createdAt: now,
    updatedAt: now,
    deletedAt: null,
    ...fields,
  };
}

// A deleted student keeps only what a later sync needs to propagate the removal.
export function tombstoneStudent(student) {
  const now = nowIso();
  return {
    ...createStudent(),
    id: student.id,
    targetRegions: [],
    createdAt: student.createdAt,
    updatedAt: now,
    deletedAt: now,
  };
}

function isObject(value) {
  return value !== null && typeof value === "object" && !Array.isArray(value);
}

function isIso(value) {
  return typeof value === "string" && value.length <= 40 && !Number.isNaN(Date.parse(value));
}

// Collects errors against a path so one import reports every problem at once.
function reader(source, path, errors) {
  const fail = (key, message) => {
    errors.push(`${path}.${key} ${message}.`);
  };
  const missing = (key) => source[key] === undefined || source[key] === null;

  return {
    id(key) {
      const v = source[key];
      if (typeof v === "string" && ID_PATTERN.test(v)) return v;
      fail(key, "must be an id (letters, numbers, - or _)");
      return "";
    },
    optionalId(key) {
      return missing(key) ? null : this.id(key);
    },
    text(key, max = MAX_LONG) {
      if (missing(key)) return "";
      const v = source[key];
      if (typeof v === "string" && v.length <= max) return v;
      fail(key, `must be text of at most ${max} characters`);
      return "";
    },
    shortText(key) {
      return this.text(key, MAX_SHORT);
    },
    oneOf(key, allowed) {
      const v = source[key];
      if (allowed.includes(v)) return v;
      fail(key, `must be one of: ${allowed.join(", ")}`);
      return allowed[0];
    },
    nullableOneOf(key, allowed) {
      return missing(key) ? null : this.oneOf(key, allowed);
    },
    number(key, min, max) {
      const v = source[key];
      if (typeof v === "number" && Number.isFinite(v) && v >= min && v <= max) return v;
      fail(key, `must be a number from ${min} to ${max}`);
      return min;
    },
    nullableNumber(key, min, max) {
      return missing(key) ? null : this.number(key, min, max);
    },
    nullableBoolean(key) {
      if (missing(key)) return null;
      if (typeof source[key] === "boolean") return source[key];
      fail(key, "must be true, false or empty");
      return null;
    },
    iso(key) {
      if (isIso(source[key])) return source[key];
      fail(key, "must be a date and time");
      return new Date(0).toISOString();
    },
    nullableIso(key) {
      return missing(key) ? null : this.iso(key);
    },
    textList(key, maxItems = 20) {
      if (missing(key)) return [];
      const v = source[key];
      if (Array.isArray(v) && v.length <= maxItems && v.every((s) => typeof s === "string" && s.length <= MAX_LONG)) {
        return [...v];
      }
      fail(key, "must be a list of text");
      return [];
    },
  };
}

function stamps(r) {
  return { updatedAt: r.iso("updatedAt"), deletedAt: r.nullableIso("deletedAt") };
}

const ENTRY_BUILDERS = {
  // A project the student keeps going over months. date is the start.
  projects(r, source, path, errors) {
    const name = r.shortText("name");
    if (!name.trim()) errors.push(`${path}.name is missing.`);
    return {
      id: r.id("id"),
      date: r.iso("date"),
      name,
      theme: r.oneOf("theme", THEME_KEYS),
      subject: r.shortText("subject"),
      status: r.oneOf("status", PROJECT_STATUSES),
      // The pack (medium) and starter this project was made from, if any: ids
      // from app/data/packs.js. A pack is a medium; the theme is the topic.
      pack: r.optionalId("pack"),
      starter: r.optionalId("starter"),
    };
  },
  // A card (app/data/packs.js) the parent opened and checked, so the child may see it.
  // Removing the check marks the record deleted, which takes it back to parent-only.
  cardChecks(r) {
    // pickedAt: when the child said they want to try it (empty until they do).
    return { id: r.id("id"), date: r.iso("date"), cardId: r.id("cardId"), packId: r.id("packId"), pickedAt: r.nullableIso("pickedAt") };
  },
  // The parent's menu choice for one pack (PRD B1). One live record per pack.
  packChoices(r) {
    return { id: r.id("id"), date: r.iso("date"), packId: r.id("packId"), choice: r.oneOf("choice", PACK_CHOICES) };
  },
  // One subject's result for one term, typed by the parent (PRD I1), with an
  // optional outside measure next to it (K1). Parent only; never sent anywhere.
  results(r, source, path, errors) {
    const subject = r.shortText("subject");
    if (!subject.trim()) errors.push(`${path}.subject is missing.`);
    return {
      id: r.id("id"),
      date: r.iso("date"),
      term: r.shortText("term"),
      subject,
      grade: r.text("grade", 40),
      note: r.text("note", MAX_ANSWER),
      otherWhat: r.shortText("otherWhat"),
      otherResult: r.text("otherResult", 40),
      otherDate: r.nullableIso("otherDate"),
    };
  },
  // A school report the parent attached (PRD I2). Only these details are here;
  // the file itself is in IndexedDB under fileKey, stays on the device, and is
  // never part of an export.
  reports(r) {
    return {
      id: r.id("id"),
      date: r.iso("date"),
      term: r.shortText("term"),
      fileName: r.text("fileName", 120),
      mimeType: r.oneOf("mimeType", REPORT_TYPES),
      bytes: r.number("bytes", 0, 1e9),
      fileKey: r.id("fileKey"),
    };
  },
  // A child's "I'd like to try..." and the parent's answer (PRD B3).
  themeRequests(r, source, path, errors) {
    const text = r.shortText("text");
    const packId = r.optionalId("packId");
    if (!text.trim() && !packId) errors.push(`${path} needs a few words or a pack.`);
    return {
      id: r.id("id"),
      date: r.iso("date"),
      text,
      packId,
      answer: r.nullableOneOf("answer", REQUEST_ANSWERS),
      answeredAt: r.nullableIso("answeredAt"),
    };
  },
  // One tag from an answer to a parent tap question. A tag with no evidence is a
  // hypothesis the child can correct. date is when it was said; who said it.
  interests(r, source, path, errors) {
    const tag = r.shortText("tag");
    if (!TAG_PATTERN.test(tag)) errors.push(`${path}.tag must be a lower-case tag such as film or format:funny.`);
    return {
      id: r.id("id"),
      date: r.iso("date"),
      tag,
      question: r.oneOf("question", INTEREST_QUESTIONS),
      who: r.oneOf("who", INTEREST_WHO),
    };
  },
  // Evidence for the profile: a rung reached, work beyond the syllabus, outside
  // proof, an adult outside the family who saw the work, or a job or family duty. Counts only once confirmed by a parent.
  profileEvents(r) {
    const kind = r.oneOf("kind", EVIDENCE_KINDS);
    const rung = r.nullableOneOf("rung", RUNG_KEYS);
    return {
      id: r.id("id"),
      date: r.iso("date"),
      projectId: r.optionalId("projectId"),
      kind,
      rung: kind === "rung" ? rung ?? RUNG_KEYS[0] : null,
      text: r.text("text", MAX_ANSWER),
      who: r.shortText("who"),
      by: r.oneOf("by", ["student", "parent"]),
      confirmed: r.nullableBoolean("confirmed") ?? false,
    };
  },
  // A nudge put off with "Not this one", so it is not shown again for a while.
  skippedNudges(r) {
    return { id: r.id("id"), date: r.iso("date"), key: r.shortText("key") };
  },
  // "Do we agree?" answers of one side: question key -> option key.
  agreeAnswers(r, source, path, errors) {
    const answers = {};
    const given = source.answers;
    if (!isObject(given) || Object.keys(given).length > 20) {
      errors.push(`${path}.answers must be a list of at most 20 answers.`);
    } else {
      for (const [key, value] of Object.entries(given)) {
        if (ID_PATTERN.test(key) && typeof value === "string" && ID_PATTERN.test(value)) answers[key] = value;
        else errors.push(`${path}.answers.${key} is not a valid answer.`);
      }
    }
    return { id: r.id("id"), who: r.oneOf("who", ["parent", "student"]), date: r.iso("date"), answers };
  },
  // A "Coming up" step the parent ticked. The id is the step's id in the data files.
  doneSteps(r) {
    return { id: r.id("id"), date: r.iso("date") };
  },
  // One term's plan: a theme, up to two experiments, weekly time and an end date.
  terms(r) {
    return {
      id: r.id("id"),
      date: r.iso("date"),
      endDate: r.iso("endDate"),
      theme: r.oneOf("theme", THEME_KEYS),
      experiments: r.textList("experiments", 2),
      weeklyMinutes: r.number("weeklyMinutes", 0, 3000),
    };
  },
  // A first guess about a strength, later kept, changed or dropped.
  strengths(r) {
    return {
      id: r.id("id"),
      date: r.iso("date"),
      key: r.oneOf("key", STRENGTH_KEYS),
      label: r.shortText("label"),
      status: r.oneOf("status", STRENGTH_STATUSES),
      // When the parent shared it with the child, and what the child said.
      sharedAt: r.nullableIso("sharedAt"),
      childSays: r.nullableOneOf("childSays", CHILD_SAYS),
    };
  },
  // One area "worth growing next", picked by the parent, shared like a strength.
  opportunities(r) {
    return {
      id: r.id("id"),
      date: r.iso("date"),
      key: r.oneOf("key", OPPORTUNITY_KEYS),
      status: r.oneOf("status", OPPORTUNITY_STATUSES),
      sharedAt: r.nullableIso("sharedAt"),
      childSays: r.nullableOneOf("childSays", CHILD_SAYS),
    };
  },
  effort(r) {
    return {
      id: r.id("id"),
      date: r.iso("date"),
      parentMins: r.number("parentMins", 0, 10000),
      studentMins: r.number("studentMins", 0, 10000),
      source: r.shortText("source"),
    };
  },
  wellbeingChecks(r) {
    return {
      id: r.id("id"),
      date: r.iso("date"),
      term: r.shortText("term"),
      stopDoing: r.text("stopDoing"),
      stress: r.nullableNumber("stress", 1, 5),
    };
  },
  tasks(r) {
    return {
      id: r.id("id"),
      title: r.shortText("title"),
      prompt: r.text("prompt"),
      domain: r.shortText("domain"),
      testSeed: r.shortText("testSeed"),
      durationMin: r.nullableNumber("durationMin", 0, 600),
      hints: r.textList("hints"),
      parentGuardrail: r.text("parentGuardrail"),
      vivaQuestions: r.textList("vivaQuestions"),
      // The starter task this was copied from (app/data/task-bank.js), if any.
      bankId: r.shortText("bankId"),
      status: r.oneOf("status", ["assigned", "done", "archived"]),
      projectId: r.optionalId("projectId"),
      rung: r.nullableOneOf("rung", RUNG_KEYS),
    };
  },
  reflections(r, source, path, errors) {
    return {
      id: r.id("id"),
      taskId: r.optionalId("taskId"),
      taskTitle: r.shortText("taskTitle"),
      date: r.iso("date"),
      durationSec: r.nullableNumber("durationSec", 0, 86400),
      audioRef: buildAudioRef(source.audioRef, `${path}.audioRef`, errors),
      q1: r.text("q1"),
      q2: r.text("q2"),
      q3: r.text("q3"),
      source: r.oneOf("source", REFLECTION_SOURCES),
      edited: r.nullableBoolean("edited") ?? false,
    };
  },
  vivaReviews(r, source, path, errors) {
    const scores = {};
    const checks = isObject(source.checks) ? source.checks : {};
    if (!isObject(source.scores)) {
      errors.push(`${path}.scores is missing.`);
    } else {
      const s = reader(source.scores, `${path}.scores`, errors);
      for (const key of SCORE_KEYS) scores[key] = s.nullableNumber(key, 1, 5);
    }
    const c = reader(checks, `${path}.checks`, errors);
    return {
      id: r.id("id"),
      reflectionId: r.optionalId("reflectionId"),
      date: r.iso("date"),
      scores,
      checks: {
        explainsWithoutNotes: c.nullableBoolean("explainsWithoutNotes"),
        findsErrors: c.nullableBoolean("findsErrors"),
      },
      notes: r.text("notes"),
    };
  },
};

function buildAudioRef(value, path, errors) {
  if (value === undefined || value === null) return null;
  if (!isObject(value)) {
    errors.push(`${path} must be an audio reference or empty.`);
    return null;
  }
  const r = reader(value, path, errors);
  return {
    store: r.oneOf("store", ["idb"]),
    key: r.id("key"),
    mimeType: r.shortText("mimeType"),
    bytes: r.number("bytes", 0, 1e10),
  };
}

function buildEntries(kind, list, path, errors) {
  if (list === undefined) return [];
  if (!Array.isArray(list)) {
    errors.push(`${path} must be a list.`);
    return [];
  }
  const seen = new Set();
  return list.map((item, i) => {
    const at = `${path}[${i}]`;
    if (!isObject(item)) {
      errors.push(`${at} must be an object.`);
      return null;
    }
    const r = reader(item, at, errors);
    const entry = { ...ENTRY_BUILDERS[kind](r, item, at, errors), ...stamps(r) };
    if (seen.has(entry.id)) errors.push(`${at}.id is used twice.`);
    seen.add(entry.id);
    return entry;
  });
}

function buildAllocation(value, path, errors) {
  if (value === undefined || value === null) return null;
  if (!isObject(value)) {
    errors.push(`${path} must be an object or empty.`);
    return null;
  }
  const r = reader(value, path, errors);
  return Object.fromEntries(ALLOCATION_KEYS.map((key) => [key, r.number(key, 0, 100)]));
}

// Universities a parent typed in. Only secure web links are accepted.
function buildCustomUniversities(list, path, errors) {
  if (list === undefined) return [];
  if (!Array.isArray(list) || list.length > 20 || !list.every(isObject)) {
    errors.push(`${path} must be a list of at most 20 universities.`);
    return [];
  }
  return list.map((item, i) => {
    const r = reader(item, `${path}[${i}]`, errors);
    const entry = {
      id: r.id("id"),
      name: r.text("name", 100),
      country: r.oneOf("country", CUSTOM_COUNTRIES),
      url: r.text("url", 300),
      need: r.text("need", 1000),
      look: r.text("look", 1000),
      standOut: r.text("standOut", 1000),
    };
    if (!entry.name.trim()) errors.push(`${path}[${i}].name is missing.`);
    if (entry.url && !/^https:\/\/\S+$/.test(entry.url)) {
      errors.push(`${path}[${i}].url must start with https://.`);
    }
    return entry;
  });
}

function buildStarter(value, path, errors) {
  if (value === undefined || value === null) return createStarter();
  if (!isObject(value)) {
    errors.push(`${path} must be an object or empty.`);
    return createStarter();
  }
  return Object.fromEntries(
    Object.entries(STARTER_KEYS).map(([who, keys]) => {
      const r = reader(isObject(value[who]) ? value[who] : {}, `${path}.${who}`, errors);
      return [who, Object.fromEntries(keys.map((key) => [key, r.text(key, MAX_ANSWER)]))];
    }),
  );
}

function buildStudent(source, path, errors) {
  if (!isObject(source)) {
    errors.push(`${path} must be an object.`);
    return null;
  }
  const r = reader(source, path, errors);

  let birthMonth = source.birthMonth ?? null;
  if (birthMonth !== null && !/^(19|20)\d{2}-(0[1-9]|1[0-2])$/.test(birthMonth)) {
    errors.push(`${path}.birthMonth must look like 2015-03.`);
    birthMonth = null;
  }

  let targetRegions = [];
  if (Array.isArray(source.targetRegions) && source.targetRegions.every((x) => REGIONS.includes(x))) {
    targetRegions = REGIONS.filter((x) => source.targetRegions.includes(x));
  } else {
    errors.push(`${path}.targetRegions must be a list drawn from ${REGIONS.join(", ")}.`);
  }

  const universities = source.universities ?? [];
  const validIds = Array.isArray(universities) && universities.length <= 50 &&
    universities.every((id) => typeof id === "string" && ID_PATTERN.test(id));
  if (!validIds) errors.push(`${path}.universities must be a list of university ids.`);

  const pathway = reader(isObject(source.pathway) ? source.pathway : {}, `${path}.pathway`, errors);

  const student = {
    id: r.id("id"),
    nickname: r.text("nickname", 40),
    sex: r.nullableOneOf("sex", SEXES),
    residency: r.nullableOneOf("residency", RESIDENCIES),
    birthMonth,
    schoolId: r.oneOf("schoolId", SCHOOL_IDS),
    schoolName: r.shortText("schoolName"),
    schoolYear: r.nullableOneOf("schoolYear", SCHOOL_YEARS),
    schoolYearSetFor: r.nullableNumber("schoolYearSetFor", 2000, 2200),
    targetRegions,
    pathway: { sixthForm: pathway.nullableOneOf("sixthForm", SIXTH_FORMS) },
    allocation: buildAllocation(source.allocation, `${path}.allocation`, errors),
    universities: validIds ? [...new Set(universities)] : [],
    customUniversities: buildCustomUniversities(
      source.customUniversities, `${path}.customUniversities`, errors,
    ),
  };
  student.showUnisFrom = source.showUnisFrom === undefined || source.showUnisFrom === null
    ? DEFAULT_SHOW_UNIS_FROM
    : r.oneOf("showUnisFrom", SCHOOL_YEARS);
  student.starter = buildStarter(source.starter, `${path}.starter`, errors);
  for (const kind of COLLECTIONS) {
    student[kind] = buildEntries(kind, source[kind], `${path}.${kind}`, errors);
  }
  student.createdAt = r.iso("createdAt");
  Object.assign(student, stamps(r));
  return student;
}

export function validateStudent(source) {
  const errors = [];
  const student = buildStudent(source, "student", errors);
  if (errors.length) throw new ValidationError(errors);
  return student;
}

export function validateBackup(source) {
  const errors = [];
  if (!isObject(source)) throw new ValidationError(["The file does not contain a backup."]);
  if (source.schemaVersion !== SCHEMA_VERSION) {
    throw new ValidationError([`Expected schema version ${SCHEMA_VERSION}.`]);
  }

  let family = null;
  if (isObject(source.family)) {
    const f = reader(source.family, "family", errors);
    family = { id: f.id("id"), createdAt: f.iso("createdAt") };
  } else {
    errors.push("family is missing.");
  }

  let students = [];
  if (Array.isArray(source.students) && source.students.length <= 50) {
    students = source.students.map((s, i) => buildStudent(s, `students[${i}]`, errors));
    const ids = students.filter(Boolean).map((s) => s.id);
    if (new Set(ids).size !== ids.length) errors.push("Two students share the same id.");
  } else {
    errors.push("students must be a list of at most 50.");
  }

  const r = reader(source, "backup", errors);
  const backup = {
    app: APP_ID,
    schemaVersion: SCHEMA_VERSION,
    exportedAt: r.iso("exportedAt"),
    appVersion: r.shortText("appVersion"),
    family,
    students,
    settings: {},
  };
  if (errors.length) throw new ValidationError(errors);
  return backup;
}
