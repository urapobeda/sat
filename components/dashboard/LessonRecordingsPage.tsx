"use client";

import { ExternalLink, Video } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { StudentShell } from "@/components/dashboard/StudentShell";
import { useStudentAccount } from "@/components/dashboard/StudentAccount";
import { SignInPrompt } from "@/components/SignInPrompt";
import { groupRequest } from "@/lib/groupApi";
import { formatLessonDate, LESSON_SECTIONS } from "@/lib/lessons";
import { safeRecordingUrl, type LessonRecording } from "@/lib/lessonRecordings";

export function LessonRecordingsPage() {
  return (
    <StudentShell active="recordings">
      <div className="mx-auto w-full max-w-6xl space-y-6">
        <header>
          <h1 className="text-3xl font-bold text-slate-950">Lesson Recordings</h1>
          <p className="mt-2 text-base text-slate-600">Rewatch past lessons from your SAT groups. Your teacher adds the link after each lesson.</p>
        </header>
        <RecordingsList />
      </div>
    </StudentShell>
  );
}

function RecordingsList() {
  const { userId, isLoading } = useStudentAccount();
  const [result, setResult] = useState<{ owner: string; recordings: LessonRecording[] } | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [retry, setRetry] = useState(0);
  const [group, setGroup] = useState("");

  useEffect(() => {
    if (!userId) return;
    const controller = new AbortController();
    groupRequest<{ recordings: LessonRecording[] }>("/api/lessons/recordings", "GET", undefined, controller.signal)
      .then(data => { setResult({ owner: userId, recordings: data.recordings }); setError(null); })
      .catch(failure => { if (!controller.signal.aborted) setError(failure instanceof Error ? failure.message : "Could not load recordings."); });
    return () => controller.abort();
  }, [userId, retry]);

  const recordings = useMemo(() => result && result.owner === userId ? result.recordings : null, [result, userId]);
  const groups = useMemo(() => [...new Set((recordings ?? []).map(item => item.group_name))].sort(), [recordings]);
  const visible = (recordings ?? []).filter(item => !group || item.group_name === group);

  if (isLoading) return <p role="status">Loading your account…</p>;
  if (!userId) return <SignInPrompt message="Sign in to watch recordings of your group lessons." next="/recordings" />;
  if (error && !recordings) return <p role="alert" className="text-sm text-rose-600">{error} <button className="cursor-pointer underline" type="button" onClick={() => setRetry(value => value + 1)}>Retry</button></p>;
  if (!recordings) return <p role="status">Loading recordings…</p>;

  const latest = recordings[0];
  return <>
    <div className="grid grid-cols-2 gap-4 sm:grid-cols-3">
      <Stat label="Recordings" value={String(recordings.length)} />
      <Stat label="Most recent" value={latest ? formatLessonDate(latest.starts_at ?? latest.updated_at).split(",")[0] : "—"} />
      <Stat label="Groups" value={String(groups.length)} />
    </div>
    {groups.length > 1 ? <label className="flex max-w-sm flex-col gap-1 text-sm">Group
      <select className="min-h-11 rounded-xl border border-slate-200 bg-transparent px-3" value={group} onChange={event => setGroup(event.target.value)}>
        <option value="">All groups</option>{groups.map(name => <option key={name} value={name}>{name}</option>)}
      </select>
    </label> : null}
    {!visible.length ? <div className="hub-card flex flex-col items-center gap-3 p-8 text-center">
      <span className="hub-icon"><Video aria-hidden="true" size={18} /></span>
      <p className="font-semibold text-slate-900">No recordings yet</p>
      <p className="max-w-md text-sm text-slate-600">When your teacher adds a recording link to a lesson, it will appear here.</p>
    </div> : <ul className="hub-card divide-y divide-slate-200 px-5 sm:px-6">
      {visible.map(item => {
        const href = safeRecordingUrl(item.url);
        return <li className="grid gap-3 py-5 sm:grid-cols-[1fr_auto] sm:items-center" key={item.lesson_id}>
          <div className="min-w-0">
            <p className="font-semibold text-slate-900 [overflow-wrap:anywhere]">{item.title}</p>
            <p className="mt-1.5 text-xs text-slate-500">{formatLessonDate(item.starts_at)} · {item.group_name} · {item.teacher_name}</p>
            <p className="mt-1 text-xs text-slate-500">{LESSON_SECTIONS[item.section] ?? "General"}{item.topic ? ` · ${item.topic}` : ""}</p>
          </div>
          {href ? <a className="inline-flex min-h-11 shrink-0 items-center justify-center gap-2 rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-800 transition hover:bg-slate-50" href={href} target="_blank" rel="noopener noreferrer">
            Watch recording <ExternalLink aria-hidden="true" size={15} /><span className="sr-only"> (opens in a new tab)</span>
          </a> : null}
        </li>;
      })}
    </ul>}
  </>;
}

function Stat({ label, value }: { label: string; value: string }) {
  return <div className="hub-card px-5 py-4">
    <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">{label}</p>
    <p className="mt-1 truncate text-xl font-bold text-slate-950">{value}</p>
  </div>;
}
