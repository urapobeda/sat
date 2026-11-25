import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";

const db = new PGlite();
const ids = Array.from({ length: 5 }, (_, i) => `00000000-0000-4000-8000-00000000000${i + 1}`);
const [teacherA, teacherB, admin, studentA, studentB] = ids;
const migration = name => readFile(new URL(`../supabase/migrations/${name}.sql`, import.meta.url), "utf8");
const scalar = async (sql, args = []) => Object.values((await db.query(sql, args)).rows[0])[0];
const asUser = async id => { await db.exec("reset role; set role authenticated"); await db.query("select set_config('request.jwt.claim.sub',$1,false)", [id]); };
const asService = () => db.exec("reset role; set role service_role");
const save = (group, title) => scalar("select save_lesson(null,$1,$2,'math','Algebra',null,1,'',$3::jsonb)", [group, title, "[]"]);
const list = async () => (await db.query("select lesson_id, url, teacher_name from list_my_lesson_recordings()")).rows;

try {
  await db.exec(`
    create role anon; create role authenticated; create role service_role bypassrls;
    create schema auth;
    create table auth.users(id uuid primary key, email text, raw_user_meta_data jsonb default '{}', created_at timestamptz default now(), is_anonymous boolean default false);
    create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub',true),'')::uuid $$;
    create table profiles(id uuid primary key references auth.users(id), full_name text, email text, created_at timestamptz default now());
    alter table profiles enable row level security;
    create policy own_profile on profiles for all to authenticated using(id=auth.uid()) with check(id=auth.uid());
    grant usage on schema public, auth to authenticated, anon, service_role;
    grant select,insert,update on profiles to authenticated;
    create table questions(id uuid primary key, section text, topic text, difficulty text, question text default '', choices jsonb default '[]', question_type text default 'multiple-choice');
    grant select on questions to anon,authenticated;
    create table question_solutions(question_id uuid primary key references questions(id),correct_answer text,explanation text default '');
    create table exam_papers(id uuid primary key,slug text,title text,is_published boolean default true);
    create table exam_modules(paper_id uuid references exam_papers(id),question_count integer);
    grant select on exam_papers,exam_modules to anon,authenticated;
  `);
  await db.exec(await migration("add_roles"));
  for (const [index, id] of ids.entries()) {
    await db.query("insert into auth.users(id,email) values($1,$2)", [id, `fixture-${index}@example.invalid`]);
    await db.query("insert into profiles(id,full_name,role) values($1,$2,$3)", [id, `Fixture ${index}`, index < 2 ? "teacher" : index === 2 ? "admin" : "student"]);
  }
  for (const name of ["add_groups", "add_assignments", "add_assignment_feedback"]) await db.exec(await migration(name));

  // Missing prerequisite fails before changing the schema.
  await assert.rejects(db.exec(await migration("add_lesson_recordings")), /Apply add_lessons before add_lesson_recordings/);
  await db.exec("rollback");
  assert.equal(await scalar("select to_regclass('public.lesson_recordings')"), null);

  for (const name of ["harden_homework", "add_lessons", "add_lesson_recordings", "add_lesson_recordings"]) await db.exec(await migration(name));

  await asUser(teacherA); const groupA = await scalar("select create_group('Group A')");
  await asUser(teacherB); const groupB = await scalar("select create_group('Group B')");
  await asService();
  const codeA = await scalar("select join_code from groups where id=$1", [groupA]);
  const codeB = await scalar("select join_code from groups where id=$1", [groupB]);
  await asUser(studentA); await db.query("select join_group_by_code($1)", [codeA]);
  await asUser(studentB); await db.query("select join_group_by_code($1)", [codeB]);

  await asUser(teacherA);
  const lessonA = await save(groupA, "Lesson A");
  await db.query("select set_lesson_recording($1,$2)", [lessonA, "  https://example.com/recording-a  "]);
  assert.deepEqual(await list(), [{ lesson_id: lessonA, url: "https://example.com/recording-a", teacher_name: "Fixture 0" }], "teacher sees the trimmed link");
  await db.query("select set_lesson_recording($1,$2)", [lessonA, "https://example.com/recording-a2"]);
  assert.equal((await list())[0].url, "https://example.com/recording-a2", "setting again replaces the link");
  for (const bad of ["http://example.com/insecure", "javascript:alert(1)", "https://example.com/has space", "https://x"]) {
    await assert.rejects(db.query("select set_lesson_recording($1,$2)", [lessonA, bad]), /check constraint/, bad);
  }
  assert.equal((await list())[0].url, "https://example.com/recording-a2", "rejected links keep the previous value");
  await assert.rejects(db.query("insert into lesson_recordings(lesson_id,url,updated_by) values($1,'https://example.com/direct',$2)", [lessonA, teacherA]), /permission denied/, "no direct writes");

  await asUser(teacherB);
  const lessonB = await save(groupB, "Lesson B");
  assert.deepEqual(await list(), [], "other teachers cannot see group A recordings");
  await assert.rejects(db.query("select set_lesson_recording($1,'https://example.com/hijack')", [lessonA]), /Lesson unavailable/);
  await db.query("select set_lesson_recording($1,'https://example.com/recording-b')", [lessonB]);

  await asUser(studentA);
  assert.deepEqual((await list()).map(row => row.lesson_id), [lessonA], "students only see their group's recordings");
  assert.equal((await db.query("select * from list_my_lessons()")).rows.length, 1, "list_my_lessons (select l.*) still matches its declared columns");
  assert.equal((await db.query("select * from lesson_recordings")).rows.length, 1, "RLS limits direct reads to readable lessons");
  await assert.rejects(db.query("select set_lesson_recording($1,'https://example.com/student')", [lessonA]), /Lesson unavailable/);

  await asUser(studentB);
  assert.deepEqual((await list()).map(row => row.lesson_id), [lessonB]);

  await asUser(admin);
  assert.equal((await list()).length, 2, "admins manage every group");

  await asUser(teacherA);
  await db.query("select set_lesson_recording($1,'')", [lessonA]);
  assert.deepEqual(await list(), [], "an empty link removes the recording");

  await db.exec("reset role; set role anon");
  await assert.rejects(db.query("select * from list_my_lesson_recordings()"), /permission denied/);

  console.log("Lesson recording SQL tests passed (prerequisites, repeatable migration, https-only links, staff-only writes, group isolation and removal)");
} finally { await db.close(); }
