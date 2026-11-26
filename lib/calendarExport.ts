/** iCalendar (.ics, RFC 5545) export for scheduled group lessons. Pure and dependency-free. */

export type CalendarLesson = {
  id: string;
  title: string;
  starts_at: string | null;
  group_name: string;
  teacher_name: string;
  topic?: string;
  notes?: string;
};

export const DEFAULT_LESSON_MINUTES = 90;

function stamp(date: Date) {
  return date.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
}

/** Escape TEXT values: backslash, semicolon, comma and newlines. */
export function escapeIcsText(value: string) {
  return value.replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");
}

/** Fold lines longer than 75 octets (UTF-8) with CRLF + space, without splitting a character. */
export function foldIcsLine(line: string) {
  const encoder = new TextEncoder();
  const parts: string[] = [];
  let current = "";
  let size = 0;
  for (const char of line) {
    const bytes = encoder.encode(char).length;
    const limit = parts.length ? 74 : 75; // continuation lines start with a space
    if (size + bytes > limit) { parts.push(current); current = ""; size = 0; }
    current += char; size += bytes;
  }
  parts.push(current);
  return parts.join("\r\n ");
}

export function buildLessonCalendar(lessons: CalendarLesson[], options: { now?: Date; minutes?: number; origin?: string } = {}) {
  const now = options.now ?? new Date();
  const minutes = options.minutes ?? DEFAULT_LESSON_MINUTES;
  const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//SAT Hub//Lesson schedule//EN", "CALSCALE:GREGORIAN", "METHOD:PUBLISH", "X-WR-CALNAME:SAT lessons"];
  for (const lesson of lessons) {
    if (!lesson.starts_at) continue;
    const start = new Date(lesson.starts_at);
    if (Number.isNaN(start.getTime())) continue;
    const end = new Date(start.getTime() + minutes * 60_000);
    const description = [`Group: ${lesson.group_name}`, `Teacher: ${lesson.teacher_name}`, lesson.topic ? `Topic: ${lesson.topic}` : "", lesson.notes ?? ""].filter(Boolean).join("\n");
    lines.push(
      "BEGIN:VEVENT",
      `UID:lesson-${lesson.id}@sat-hub`,
      `DTSTAMP:${stamp(now)}`,
      `DTSTART:${stamp(start)}`,
      `DTEND:${stamp(end)}`,
      `SUMMARY:${escapeIcsText(lesson.title)}`,
      `DESCRIPTION:${escapeIcsText(description)}`,
      ...(options.origin ? [`URL:${options.origin}/course#lesson-${lesson.id}`] : []),
      "BEGIN:VALARM", "ACTION:DISPLAY", `DESCRIPTION:${escapeIcsText(lesson.title)}`, "TRIGGER:-PT30M", "END:VALARM",
      "END:VEVENT"
    );
  }
  lines.push("END:VCALENDAR");
  return lines.map(foldIcsLine).join("\r\n") + "\r\n";
}

/** Browser-only: download the calendar as a file. */
export function downloadCalendar(content: string, filename: string) {
  const url = URL.createObjectURL(new Blob([content], { type: "text/calendar;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
