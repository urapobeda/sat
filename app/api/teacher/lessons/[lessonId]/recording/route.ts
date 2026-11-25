import { NextResponse, type NextRequest } from "next/server";
import { z } from "zod";
import { getGroupStaff } from "@/lib/server/groupAccess";
import { lessonError } from "@/lib/server/lessonAccess";
import { isMissingRecordingFunction, safeRecordingUrl } from "@/lib/lessonRecordings";

const bodySchema = z.object({ url: z.string().max(2000) });

export async function PUT(request: NextRequest, context: { params: Promise<{ lessonId: string }> }) {
  const staff = await getGroupStaff(request);
  if (!staff) return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  const { lessonId } = await context.params;
  if (!z.uuid().safeParse(lessonId).success) return NextResponse.json({ error: "Lesson not found." }, { status: 404 });
  const body = bodySchema.safeParse(await request.json().catch(() => null));
  const url = body.success ? safeRecordingUrl(body.data.url) : "";
  if (!body.success || (body.data.url.trim() && !url)) {
    return NextResponse.json({ error: "Paste a full https:// link to the recording, or leave the field empty to remove it." }, { status: 400 });
  }
  try {
    const result = await staff.db.rpc("set_lesson_recording", { p_lesson: lessonId, p_url: url || null });
    if (result.error) throw result.error;
    return NextResponse.json({ url: url || null });
  } catch (error) {
    if (isMissingRecordingFunction(error)) return NextResponse.json({ error: "Lesson recordings are not set up yet. Apply supabase/migrations/add_lesson_recordings.sql." }, { status: 503 });
    return lessonError(error);
  }
}
