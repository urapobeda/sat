-- Lesson recording links. Run after add_lessons.sql.
-- Additive and repeatable: a separate table keeps list_my_lessons() (which selects l.*) unchanged.
-- No lessons, homework or student results are modified.
begin;

do $$ begin
  if to_regprocedure('public.can_manage_lesson(uuid)') is null
    or to_regprocedure('public.can_read_lesson(uuid)') is null then
    raise exception 'Apply add_lessons before add_lesson_recordings';
  end if;
end $$;

create table if not exists public.lesson_recordings (
  lesson_id uuid primary key references public.lessons(id) on delete cascade,
  url text not null check (char_length(url) between 12 and 2000 and url ~* '^https://[^[:space:]]+$'),
  updated_by uuid not null references public.profiles(id),
  updated_at timestamptz not null default now()
);
alter table public.lesson_recordings enable row level security;
revoke all on public.lesson_recordings from public, anon, authenticated;
grant select on public.lesson_recordings to authenticated;
grant select, insert, update, delete on public.lesson_recordings to service_role;
drop policy if exists lesson_recordings_read on public.lesson_recordings;
create policy lesson_recordings_read on public.lesson_recordings
  for select to authenticated using (public.can_read_lesson(lesson_id));

-- Staff who manage the lesson's group set or clear (empty/null URL) the recording link.
create or replace function public.set_lesson_recording(p_lesson uuid, p_url text)
returns void language plpgsql security definer set search_path = public as $$
declare clean text := nullif(btrim(coalesce(p_url, '')), '');
begin
  if auth.uid() is null or not public.can_manage_lesson(p_lesson) then
    raise exception 'Lesson unavailable' using errcode = '42501';
  end if;
  if clean is null then
    delete from lesson_recordings where lesson_id = p_lesson;
    return;
  end if;
  insert into lesson_recordings(lesson_id, url, updated_by) values (p_lesson, clean, auth.uid())
  on conflict (lesson_id) do update set url = excluded.url, updated_by = excluded.updated_by, updated_at = now();
end $$;
revoke all on function public.set_lesson_recording(uuid, text) from public, anon;
grant execute on function public.set_lesson_recording(uuid, text) to authenticated, service_role;

-- Recordings the caller may read: group members (students) and the group's managing staff.
create or replace function public.list_my_lesson_recordings()
returns table(lesson_id uuid, title text, section text, topic text, starts_at timestamptz,
  group_name text, teacher_name text, url text, updated_at timestamptz)
language sql stable security definer set search_path = public as $$
  select l.id, l.title, l.section, l.topic, l.starts_at, g.name,
    coalesce(nullif(btrim(p.full_name), ''), 'Teacher'), r.url, r.updated_at
  from lesson_recordings r
  join lessons l on l.id = r.lesson_id
  join groups g on g.id = l.group_id
  join profiles p on p.id = g.teacher_id
  where public.can_read_lesson(l.id)
  order by coalesce(l.starts_at, r.updated_at) desc, l.id;
$$;
revoke all on function public.list_my_lesson_recordings() from public, anon;
grant execute on function public.list_my_lesson_recordings() to authenticated, service_role;

commit;
