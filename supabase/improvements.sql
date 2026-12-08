-- Private files, push notifications, Team Finder, team moves, public gallery and safer access codes.
-- Run this once in Supabase (SQL Editor > New query > paste > Run) AFTER mentors-judging.sql.
-- Safe to run again.

-- ---------- access codes ----------
-- Any code still on its 'change-me-*' default gets a random one. Read the new codes in
-- Table editor > role_codes and hand them out in person.
update role_codes set code = left(replace(gen_random_uuid()::text, '-', ''), 12) where code like 'change-me-%';

-- ---------- private submission files ----------
-- Files used to be public to anyone with the link. Now only the team, judges and organisers can open
-- them, through links that expire after an hour. The app stores the storage path instead of a URL.
update storage.buckets set public = false where id = 'submissions';
update submissions set file_url = regexp_replace(file_url, '^.*/object/public/submissions/', '')
  where file_url like '%/object/public/submissions/%';

drop policy if exists "submission files read" on storage.objects;
create policy "submission files read" on storage.objects for select to authenticated using (
  bucket_id = 'submissions' and (
    public.my_role() in ('Judge','Organiser')
    -- objects.name, not plain name: inside this subquery "name" would mean profiles.name (the person's name).
    or exists (select 1 from public.profiles p where p.id::text = (storage.foldername(objects.name))[1] and p.team = public.my_team())
  )
);
drop policy if exists "submission files upload" on storage.objects;
create policy "submission files upload" on storage.objects for insert to authenticated with check (
  bucket_id = 'submissions' and (storage.foldername(name))[1] = auth.uid()::text
  and public.my_role() is not null and public.before_freeze()
);

-- ---------- push notifications ----------
-- One row per phone/browser. No policies: only the functions below and the push Edge Function
-- (which uses the service role key) can touch it.
create table if not exists push_subscriptions (
  endpoint text primary key check (endpoint ~ '^https://' and length(endpoint) <= 1000),
  user_id uuid not null references auth.users(id) on delete cascade,
  p256dh text not null check (length(p256dh) <= 200),
  auth text not null check (length(auth) <= 100),
  created_at timestamptz default now()
);
alter table push_subscriptions enable row level security;

-- A shared phone moves to whoever turned notifications on last.
create or replace function save_push(p_endpoint text, p_p256dh text, p_auth text) returns void
language plpgsql security definer set search_path = public as
$$
begin
  if my_role() is null then raise exception 'Only participants can turn on notifications'; end if;
  insert into push_subscriptions (endpoint, user_id, p256dh, auth) values (p_endpoint, auth.uid(), p_p256dh, p_auth)
  on conflict (endpoint) do update set user_id = excluded.user_id, p256dh = excluded.p256dh, auth = excluded.auth;
end $$;

create or replace function drop_push(p_endpoint text) returns void
language sql security definer set search_path = public as
$$ delete from push_subscriptions where endpoint = p_endpoint and user_id = auth.uid() $$;

-- ---------- team finder ----------
create table if not exists team_posts (
  id bigint generated always as identity primary key,
  user_id uuid not null unique default auth.uid() references profiles(id) on delete cascade,
  name text not null default '',
  team text not null default '',
  kind text not null check (kind in ('seeking','recruiting')),
  skills text not null default '' check (length(skills) <= 200),
  note text not null default '' check (length(note) <= 300),
  created_at timestamptz default now()
);
alter table team_posts enable row level security;

-- Who posted, and their name and team, always come from the server.
create or replace function stamp_team_post() returns trigger
language plpgsql security definer set search_path = public as
$$
begin
  if tg_op = 'INSERT' then new.user_id := auth.uid(); new.created_at := now(); else new.user_id := old.user_id; end if;
  select name, team into new.name, new.team from profiles where id = new.user_id;
  return new;
end $$;
drop trigger if exists stamp_team_post on team_posts;
create trigger stamp_team_post before insert or update on team_posts for each row execute function stamp_team_post();

drop policy if exists "team posts read" on team_posts;
create policy "team posts read" on team_posts for select to authenticated using (my_role() is not null);
drop policy if exists "team posts insert" on team_posts;
create policy "team posts insert" on team_posts for insert to authenticated with check (my_role() = 'Hackers' and user_id = auth.uid());
drop policy if exists "team posts update" on team_posts;
create policy "team posts update" on team_posts for update to authenticated using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "team posts delete" on team_posts;
create policy "team posts delete" on team_posts for delete to authenticated using (user_id = auth.uid() or my_role() = 'Organiser');

-- An approved hacker moves to another team (or starts a new one) with that team's code.
-- Teams lock at code freeze so nobody can join a finished project.
create or replace function switch_team(p_team text, p_team_code text) returns profiles
language plpgsql security definer set search_path = public as
$$
declare result profiles; v_team text := trim(p_team); existing text;
begin
  if my_role() is distinct from 'Hackers' then raise exception 'Only approved hackers can move team'; end if;
  if not before_freeze() then raise exception 'Teams are locked after code freeze'; end if;
  if length(v_team) = 0 or length(v_team) > 60 then raise exception 'Enter a team name of up to 60 characters'; end if;
  select name into existing from teams where lower(name) = lower(v_team);
  if existing is null then
    if length(coalesce(p_team_code, '')) < 4 then raise exception 'Choose a team code of at least 4 characters'; end if;
    insert into teams (name, code) values (v_team, p_team_code);
  else
    if not exists (select 1 from teams where name = existing and code = p_team_code) then
      raise exception 'Wrong team code for %', existing;
    end if;
    v_team := existing;
  end if;
  if v_team = my_team() then raise exception 'You are already in %', v_team; end if;
  update profiles set team = v_team where id = auth.uid() returning * into result;
  update team_posts set team = v_team where user_id = auth.uid();
  return result;
end $$;

-- ---------- public project gallery ----------
-- Organisers switch it on under Dashboard. Only titles, descriptions and links are ever returned:
-- no files, no scores, no names.
create or replace function public_gallery()
returns table (id bigint, team text, title text, category text, descr text, demo text, repo text)
language sql stable security definer set search_path = public as
$$
  select s.id, s.team, s.title, s.category, s.descr, s.demo, s.repo
  from submissions s
  where coalesce((select (value->>'on')::boolean from settings where key = 'gallery_public'), false)
  order by s.title
$$;
grant execute on function public_gallery() to anon, authenticated;

-- ---------- keep team chats private ----------
-- Team chat is shared by everyone whose profile has the same team name. Staff type their group name
-- freely, so without this a mentor who entered "Alpha" could read team Alpha's chat (and the reverse).
-- Hacker teams and staff groups can no longer share a name.
create or replace function keep_team_chats_apart() returns trigger
language plpgsql security definer set search_path = public as
$$
begin
  if exists (select 1 from profiles p where p.id <> new.id and lower(p.team) = lower(new.team)
             and (p.role = 'Hackers') <> (new.role = 'Hackers'))
     or (new.role <> 'Hackers' and exists (select 1 from teams where lower(name) = lower(new.team))) then
    raise exception '"%" is already used by a %. Please choose a different name.',
      new.team, case when new.role = 'Hackers' then 'staff group' else 'hacker team' end;
  end if;
  return new;
end $$;
drop trigger if exists keep_team_chats_apart on profiles;
create trigger keep_team_chats_apart before insert or update of team, role on profiles
  for each row execute function keep_team_chats_apart();

-- Check for clashes that already exist (run on its own; rename the staff member's team if any show up):
-- select lower(team) as team, string_agg(name || ' (' || role || ')', ', ') as people
-- from profiles group by lower(team)
-- having bool_or(role = 'Hackers') and bool_or(role <> 'Hackers');

-- ---------- speed ----------
-- Chat loads the newest 300 messages, and the rate limit counts each user's recent messages.
create index if not exists messages_created_at on messages (created_at desc);
create index if not exists messages_user_recent on messages (user_id, created_at desc);

-- ---------- realtime ----------
do $$ begin
  alter publication supabase_realtime add table team_posts;
exception when duplicate_object then null;
end $$;
