-- Limits how many hackers can be accepted. Mentors, judges and organisers do not take up a place.
-- Run this once in Supabase (SQL Editor > New query > paste > Run) AFTER applications.sql.
-- Safe to run again: it never resets a limit you have changed.
--
-- To change the limit: Table editor > settings > max_hackers. It takes effect immediately.
-- Lowering it below the number already accepted removes nobody; it only blocks new acceptances.

insert into settings (key, value) values ('max_hackers', '{"n": 100}') on conflict (key) do nothing;

-- A trigger rather than a check in review_application, so every route to "accepted" is covered:
-- the Applications screen, a staff member re-joining as a hacker, and edits in the Table editor.
create or replace function enforce_hacker_limit() returns trigger
language plpgsql security definer set search_path = public as
$$
declare v_limit int;
begin
  if new.role <> 'Hackers' or new.status <> 'approved'
     or (tg_op = 'UPDATE' and old.role = 'Hackers' and old.status = 'approved') then
    return new;
  end if;
  -- Taken before counting, so two organisers accepting at the same moment cannot both get the last place.
  perform pg_advisory_xact_lock(hashtext('max_hackers'));
  v_limit := coalesce((select (value->>'n')::int from settings where key = 'max_hackers'), 100);
  if (select count(*) from profiles where role = 'Hackers' and status = 'approved' and id <> new.id) >= v_limit then
    raise exception 'All % places are taken. Reject an accepted hacker first to free a place.', v_limit;
  end if;
  return new;
end $$;

drop trigger if exists enforce_hacker_limit on profiles;
create trigger enforce_hacker_limit before insert or update of status, role on profiles
  for each row execute function enforce_hacker_limit();

-- Everyone enters as a team, so organisers accept or reject a whole team at once. If there are not
-- enough places for everyone in it, nobody is accepted. review_application stays for removing one person.
create or replace function review_team(p_team text, p_status text, p_note text default '')
returns void
language plpgsql security definer set search_path = public as
$$
declare v_limit int; v_taken int; v_needed int;
begin
  if my_role() is distinct from 'Organiser' then raise exception 'Only organisers can review applications'; end if;
  if p_status not in ('approved','rejected') then raise exception 'Invalid status'; end if;
  perform pg_advisory_xact_lock(hashtext('max_hackers'));
  if not exists (select 1 from profiles where team = p_team and role = 'Hackers') then raise exception 'Team not found'; end if;
  if p_status = 'approved' then
    v_limit := coalesce((select (value->>'n')::int from settings where key = 'max_hackers'), 100);
    select count(*) into v_taken from profiles where role = 'Hackers' and status = 'approved';
    select count(*) into v_needed from profiles where role = 'Hackers' and team = p_team and status <> 'approved';
    if v_taken + v_needed > v_limit then
      raise exception 'Team % needs % place(s), but only % left.', p_team, v_needed, greatest(v_limit - v_taken, 0);
    end if;
  end if;
  update profiles set status = p_status where team = p_team and role = 'Hackers' and status <> p_status;
  update applications a set note = left(coalesce(p_note, ''), 500), reviewed_by = auth.uid(), reviewed_at = now()
    from profiles p where p.id = a.id and p.team = p_team and p.role = 'Hackers';
end $$;
