-- What kinds of film people actually try to share.
--
-- The probe already works out why a file cannot be played: wrong
-- container, wrong video codec, wrong audio codec, or nothing wrong at
-- all. Recording that answer turns the question "is browser-side
-- repackaging enough, or do we need a conversion server?" from an
-- argument into a count.
--
-- What is deliberately NOT here: the file name, its path, anything
-- from inside it, and any link to the room or the person. A row says
-- "someone, somewhere, tried an MKV holding H.264 and AAC" and nothing
-- more. The file itself never leaves the host's laptop and neither
-- does anything that could identify it.

create table public.file_probes (
  id            uuid primary key default gen_random_uuid(),
  -- "mp4", "matroska", "avi", "ogg", "unknown".
  container     text not null,
  -- "ok", "container", "video-codec", "audio-codec", "unreadable".
  verdict       text not null
                  check (verdict in ('ok', 'container', 'video-codec',
                                     'audio-codec', 'unreadable')),
  video_codec   text,
  audio_codec   text,
  -- True when only the wrapper was wrong: the Phase 1 case.
  repackageable boolean not null default false,
  -- Rounded hard, to the nearest 500 MB. Enough to answer "how long
  -- would uploading these take?", far too coarse to identify a file.
  size_bucket_mb integer,
  created_at    timestamptz not null default now()
);

create index file_probes_verdict_idx on public.file_probes (verdict, created_at);

alter table public.file_probes enable row level security;

-- No policy at all: this is write-only through the service role, like
-- the reports table. Nobody reads it through the API, and the
-- anonymous users the app signs in can neither read nor write it.

-- ─────────────────────────── the answer ──────────────────────────
-- The whole point of the table, as one query. Run it in the SQL
-- editor once there is a week of data.

create or replace view public.file_probe_summary as
  select
    verdict,
    repackageable,
    video_codec,
    audio_codec,
    count(*)                                              as files,
    round(100.0 * count(*) / sum(count(*)) over (), 1)    as percent
  from public.file_probes
  group by verdict, repackageable, video_codec, audio_codec
  order by files desc;

-- Views do not inherit the table's row level security, and this one
-- summarises a table nobody may read, so it is kept to the service
-- role as well.
revoke all on public.file_probe_summary from anon, authenticated;
