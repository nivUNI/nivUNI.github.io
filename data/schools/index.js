// To add a school: create its file, list it here, and add its id to
// SCHOOL_IDS in js/schema.js.
import tanglin from "./tanglin.js";
import other from "./other.js";

export const SCHOOLS = [tanglin, other];

export function getSchool(id) {
  return SCHOOLS.find((s) => s.id === id) ?? other;
}
