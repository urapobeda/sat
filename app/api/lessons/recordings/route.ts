import { NextResponse, type NextRequest } from "next/server";
import { getApiRoleActor } from "@/lib/server/roles";
import { getSupabaseUserClient } from "@/lib/server/userClient";
import { allLessonRows, lessonError } from "@/lib/server/lessonAccess";
import { isMissingRecordingFunction } from "@/lib/lessonRecordings";

export async function GET(request: NextRequest) {
  const actor = await getApiRoleActor(request);
  if (!actor) return NextResponse.json({ error: "Sign in to view lesson recordings." }, { status: 403 });
  const db = getSupabaseUserClient(request.headers.get("authorization")!.slice(7));
  try {
    const recordings = await allLessonRows((from, to) => db.rpc("list_my_lesson_recordings").range(from, to));
    return NextResponse.json({ recordings }, { headers: { "Cache-Control": "no-store" } });
  } catch (error) {
    // Before add_lesson_recordings.sql is applied the page shows an empty list instead of an error.
    if (isMissingRecordingFunction(error)) return NextResponse.json({ recordings: [], unavailable: true }, { headers: { "Cache-Control": "no-store" } });
    return lessonError(error);
  }
}
