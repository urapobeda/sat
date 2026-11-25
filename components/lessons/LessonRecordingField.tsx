"use client";
import { useEffect, useState, type FormEvent } from "react";
import { groupRequest } from "@/lib/groupApi";
import { safeRecordingUrl, type LessonRecording } from "@/lib/lessonRecordings";

/** Teacher control for the lesson's recording link (YouTube, Google Drive, Zoom cloud, …). */
export function LessonRecordingField({ lessonId }: { lessonId: string }) {
  const [saved, setSaved] = useState<string | null>(null);
  const [value, setValue] = useState("");
  const [state, setState] = useState<"loading" | "ready" | "unavailable" | "error">("loading");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<{ text: string; error?: boolean } | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    groupRequest<{ recordings: LessonRecording[]; unavailable?: boolean }>("/api/lessons/recordings", "GET", undefined, controller.signal)
      .then(result => {
        const url = result.recordings.find(row => row.lesson_id === lessonId)?.url ?? null;
        setSaved(url); setValue(url ?? ""); setState(result.unavailable ? "unavailable" : "ready");
      })
      .catch(() => { if (!controller.signal.aborted) setState("error"); });
    return () => controller.abort();
  }, [lessonId]);

  async function save(next: string, event?: FormEvent) {
    event?.preventDefault();
    if (next.trim() && !safeRecordingUrl(next)) { setMessage({ text: "Paste a full https:// link to the recording.", error: true }); return; }
    setBusy(true); setMessage(null);
    try {
      const result = await groupRequest<{ url: string | null }>(`/api/teacher/lessons/${lessonId}/recording`, "PUT", { url: next });
      setSaved(result.url); setValue(result.url ?? "");
      setMessage({ text: result.url ? "Recording link saved. Students see it under Lesson Recordings." : "Recording link removed." });
    } catch (error) {
      setMessage({ text: error instanceof Error ? error.message : "Could not save the recording link.", error: true });
    } finally { setBusy(false); }
  }

  return <section className="hub-card space-y-3 p-5" aria-labelledby={`recording-${lessonId}`}>
    <h2 className="hub-section-title" id={`recording-${lessonId}`}>Lesson recording</h2>
    {state === "loading" ? <p role="status" className="text-sm text-slate-600">Loading recording…</p> : null}
    {state === "error" ? <p role="alert" className="text-sm text-slate-600">The recording link could not be loaded. Refresh the page to try again.</p> : null}
    {state === "unavailable" ? <p className="text-sm text-slate-600">Recording links need the <code>add_lesson_recordings.sql</code> migration. Ask an admin to apply it in Supabase.</p> : null}
    {state === "ready" ? <form className="space-y-3" onSubmit={event => void save(value, event)}>
      <label className="flex flex-col gap-1 text-sm font-medium">Recording link
        <input className="min-h-11 rounded-xl border border-slate-200 bg-transparent px-3 font-normal" type="url" inputMode="url" placeholder="https://youtu.be/…" maxLength={2000} value={value} onChange={event => setValue(event.target.value)} />
      </label>
      <p className="text-xs text-slate-500">After the lesson, paste a link to the video (YouTube, Google Drive, Zoom cloud…). Group students will see it on their Lesson Recordings page.</p>
      <div className="flex flex-wrap items-center gap-3">
        <button className="hub-primary min-h-11 cursor-pointer disabled:opacity-50" type="submit" disabled={busy || value.trim() === (saved ?? "")}>{busy ? "Saving…" : "Save link"}</button>
        {saved ? <button className="min-h-11 cursor-pointer rounded-xl border border-slate-200 px-4 text-sm disabled:opacity-50" type="button" disabled={busy} onClick={() => void save("")}>Remove</button> : null}
        {saved ? <a className="hub-text-link text-sm" href={saved} target="_blank" rel="noopener noreferrer">Open recording ↗</a> : null}
      </div>
    </form> : null}
    {message ? <p role={message.error ? "alert" : "status"} className={`text-sm ${message.error ? "text-rose-600" : "text-slate-600"}`}>{message.text}</p> : null}
  </section>;
}
