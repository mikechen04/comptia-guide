-- Mistake reports and suggestions, from anyone, signed in or not.
-- Visitors can only send. The site owner reads them in the Supabase table editor.

create table public.feedback (
  id bigint generated always as identity primary key,
  sent_at timestamptz not null default now(),
  kind text not null check (kind in ('mistake', 'suggestion')),
  message text not null check (char_length(message) between 3 and 2000),
  -- Where it was sent from, such as "/certs/a-plus-core-1/common-ports"
  page text not null check (char_length(page) <= 200 and page ~ '^/[A-Za-z0-9/_-]*$'),
  -- The question's id in its content file, when it's about one question
  question_id text check (char_length(question_id) <= 100 and question_id ~ '^[a-z0-9-]+$'),
  -- Empty for guests. Deleting an account deletes what it sent.
  user_id uuid references auth.users (id) on delete cascade,
  -- For the site owner: tick this once it's dealt with.
  done boolean not null default false
);

create index feedback_sent_at on public.feedback (sent_at);
create index feedback_user_id on public.feedback (user_id);

-- No policies and no grants, so visitors can't read or change the table. They go through the function below.
alter table public.feedback enable row level security;
revoke all on public.feedback from anon, authenticated;

-- The only way to send. It sets the sender itself, so nobody can write as someone else.
-- Limits, so a script can't fill the database: 10 an hour per account, and 50 an hour
-- and 200 a day for everyone together. Error PT429 reaches the site as "too many requests".
create function public.send_feedback(kind text, message text, page text, question_id text default null)
returns void
language plpgsql security definer set search_path = '' as $$
declare
  sender uuid := auth.uid();
begin
  -- One at a time, so many requests at once can't slip past the counts.
  perform pg_advisory_xact_lock(hashtext('send_feedback'));
  if (select count(*) from public.feedback f where f.sent_at > now() - interval '1 hour') >= 50
    or (select count(*) from public.feedback f where f.sent_at > now() - interval '1 day') >= 200
    or (select count(*) from public.feedback f where f.user_id = sender and f.sent_at > now() - interval '1 hour') >= 10
  then
    raise exception 'Too many messages' using errcode = 'PT429';
  end if;
  insert into public.feedback (kind, message, page, question_id, user_id)
  values (send_feedback.kind, btrim(send_feedback.message), send_feedback.page, send_feedback.question_id, sender);
end;
$$;

revoke all on function public.send_feedback(text, text, text, text) from public;
grant execute on function public.send_feedback(text, text, text, text) to anon, authenticated;
