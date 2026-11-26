-- Room lifecycle and cleanup — build spec §5, Cleanup.
--
-- Ending a room here sets status, ended_at and deletes its chat. It does
-- NOT call LiveKit deleteRoom: Postgres cannot reach the SFU. The API
-- route does that for rooms a person ends, and an Edge Function sweeps up
-- after the cron job for rooms that time out (see the note at the bottom).

-- ──────────────────── generating a room code ─────────────────────
-- 6 digits, retried on collision, and never a code from a room that
-- ended less than 24 hours ago.

create or replace function public.generate_room_code()
returns text
language plpgsql
volatile
set search_path = public
as $$
declare
  candidate text;
  attempt   integer := 0;
begin
  loop
    attempt := attempt + 1;
    candidate := lpad((floor(random() * 1000000))::int::text, 6, '0');

    exit when not exists (
      select 1
      from public.rooms r
      where r.code = candidate
        and (
          r.status <> 'ended'
          or r.ended_at > now() - interval '24 hours'
        )
    );

    if attempt >= 50 then
      raise exception 'could not find a free room code after % attempts', attempt;
    end if;
  end loop;

  return candidate;
end;
$$;

-- ─────────────────────────── ending a room ───────────────────────

create or replace function public.end_room(target uuid, at timestamptz default now())
returns void
language plpgsql
volatile
security definer
set search_path = public
as $$
begin
  update public.rooms
     set status   = 'ended',
         ended_at = coalesce(ended_at, at)
   where id = target
     and status <> 'ended';

  -- Chat is deleted when the room ends (spec §2, §12).
  delete from public.messages where room_id = target;
end;
$$;

-- ───────────────────────── scheduled cleanup ─────────────────────

create or replace function public.sweep_rooms()
returns void
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  stale uuid;
begin
  -- The host left and did not come back within five minutes.
  for stale in
    select id from public.rooms
     where status <> 'ended'
       and host_left_at is not null
       and host_left_at < now() - interval '5 minutes'
  loop
    perform public.end_room(stale);
  end loop;

  -- Nothing has happened in the room for 24 hours.
  for stale in
    select id from public.rooms
     where status <> 'ended'
       and last_activity_at < now() - interval '24 hours'
  loop
    perform public.end_room(stale);
  end loop;

  -- Rooms and their people are deleted 7 days after ending.
  delete from public.rooms
   where status = 'ended'
     and ended_at < now() - interval '7 days';

  -- Reports are kept for 90 days (spec §12).
  delete from public.reports
   where created_at < now() - interval '90 days';
end;
$$;

-- pg_cron must be enabled on the project first (Database → Extensions).
create extension if not exists pg_cron;

select cron.schedule(
  'watchparty-sweep-rooms',
  '*/5 * * * *',
  $$select public.sweep_rooms()$$
);

-- NOTE: sweep_rooms() ends rooms in the database only. Deleting the
-- matching LiveKit room is build-order step 11; the plan is a Supabase
-- Edge Function on the same five-minute schedule that reads rooms ended
-- in the last ten minutes and calls deleteRoom for each.
