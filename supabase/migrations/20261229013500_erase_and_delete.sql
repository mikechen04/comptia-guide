-- Lets signed-in users erase their progress or delete their account.

-- When the user last erased their progress. Other devices compare it with their
-- own copy, so work from before that time doesn't come back.
alter table public.user_state add column erased_at timestamptz;

-- Users can read erased_at but not set it. Only erase_progress() does.
revoke insert, update on public.user_state from authenticated;
grant insert (user_id, last_lesson_id, last_lesson_at, learn_mode, learn_mode_at) on public.user_state to authenticated;
grant update (user_id, last_lesson_id, last_lesson_at, learn_mode, learn_mode_at) on public.user_state to authenticated;

-- A device that hasn't heard about the erase may still send old work. These drop it.
-- (Postgres runs triggers in name order, so drop_erased_work comes before keep_finished_work.)
create function public.drop_erased_lesson_work() returns trigger
language plpgsql set search_path = '' as $$
declare
  erased timestamptz := (select s.erased_at from public.user_state s where s.user_id = new.user_id);
begin
  if new.quiz_passed_at <= erased or new.task_done_at <= erased or new.completed_at <= erased then
    if new.quiz_passed_at <= erased then new.quiz_passed_at := null; end if;
    if new.task_done_at <= erased then
      new.task_done_at := null;
      new.checked := '{}';
    end if;
    new.completed_at := case
      when new.quiz_passed_at is not null and new.task_done_at is not null
      then greatest(new.quiz_passed_at, new.task_done_at)
    end;
  end if;
  return new;
end;
$$;

create trigger drop_erased_work
  before insert or update on public.lesson_progress
  for each row execute function public.drop_erased_lesson_work();

create function public.drop_erased_attempt() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.attempted_at <= (select s.erased_at from public.user_state s where s.user_id = new.user_id) then
    return null; -- Skips the row without an error.
  end if;
  return new;
end;
$$;

create trigger drop_erased_work
  before insert on public.quiz_attempts
  for each row execute function public.drop_erased_attempt();

create function public.drop_erased_last_lesson() returns trigger
language plpgsql set search_path = '' as $$
begin
  if new.last_lesson_at <= new.erased_at then
    new.last_lesson_id := null;
    new.last_lesson_at := null;
  end if;
  return new;
end;
$$;

create trigger drop_erased_work
  before update on public.user_state
  for each row execute function public.drop_erased_last_lesson();

-- Erases the caller's progress and nobody else's. The profile stays.
-- `at` is the device's clock, so work it does next counts as newer than the erase.
-- It can't be in the future, or later work would be dropped.
create function public.erase_progress(at timestamptz) returns timestamptz
language plpgsql security definer set search_path = '' as $$
declare
  me uuid := auth.uid();
  erased timestamptz := date_trunc('milliseconds', least(at, now()));
begin
  if me is null then raise exception 'Not signed in'; end if;

  insert into public.user_state as s (user_id, erased_at) values (me, erased)
    on conflict (user_id) do update
      set erased_at = greatest(s.erased_at, excluded.erased_at), last_lesson_id = null, last_lesson_at = null
    returning s.erased_at into erased;
  delete from public.lesson_progress where user_id = me;
  delete from public.quiz_attempts where user_id = me;
  return erased;
end;
$$;

-- Deletes the caller's account and nobody else's. Progress, profile, picture and
-- sign-ins go with it, because those tables delete along with the user.
create function public.delete_account() returns void
language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  delete from auth.users where id = auth.uid();
end;
$$;

revoke all on function public.erase_progress(timestamptz), public.delete_account() from public, anon;
grant execute on function public.erase_progress(timestamptz), public.delete_account() to authenticated;
