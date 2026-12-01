// Calendar file (.ics) of the open "Coming up" steps, so a family can add them
// to the calendar on their phone or computer. The file names no one: it holds
// only the steps' titles, dates and details.

import { APP_ID } from "./version.js";

const pad = (n) => String(n).padStart(2, "0");
const dateValue = (d) => `${d.getFullYear()}${pad(d.getMonth() + 1)}${pad(d.getDate())}`;
const stampValue = (d) =>
  `${d.getUTCFullYear()}${pad(d.getUTCMonth() + 1)}${pad(d.getUTCDate())}T` +
  `${pad(d.getUTCHours())}${pad(d.getUTCMinutes())}${pad(d.getUTCSeconds())}Z`;

// Text values escape backslashes, semicolons, commas and line breaks.
export function escapeText(text) {
  return String(text)
    .replace(/\\/g, "\\\\")
    .replace(/;/g, "\\;")
    .replace(/,/g, "\\,")
    .replace(/\r?\n/g, "\\n");
}

// Lines longer than 75 bytes are folded onto continuation lines that start
// with a space, without splitting a character.
export function foldLine(line) {
  const encoder = new TextEncoder();
  const parts = [];
  let current = "";
  let bytes = 0;
  for (const char of line) {
    const size = encoder.encode(char).length;
    const limit = parts.length === 0 ? 75 : 74;
    if (bytes + size > limit) {
      parts.push(current);
      current = "";
      bytes = 0;
    }
    current += char;
    bytes += size;
  }
  parts.push(current);
  return parts.join("\r\n ");
}

function summary(step) {
  const prefix = step.window.wholeYear ? "This school year: " : "";
  return `${prefix}${step.title}`;
}

function description(step) {
  const lines = [step.timingText];
  if (step.detail) lines.push(step.detail);
  if (step.status === "unverified") lines.push("Unverified: check the date before relying on it.");
  if (step.status === "advice") lines.push("Draft advice from the parent guide.");
  lines.push(`Source: ${step.source}`);
  return lines.join("\n");
}

// One all-day event on the first day of each step's window.
// uidPrefix keeps the events of two students apart.
export function buildCalendar(steps, { uidPrefix, now = new Date() }) {
  const events = steps
    .filter((s) => s.window)
    .flatMap((s) => {
      const next = new Date(s.window.start);
      next.setDate(next.getDate() + 1);
      return [
        "BEGIN:VEVENT",
        `UID:${uidPrefix}-${s.id}@${APP_ID}`,
        `DTSTAMP:${stampValue(now)}`,
        `DTSTART;VALUE=DATE:${dateValue(s.window.start)}`,
        `DTEND;VALUE=DATE:${dateValue(next)}`,
        `SUMMARY:${escapeText(summary(s))}`,
        `DESCRIPTION:${escapeText(description(s))}`,
        "TRANSP:TRANSPARENT",
        "END:VEVENT",
      ];
    });
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    `PRODID:-//${APP_ID}//Coming up//EN`,
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
    ...events,
    "END:VCALENDAR",
  ];
  return lines.map(foldLine).join("\r\n") + "\r\n";
}

// Downloads the file. Safari on iPad and iPhone offers to add the events to
// Calendar when the download is opened.
export function saveCalendarFile(text, name = "coming-up.ics") {
  const file = new File([text], name, { type: "text/calendar" });
  const url = URL.createObjectURL(file);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
