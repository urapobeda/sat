import type { LessonSection } from "@/lib/lessons";

export type LessonRecording = {
  lesson_id: string; title: string; section: LessonSection; topic: string; starts_at: string | null;
  group_name: string; teacher_name: string; url: string; updated_at: string;
};

/** Normalized https link for a lesson recording, or "" when the value is not an acceptable link. */
export function safeRecordingUrl(value: string) {
  const text = value.trim();
  if (!text || text.length > 2000 || /[\u0000- \u007f]/.test(text)) return "";
  try {
    const url = new URL(text);
    return url.protocol === "https:" && !url.username && !url.password && url.hostname.includes(".") ? url.href : "";
  } catch { return ""; }
}

/** PostgREST/Postgres codes for a function that does not exist yet (migration not applied). */
export function isMissingRecordingFunction(error: unknown) {
  const code = typeof error === "object" && error !== null && "code" in error ? String(error.code) : "";
  return code === "PGRST202" || code === "42883";
}
