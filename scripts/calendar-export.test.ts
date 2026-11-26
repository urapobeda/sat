import assert from "node:assert/strict";
import { buildLessonCalendar, escapeIcsText, foldIcsLine } from "../lib/calendarExport.ts";

const now = new Date("2026-11-26T08:00:00.000Z");
const lessons = [
  { id: "a", title: "Linear equations; part 1, intro", starts_at: "2026-12-01T09:00:00+05:00", group_name: "SAT · Dec", teacher_name: "Aliya", topic: "Algebra", notes: "Bring a calculator\nand notes" },
  { id: "b", title: "Undated", starts_at: null, group_name: "G", teacher_name: "T" },
  { id: "c", title: "Broken date", starts_at: "not-a-date", group_name: "G", teacher_name: "T" }
];
const ics = buildLessonCalendar(lessons, { now, origin: "https://hub.example" });

assert.ok(ics.startsWith("BEGIN:VCALENDAR\r\nVERSION:2.0\r\n"));
assert.ok(ics.endsWith("END:VCALENDAR\r\n"));
assert.ok(!/[^\r]\n/.test(ics), "every line ends with CRLF");
assert.equal(ics.match(/BEGIN:VEVENT/g)?.length, 1, "undated and invalid lessons are skipped");
const unfolded = ics.replace(/\r\n /g, "");
assert.match(unfolded, /UID:lesson-a@sat-hub/);
assert.match(unfolded, /DTSTART:20261201T040000Z/, "Almaty 09:00 is stored as UTC");
assert.match(unfolded, /DTEND:20261201T053000Z/, "default length is 90 minutes");
assert.match(unfolded, /DTSTAMP:20261126T080000Z/);
assert.match(unfolded, /SUMMARY:Linear equations\\; part 1\\, intro/);
assert.match(unfolded, /DESCRIPTION:Group: SAT · Dec\\nTeacher: Aliya\\nTopic: Algebra\\nBring a calculator\\nand notes/);
assert.match(unfolded, /URL:https:\/\/hub.example\/course#lesson-a/);
assert.match(unfolded, /TRIGGER:-PT30M/, "reminder 30 minutes before");
assert.match(buildLessonCalendar([lessons[0]], { now, minutes: 60 }), /DTEND:20261201T050000Z/);

assert.equal(escapeIcsText("a\\b;c,d\ne"), "a\\\\b\\;c\\,d\\ne");
const long = "DESCRIPTION:" + "Ж".repeat(80);
const folded = foldIcsLine(long);
for (const line of folded.split("\r\n")) assert.ok(new TextEncoder().encode(line).length <= 75, "folded lines fit 75 octets");
assert.equal(folded.replace(/\r\n /g, ""), long, "folding never splits or drops characters");

console.log("Calendar export tests passed (RFC 5545 escaping, folding, UTC times, skipped undated lessons and reminders)");
