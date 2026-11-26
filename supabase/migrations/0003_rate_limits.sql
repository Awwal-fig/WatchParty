-- Rate limiting in Postgres — build spec §12.
--
-- One row per (subject, action, window). take_rate_limit() increments the
-- counter for the current window and reports whether the caller is still
-- under the limit. Windows are fixed, not sliding: good enough for the
-- limits here (5/hour, 20/minute, 4/second) and cheap to reason about.

create table public.rate_limits (
  subject      text        not null,
  action       text        not null,
  window_start timestamptz not null,
  count        integer     not null default 0,
  primary key (subject, action, window_start)
);

create index rate_limits_window_idx on public.rate_limits (window_start);

alter table public.rate_limits enable row level security;
-- No policies: only the service-role key touches this table.

create or replace function public.take_rate_limit(
  p_subject  text,
  p_action   text,
  p_limit    integer,
  p_window   interval
)
returns boolean
language plpgsql
volatile
security definer
set search_path = public
as $$
declare
  bucket  timestamptz;
  current integer;
begin
  -- Floor the clock to the start of this window.
  bucket := to_timestamp(
    floor(extract(epoch from now()) / extract(epoch from p_window))
    * extract(epoch from p_window)
  );

  insert into public.rate_limits (subject, action, window_start, count)
       values (p_subject, p_action, bucket, 1)
  on conflict (subject, action, window_start)
    do update set count = public.rate_limits.count + 1
    returning count into current;

  return current <= p_limit;
end;
$$;

-- Old windows are dead weight; drop them with the room sweep.
create or replace function public.sweep_rate_limits()
returns void
language sql
volatile
security definer
set search_path = public
as $$
  delete from public.rate_limits where window_start < now() - interval '2 hours';
$$;

select cron.schedule(
  'watchparty-sweep-rate-limits',
  '7 * * * *',
  $$select public.sweep_rate_limits()$$
);
