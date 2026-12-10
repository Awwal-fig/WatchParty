# WatchParty

Watch a movie with friends who aren't in the room.

One person plays a film from their own laptop; everyone else watches it
live, in sync, with chat and reactions over the top. The film is never
uploaded. It is played in a hidden `<video>`, captured frame by frame,
and published to the room over WebRTC — so it stays on the host's disk
and leaves only as a stream.

Up to ten people per room.

## What runs where

| | |
| --- | --- |
| App | Next.js 16 (App Router, Turbopack, PPR) |
| Styling | Tailwind CSS v4 |
| Realtime video | LiveKit |
| Database, auth | Supabase (Postgres with RLS, anonymous auth) |
| Hosting | Vercel |

## What your browser has to be able to do

This is the part that shapes everything else, so it is worth stating
plainly rather than discovering it halfway through an evening.

**Hosting needs `HTMLMediaElement.captureStream()`.** Chrome and Edge
have it, on a laptop and on Android. WebKit does not implement it at
all, which rules out Safari — and because every browser on iOS is
WebKit underneath, it rules out Chrome and Firefox on an iPhone or iPad
too. The app checks for the capability rather than sniffing the user
agent, and says so up front instead of failing silently.

**Watching works anywhere** that can play H.264 over WebRTC, which in
practice is everything.

**Films are checked before they are accepted.** A file's container and
codecs are read from its header, and the browser is asked what it can
actually decode rather than being assumed. Two common cases get a real
answer instead of a black screen:

- An MKV holding H.264 and AAC is repackaged to MP4 in the browser with
  ffmpeg compiled to WebAssembly. Nothing is re-encoded — the streams
  are copied into a new wrapper — so it takes seconds and loses no
  quality. The result is written to the origin's private filesystem,
  not held in memory, because a gigabyte-sized file kept on the heap is
  enough to take the tab down when encoding starts.
- AC3 and DTS audio cannot be decoded by any browser. The picture plays
  and nobody can hear anything, which is a confusing way to lose an
  evening, so the app says this before the film starts.

## Running it

Requires Node and pnpm, a Supabase project and a LiveKit project.

```bash
pnpm install
```

```bash
cp .env.example .env.local
```

Fill in `.env.local` — every value is blank in the example, and the
file is gitignored. The Supabase service-role key and the LiveKit
secret are server-only and must never be imported from client code.

Apply the migrations in `supabase/migrations/` in order, through the
Supabase SQL editor or the CLI.

```bash
pnpm dev
```

The `predev` and `prebuild` steps copy the ffmpeg core into
`public/ffmpeg/`, so the repackager is served from this origin and no
film-related code reaches a CDN.

## Checks

```bash
pnpm test
```

```bash
pnpm lint
```

## Layout

```
src/app/            routes and API handlers
src/components/     room, home and modal UI
src/lib/            LiveKit, Supabase, probing, conversion
supabase/           SQL migrations
tests/              unit tests
```
