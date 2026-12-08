-- Age on the application, and the 1-to-5-people team rule.
-- Run this once in Supabase (SQL Editor > New query > paste > Run) AFTER capacity.sql.
-- Safe to run again: it never resets a team size you have changed.
--
-- There is no age limit: the hackathon is aimed at tertiary students, but anyone can apply.
-- Age is asked so organisers know who is coming. The range check only catches typos.
--
-- To change the team size: Table editor > settings > max_team_size. It takes effect immediately.
-- Lowering it removes nobody; it only stops new people joining a team that is already that big.

-- ---------- age ----------
-- Nullable: applications sent before this file was run have no age.
alter table applications add column if not exists age smallint;
alter table applications drop constraint if exists applications_age_check;
alter table applications add constraint applications_age_check check (age is null or age between 10 and 100);

-- Replaces the version in applications.sql: hackers now also give their age.
drop function if exists join_hackathon(text, text, text, text, text, text, text, text, text, text);
create or replace function join_hackathon(
  p_name text, p_team text, p_role text, p_code text default '', p_team_code text default '',
  p_email text default '', p_phone text default '', p_organisation text default '', p_skills text default '', p_motivation text default '',
  p_age int default null
)
returns profiles
language plpgsql security definer set search_path = public as
$$
declare result profiles; v_team text := trim(p_team); existing text;
begin
  if auth.uid() is null then raise exception 'Not signed in'; end if;
  if length(trim(p_name)) = 0 or length(v_team) = 0 then raise exception 'Name and team are required'; end if;
  if length(trim(p_name)) > 80 then raise exception 'Use a name of up to 80 characters'; end if;
  if length(v_team) > 60 then raise exception 'Use a team name of up to 60 characters'; end if;
  if p_role <> 'Hackers' then
    if not exists (select 1 from role_codes where role = p_role and code = p_code) then
      raise exception 'Wrong access code for %', p_role;
    end if;
  else
    if p_age is null or p_age not between 10 and 100 then raise exception 'Enter your age in years'; end if;
    if trim(p_email) !~* '^[^@\s]+@[^@\s]+\.[^@\s]+$' then raise exception 'Enter a valid email address'; end if;
    if length(trim(p_organisation)) = 0 then raise exception 'School or organisation is required'; end if;
    if length(trim(p_motivation)) = 0 then raise exception 'Tell us about the solution you want to build'; end if;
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
  end if;
  insert into profiles (id, name, team, role, status)
  values (auth.uid(), trim(p_name), v_team, p_role, case when p_role = 'Hackers' then 'pending' else 'approved' end)
  on conflict (id) do update set name = excluded.name, team = excluded.team, role = excluded.role,
    -- a hacker cannot reset their own decision by joining again; a valid staff code always lets you in
    status = case when excluded.role = 'Hackers' then profiles.status else 'approved' end
  returning * into result;
  if p_role = 'Hackers' then
    insert into applications (id, email, phone, organisation, skills, motivation, age)
    values (auth.uid(), trim(p_email), trim(p_phone), trim(p_organisation), trim(p_skills), trim(p_motivation), p_age)
    on conflict (id) do update set email = excluded.email, phone = excluded.phone, organisation = excluded.organisation,
      skills = excluded.skills, motivation = excluded.motivation, age = excluded.age;
  end if;
  return result;
end $$;

-- ---------- team size ----------
insert into settings (key, value) values ('max_team_size', '{"n": 5}') on conflict (key) do nothing;

-- A trigger, so every way into a team is covered: applying, Team Finder moves, an organiser
-- un-rejecting someone, and edits in the Table editor. Pending applicants hold a seat in their
-- team; rejected ones do not. Only someone arriving in a team is checked, so accepting a team
-- that is already over the size (e.g. after the limit was lowered) still works.
create or replace function enforce_team_size() returns trigger
language plpgsql security definer set search_path = public as
$$
declare v_max int; v_count int;
begin
  if new.role <> 'Hackers' or new.status = 'rejected' then return new; end if;
  if tg_op = 'UPDATE' and old.role = 'Hackers' and old.status <> 'rejected' and lower(old.team) = lower(new.team) then
    return new;
  end if;
  -- Taken before counting, so two people cannot both take the last seat in a team.
  perform pg_advisory_xact_lock(hashtext('team:' || lower(new.team)));
  v_max := coalesce((select (value->>'n')::int from settings where key = 'max_team_size'), 5);
  select count(*) into v_count from profiles
    where lower(team) = lower(new.team) and role = 'Hackers' and status <> 'rejected' and id <> new.id;
  if v_count >= v_max then
    raise exception 'Team % is full: a team can have up to % people. Choose another team name.', new.team, v_max;
  end if;
  return new;
end $$;

drop trigger if exists enforce_team_size on profiles;
create trigger enforce_team_size before insert or update of team, role, status on profiles
  for each row execute function enforce_team_size();

-- Make the API pick up the new join_hackathon straight away.
notify pgrst, 'reload schema';
