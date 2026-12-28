-- Study progress for signed-in users.
-- Every table has Row Level Security, so users only reach their own rows.

create table public.lesson_progress (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  -- "cert/lesson", such as "a-plus-core-1/laptop-hardware"
  lesson_id text not null check (char_length(lesson_id) between 1 and 200),
  quiz_passed_at timestamptz,
  task_done_at timestamptz,
  completed_at timestamptz,
  -- Ticked items of a checklist task
  checked text[] not null default '{}' check (cardinality(checked) <= 100),
  primary key (user_id, lesson_id)
);

create table public.quiz_attempts (
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  -- Made in the browser, so sending the same attempt twice saves it once
  id uuid not null,
  lesson_id text not null check (char_length(lesson_id) between 1 and 200),
  attempted_at timestamptz not null,
  score integer not null check (score >= 0),
  total integer not null check (total between 1 and 100),
  -- Question id to picked option id
  answers jsonb not null check (jsonb_typeof(answers) = 'object' and pg_column_size(answers) < 10000),
  primary key (user_id, id),
  check (score <= total)
);

create table public.user_state (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  last_lesson_id text check (char_length(last_lesson_id) <= 200),
  last_lesson_at timestamptz,
  learn_mode text check (learn_mode in ('watch', 'read')),
  learn_mode_at timestamptz
);

-- A second safety net for finished work: whatever a device sends, a saved pass,
-- task or completion is never erased, and the earliest date wins.
-- (In Postgres, least() and greatest() skip nulls.)
create function public.keep_finished_work() returns trigger
language plpgsql set search_path = '' as $$
begin
  new.quiz_passed_at := least(old.quiz_passed_at, new.quiz_passed_at);
  new.task_done_at := least(old.task_done_at, new.task_done_at);
  new.completed_at := least(old.completed_at, new.completed_at);
  if new.completed_at is null and new.quiz_passed_at is not null and new.task_done_at is not null then
    new.completed_at := greatest(new.quiz_passed_at, new.task_done_at);
  end if;
  return new;
end;
$$;

create trigger keep_finished_work
  before update on public.lesson_progress
  for each row execute function public.keep_finished_work();

alter table public.lesson_progress enable row level security;
alter table public.quiz_attempts enable row level security;
alter table public.user_state enable row level security;

create policy "Users read their own progress" on public.lesson_progress
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Users add their own progress" on public.lesson_progress
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Users change their own progress" on public.lesson_progress
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

create policy "Users read their own attempts" on public.quiz_attempts
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Users add their own attempts" on public.quiz_attempts
  for insert to authenticated with check ((select auth.uid()) = user_id);

create policy "Users read their own state" on public.user_state
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Users add their own state" on public.user_state
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Users change their own state" on public.user_state
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

-- Table access. Signed-out visitors get none, and nobody can delete or edit attempts.
revoke all on public.lesson_progress, public.quiz_attempts, public.user_state from anon, authenticated;
grant select, insert, update on public.lesson_progress, public.user_state to authenticated;
grant select, insert on public.quiz_attempts to authenticated;
