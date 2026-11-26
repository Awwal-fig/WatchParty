-- WatchParty schema — build spec §5.
-- The browser never writes to these tables: every write goes through a
-- Next.js route using the service-role key, after a permission check.

create extension if not exists pgcrypto;

-- ───────────────────────────── rooms ─────────────────────────────

create table public.rooms (
  id                 uuid primary key default gen_random_uuid(),
  code               text not null,
  name               text not null check (char_length(name) between 1 and 40),
  type               text not null default 'private'
                       check (type in ('private', 'public')),
  host_user_id       uuid not null,
  status             text not null default 'lobby'
                       check (status in ('lobby', 'live', 'paused', 'ended')),
  control_mode       text not null default 'everyone'
                       check (control_mode in ('everyone', 'host_only', 'selected')),
  locked             boolean not null default false,
  movie_title        text,
  movie_duration_sec integer,
  movie_size_bytes   bigint,
  quality            text not null default 'standard'
                       check (quality in ('data_saver', 'standard', 'hd')),
  livekit_room_name  text not null,
  created_at         timestamptz not null default now(),
  last_activity_at   timestamptz not null default now(),
  host_left_at       timestamptz,
  ended_at           timestamptz
);

-- A code is unique among rooms that have not ended, and is never reused
-- within 24 hours of a room ending (spec §5, Codes).
create unique index rooms_code_live_idx
  on public.rooms (code)
  where status <> 'ended';

create index rooms_code_recent_idx
  on public.rooms (code, ended_at);

create index rooms_host_left_idx
  on public.rooms (host_left_at)
  where status <> 'ended';

create index rooms_activity_idx
  on public.rooms (last_activity_at)
  where status <> 'ended';

-- ────────────────────────── participants ─────────────────────────

create table public.participants (
  id           uuid primary key default gen_random_uuid(),
  room_id      uuid not null references public.rooms (id) on delete cascade,
  user_id      uuid not null,
  display_name text not null check (char_length(btrim(display_name)) between 1 and 20),
  role         text not null default 'viewer' check (role in ('host', 'viewer')),
  can_control  boolean not null default true,
  muted        boolean not null default false,
  removed      boolean not null default false,
  ready        boolean not null default false,
  joined_at    timestamptz not null default now(),
  left_at      timestamptz
);

create unique index participants_room_user_idx
  on public.participants (room_id, user_id);

-- Display names are unique per room, case-insensitively, among people who
-- have not been removed (spec §5).
create unique index participants_room_name_idx
  on public.participants (room_id, lower(btrim(display_name)))
  where removed = false;

create index participants_room_idx on public.participants (room_id);

-- ──────────────────────────── messages ───────────────────────────

create table public.messages (
  id             uuid primary key default gen_random_uuid(),
  room_id        uuid not null references public.rooms (id) on delete cascade,
  participant_id uuid references public.participants (id) on delete set null,
  type           text not null check (type in ('chat', 'reaction', 'system')),
  body           text not null check (char_length(body) <= 300),
  created_at     timestamptz not null default now()
);

create index messages_room_created_idx on public.messages (room_id, created_at);

-- ──────────────────────────── reports ────────────────────────────
-- No foreign key on room_id: reports outlive the room they came from.

create table public.reports (
  id                      uuid primary key default gen_random_uuid(),
  room_id                 uuid not null,
  reporter_participant_id uuid not null,
  reported_participant_id uuid not null,
  reason                  text not null
                            check (reason in ('spam', 'harassment', 'inappropriate', 'other')),
  details                 text check (char_length(details) <= 500),
  last_messages           jsonb not null default '[]'::jsonb,
  created_at              timestamptz not null default now()
);

create index reports_created_idx on public.reports (created_at);

-- ────────────────────────────── RLS ──────────────────────────────
-- A user may read a room, its people and its messages only while they hold
-- a participant row there that has not been removed. There are no insert,
-- update or delete policies for anon or authenticated: all writes go
-- through the service-role key in API routes (spec §5, §12).

alter table public.rooms        enable row level security;
alter table public.participants enable row level security;
alter table public.messages     enable row level security;
alter table public.reports      enable row level security;

create or replace function public.is_member_of(room uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.participants p
    where p.room_id = room
      and p.user_id = auth.uid()
      and p.removed = false
  );
$$;

create policy rooms_select_members on public.rooms
  for select to authenticated
  using (public.is_member_of(id));

create policy participants_select_members on public.participants
  for select to authenticated
  using (public.is_member_of(room_id));

create policy messages_select_members on public.messages
  for select to authenticated
  using (public.is_member_of(room_id));

-- Reports are moderation data: nobody reads them through the API.
