# Parcel — Architecture

Verified against Devvit `0.13.6` (July 2026). Devvit Web app: a static client served
inside a Reddit interactive post, plus a Node server (Hono) reachable at `/api/*`, with
Redis, the Reddit API, the scheduler, and push notifications provided by the platform.

## Layout

```
src/
  shared/    Pure, platform-free domain logic. Imported by both sides. Fully unit-tested.
    types.ts       Domain + API contract types
    catalog.ts     Boxes, wraps, ribbons, trinkets, materials, reactions (single source of truth)
    rotation.ts    Deterministic daily material rotation (seeded from the date, never from state)
    doodle.ts      32×32 indexed-palette doodle codec (RLE), size-bounded
    filter.ts      Note safety filter: URLs, emails, phones, profanity, length
    rng.ts         mulberry32 + string hashing
  server/    Hono app. Thin routes; logic lives in core/.
    index.ts       Server bootstrap
    routes/        api.ts (player), menu.ts (mods), scheduler.ts, triggers.ts
    core/          state, gifts, matching, streaks, wall, notify, seeds, keys
  client/
    splash.*       Inline entrypoint: the in-feed doormat teaser. No framework, instant.
    game.html      Expanded entrypoint: the full game (React 19)
    main.tsx, app/ App shell, screens, components, hooks
    app/phaser/    GatherScene (Phaser 4, lazy-loaded chunk)
```

Client → server is plain `fetch('/api/…')` with JSON. All request/response shapes are
typed in `shared/types.ts`; neither side hand-rolls a contract.

## Entrypoints

| Entry | Mode | Purpose |
| --- | --- | --- |
| `splash.html` | inline (in feed) | Doormat teaser: wrapped gift, one line, one button. Tap → `requestExpandedMode(e, 'game')`. |
| `game.html` | expanded | The full experience. Phaser loads lazily only when Gather starts. |

`postData` on each post carries `{ kind: 'hub' | 'daily', day, materials }` so the
splash can render date flavor with zero server round-trips.

## Redis schema

All keys namespaced by design; Devvit Redis is per-installation. No list commands exist
on Devvit Redis — queues are sorted sets scored by enqueue time.

| Key | Type | Holds |
| --- | --- | --- |
| `user:{userId}` | hash | username, streaks, counts, strikes, notification choice, pen-pal badge, visit/reaction markers |
| `gift:{giftId}` | hash | sender identity, box/wrap/ribbon, gathered-material seal, trinket, doodle, note, day, status, wall consent, reply routing |
| `queue:global` | zset | giftIds awaiting delivery, score = enqueue ms |
| `queue:direct:{userId}` | zset | pen-pal gifts addressed to a specific user (drained before global) |
| `doormat:{userId}` | hash | giftId, date, opened — today's incoming parcel |
| `recent:{userId}` | hash | senderId → lastDeliveredDate (repeat-pair guard, 7 days) |
| `reaction:{giftId}` | hash | emoji, note, reactorName, timestamp, public-share state, mirrored comment ID |
| `outbox:{userId}` | zset | giftIds this user sent (mailbox / "My parcels") |
| `inbox:{userId}` | zset | giftIds delivered to this user |
| `shelf:{userId}` | zset | trinketIds collected |
| `gather:{userId}:{date}` | hash | verified material counts, score, and visible trinket reward |
| `sends:{userId}:{date}` | string | atomic per-day send counter |
| `deliveries:{userId}:{date}` | string | per-day delivery counter |
| `wall` | zset | wall entries as small JSON members, score = ms; capped to 200 via `zRemRangeByRank` |
| `po:stock` | zset | Post Office seed giftIds |
| `stats:global` | hash | counters (sent, opened, reported) |
| `reports` | zset | report log entries (JSON), for mod review |
| `config` | hash | dailyPosts on/off, hubPostId, day counter |

Doodles are RLE-encoded indexed pixels (32×32, 8 colors + blank); worst case ~2 KB,
typical < 400 B — comfortably inside Redis hash-field limits.

## Delivery & matching

Delivery is **lazy and on-demand** — no scheduler dependency:

1. `GET /api/state` finds no parcel assigned for today.
2. Drain `queue:direct:{userId}` first (pen-pal replies).
3. Else pop the oldest `queue:global` entry that is not self-sent, not from a sender
   seen in the last 7 days (`recent:{userId}`), and not from a shadow-throttled sender.
4. Else fall back to `po:stock` (Post Office seeds).
5. Else synthesize a Post Office template on the fly. **The doormat is never empty.**

First-time players get a Post Office gift immediately, and their first send triggers one
extra same-day delivery so the full loop is experienced in a single session.

Two flow-balance mechanisms keep the queue healthy at both extremes (capped at two
deliveries per player per day, tracked in `deliveries:{userId}:{date}`):

- **Stale mail** (`core/stale.ts`): global-queue gifts older than 48 h are opened by
  the Post Office itself — labeled reaction, wall entry, push notification — so every
  sender's loop closes even when no doormat claimed their gift. Runs in bulk from the
  daily job and as a one-item trickle on `/state` calls. Pen-pal queues are exempt.
- **Surplus draining**: when the global queue is deeper than a threshold, players who
  finished today's loop (opened + reacted + sent) get a second parcel on their next
  visit.

## Daily cycle

- Material rotation is computed as `rotationFor(dateKey)` — a pure function seeded by
  the date. If every scheduled job on the platform failed, the game would not notice.
- A cron task (`daily`, midnight UTC) publishes the "Parcel Post — Day N" community post
  (if enabled), tops up Post Office stock, and trims the wall.

## Server surface

Player (`/api`): state/open/react/gather/send/report, wall share/remove/report, shelf,
notification opt-in/out, and self-service data deletion. Public sharing is deliberately
separate from reacting. Every handler revalidates input server-side (filter, catalog
ids, gathered seals, doodle size, daily caps) — the client is untrusted.

Internal: `POST /internal/menu/post-create`, `POST /internal/menu/restock`,
`POST /internal/menu/toggle-daily`, `POST /internal/menu/street-report`,
`POST /internal/scheduler/daily`,
`POST /internal/triggers/on-app-install` (creates the hub post, seeds the Post Office),
plus comment/post deletion triggers that remove public mirrors and stale post references.

## Notifications

Opt-in only, prompted once after the first send. On reaction receipt the server calls
`notifications.enqueue` with a deep link to the hub post. All calls are best-effort
behind try/catch: if the platform declines, the in-app mailbox is the source of truth.

## Build & quality gates

Vite 8 + `@devvit/start/vite` builds both bundles (client → `dist/client`, server →
`dist/server/index.cjs`). `npm run check` = type-check (project references) + ESLint +
Vitest + build; CI runs the same on Node 22. Phaser ships in its own lazy chunk so the
doormat and unwrap stay instant.
