# Lesson recordings

Teachers paste a recording link (YouTube, Google Drive, Zoom cloud…) on the lesson page
(`/teacher/lessons/[lessonId]` → **Lesson recording**). Students in that group see it on
`/recordings`, newest first, with a group filter when they belong to several groups.

## Setup (once)

1. Make sure `supabase/migrations/add_lessons.sql` is applied.
2. Apply `supabase/migrations/add_lesson_recordings.sql` in the Supabase SQL Editor. It is
   transactional and repeatable and only adds the `lesson_recordings` table and two functions.

Until the migration is applied the student page shows an empty list and the teacher card
explains that the migration is missing; nothing else is affected.

## Rules

- Only `https://` links without credentials, up to 2,000 characters (checked in the browser,
  the API and a database CHECK constraint).
- Only staff who manage the lesson's group can set or remove a link (`set_lesson_recording`).
  Saving an empty field removes it.
- Students read through `list_my_lesson_recordings()` / RLS and only see lessons of groups they
  belong to. There are no direct client writes to the table.
- Deleting a lesson deletes its recording link.

## Tests

- `npm run test:recordings:sql` — PGlite: migration prerequisites and repeat runs, https-only
  validation, staff-only writes, group isolation, admin access, removal, `list_my_lessons` compatibility.
- `scripts/lesson-recordings-api.test.mjs` (part of `test:unit`) — route guards and validation.
