-- Profiles and the leaderboard.
-- A profile is private until its owner turns on show_on_leaderboard.

create table public.profiles (
  user_id uuid primary key default auth.uid() references auth.users (id) on delete cascade,
  -- No spaces at the ends, and no invisible characters that could fake someone else's name
  display_name text not null check (
    char_length(display_name) between 2 and 20
    and display_name = btrim(display_name)
    and display_name !~ '[\u0001-\u001F\u007F-\u009F\u200B-\u200F\u2028-\u202E\u2060-\u206F\uFEFF]'
  ),
  -- A small JPEG that the browser has already cropped and shrunk. Never a link to another site.
  avatar text check (char_length(avatar) <= 30000 and avatar ~ '^data:image/jpeg;base64,[A-Za-z0-9+/]+={0,2}$'),
  show_on_leaderboard boolean not null default false,
  -- For the site owner: tick this in the Supabase table editor to hide someone. Users can't change it.
  blocked boolean not null default false
);

-- "Mike" and "mike" count as the same name.
create unique index profiles_display_name on public.profiles (lower(display_name));

alter table public.profiles enable row level security;

create policy "Users read their own profile" on public.profiles
  for select to authenticated using ((select auth.uid()) = user_id);
create policy "Users add their own profile" on public.profiles
  for insert to authenticated with check ((select auth.uid()) = user_id);
create policy "Users change their own profile" on public.profiles
  for update to authenticated using ((select auth.uid()) = user_id) with check ((select auth.uid()) = user_id);

revoke all on public.profiles from anon, authenticated;
grant select (user_id, display_name, avatar, show_on_leaderboard) on public.profiles to authenticated;
grant insert (user_id, display_name, avatar, show_on_leaderboard) on public.profiles to authenticated;
grant update (user_id, display_name, avatar, show_on_leaderboard) on public.profiles to authenticated;

-- The only way to see other people. It runs with the owner's rights, so it returns just
-- the name, picture and XP of people who opted in: no ids, emails or lesson history.
-- It gives the top 50, plus the caller's own row if they're further down.
-- The XP amounts must match src/lib/level.ts. A test checks that they do.
create function public.leaderboard()
returns table (place bigint, display_name text, avatar text, xp bigint, is_you boolean)
language sql stable security definer set search_path = '' as $$
  with scores as (
    select
      p.user_id,
      p.display_name,
      p.avatar,
      coalesce(sum(
        case when l.quiz_passed_at is not null then 50 else 0 end
        + case when l.task_done_at is not null then 30 else 0 end
        + case when l.completed_at is not null then 20 else 0 end
      ), 0)::bigint as xp
    from public.profiles p
    left join public.lesson_progress l on l.user_id = p.user_id
    where p.show_on_leaderboard and not p.blocked
    group by p.user_id
  ),
  ranked as (
    select s.*, rank() over (order by s.xp desc) as place,
      row_number() over (order by s.xp desc, lower(s.display_name)) as position
    from scores s
  )
  select r.place, r.display_name, r.avatar, r.xp, coalesce(r.user_id = auth.uid(), false)
  from ranked r
  where r.position <= 50 or r.user_id = auth.uid()
  order by r.position;
$$;

revoke all on function public.leaderboard() from public;
grant execute on function public.leaderboard() to anon, authenticated;
