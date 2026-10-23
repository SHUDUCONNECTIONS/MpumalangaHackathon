-- Mentor help queue and fairer judging.
-- Run this once in Supabase (SQL Editor > New query > paste > Run) AFTER applications.sql.
-- Safe to run again.

-- ---------- judging ----------
-- Judges see only their own scores, so early scores cannot sway later ones. Organisers see all.
drop policy if exists "scores read" on scores;
create policy "scores read" on scores for select to authenticated using (
  judge_id = auth.uid() or my_role() = 'Organiser'
);

-- How many judges have scored each submission, without revealing the scores.
-- Judges use it to pick the submissions that still need judging.
create or replace function score_counts() returns table (submission_id bigint, judges int)
language sql stable security definer set search_path = public as
$$
  select s.id, count(sc.id)::int
  from submissions s left join scores sc on sc.submission_id = s.id
  where my_role() in ('Judge','Organiser')
  group by s.id
$$;

-- Criterion weights and the minimum number of judges per submission live in `settings`
-- under the keys 'weights' and 'min_judges' (organisers edit them under Judging > Results).

-- ---------- mentor help queue ----------
create table if not exists help_requests (
  id bigint generated always as identity primary key,
  user_id uuid not null default auth.uid(),
  team text not null default '',
  by_name text not null default '',
  topic text not null check (topic in ('Technical','Design','Pitch','Tourism','Other')),
  details text not null check (length(details) between 1 and 500),
  location text not null default '' check (length(location) <= 60),
  status text not null default 'open' check (status in ('open','claimed','done','cancelled')),
  mentor_id uuid,
  mentor_name text not null default '',
  created_at timestamptz default now(),
  claimed_at timestamptz,
  done_at timestamptz
);
-- One live request per team, so the queue stays fair.
create unique index if not exists help_one_live_per_team on help_requests (team) where status in ('open','claimed');
alter table help_requests enable row level security;

-- Stamp who asked server-side so it cannot be spoofed; new requests always start open.
create or replace function stamp_help() returns trigger
language plpgsql security definer set search_path = public as
$$
begin
  new.user_id := auth.uid();
  select name, team into new.by_name, new.team from profiles where id = auth.uid();
  new.status := 'open'; new.mentor_id := null; new.mentor_name := '';
  new.claimed_at := null; new.done_at := null; new.created_at := now();
  return new;
end $$;
drop trigger if exists stamp_help on help_requests;
create trigger stamp_help before insert on help_requests for each row execute function stamp_help();

drop policy if exists "help read" on help_requests;
create policy "help read" on help_requests for select to authenticated using (
  team = my_team() or my_role() in ('Mentor','Judge','Organiser')
);
drop policy if exists "help insert" on help_requests;
create policy "help insert" on help_requests for insert to authenticated with check (my_role() = 'Hackers');
-- No update/delete policies: status changes go through the functions below.

-- Mentors (and organisers) move a request along: claim, finish, or hand back to the queue.
-- The asking team can cancel its own request.
create or replace function update_help(p_id bigint, p_action text) returns help_requests
language plpgsql security definer set search_path = public as
$$
declare r help_requests; staff boolean := my_role() in ('Mentor','Organiser');
begin
  select * into r from help_requests where id = p_id for update;
  if r.id is null then raise exception 'Request not found'; end if;
  if p_action = 'claim' then
    if not staff then raise exception 'Only mentors can claim requests'; end if;
    if r.status <> 'open' then raise exception 'Someone has already taken this request'; end if;
    update help_requests set status = 'claimed', mentor_id = auth.uid(), claimed_at = now(),
      mentor_name = (select name from profiles where id = auth.uid())
    where id = p_id returning * into r;
  elsif p_action = 'release' then
    if r.status <> 'claimed' or (r.mentor_id <> auth.uid() and my_role() <> 'Organiser') then raise exception 'You cannot release this request'; end if;
    update help_requests set status = 'open', mentor_id = null, mentor_name = '', claimed_at = null where id = p_id returning * into r;
  elsif p_action = 'done' then
    if r.status <> 'claimed' or (r.mentor_id <> auth.uid() and my_role() <> 'Organiser') then raise exception 'You cannot close this request'; end if;
    update help_requests set status = 'done', done_at = now() where id = p_id returning * into r;
  elsif p_action = 'cancel' then
    if r.status not in ('open','claimed') or (r.team is distinct from my_team() and my_role() <> 'Organiser') then raise exception 'You cannot cancel this request'; end if;
    update help_requests set status = 'cancelled', done_at = now() where id = p_id returning * into r;
  else
    raise exception 'Unknown action';
  end if;
  return r;
end $$;

-- Hackers only see their own team's requests; this tells them how long the queue is and their place in it.
create or replace function help_queue() returns table (waiting int, ahead int)
language sql stable security definer set search_path = public as
$$
  select count(*)::int,
    count(*) filter (where created_at < (select created_at from help_requests where team = my_team() and status = 'open'))::int
  from help_requests
  where status = 'open' and my_role() is not null
$$;

-- Extends delete_my_data() from schema.sql to cover help requests.
create or replace function delete_my_data() returns void
language plpgsql security definer set search_path = public, auth as
$$
begin
  if auth.uid() is null then return; end if;
  delete from messages where user_id = auth.uid();
  delete from scores where judge_id = auth.uid();
  delete from help_requests where user_id = auth.uid();
  update help_requests set mentor_id = null, mentor_name = 'Removed' where mentor_id = auth.uid();
  update submissions set by_name = 'Removed' where user_id = auth.uid();
  delete from profiles where id = auth.uid();
  delete from auth.users where id = auth.uid();
end $$;

-- ---------- realtime ----------
do $$ begin
  alter publication supabase_realtime add table help_requests;
exception when duplicate_object then null;
end $$;
