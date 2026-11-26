# Supabase setup

The schema lives in `migrations/`, newest last. Nothing here needs the app
running.

## Applying the migrations

With the Supabase CLI against a project you have linked:

```bash
supabase link --project-ref <ref>
supabase db push
```

Or paste each file into the SQL editor in order: `0001_init.sql`, then
`0002_lifecycle.sql`.

## Before 0002 will run

`0002_lifecycle.sql` schedules the five-minute cleanup with `pg_cron`.
Enable the extension first under **Database → Extensions → pg_cron**, or
the `create extension` line fails.

## What the schema guarantees

- **RLS is on for all four tables**, and there are no insert, update or
  delete policies for `anon` or `authenticated`. The browser can read a
  room, its people and its messages only while it holds a participant row
  there that has not been removed. Every write goes through an API route
  with the service-role key.
- **Room codes** are unique among rooms that have not ended, and
  `generate_room_code()` will not hand back a code from a room that ended
  less than 24 hours ago.
- **Display names** are unique per room, case-insensitively, among people
  who have not been removed.
- **Ending a room** deletes its chat. Rooms and people are deleted 7 days
  after ending; reports after 90 days.

## The one thing Postgres cannot do

`sweep_rooms()` ends timed-out rooms in the database, but it cannot call
LiveKit's `deleteRoom`. That belongs to a Supabase Edge Function on the
same schedule (build-order step 11). Until it exists, rooms that time out
are closed in the database while their LiveKit room lingers until the SFU
reaps it.
