# Changelog

## 0.2.0 — 2026-07-03

Network-dynamics and polish pass after the deep design review.

- **Post Office opens stale mail**: global-queue gifts older than 48 h get a warm,
  clearly-labeled Post Office reaction (+ wall entry + push), guaranteeing every
  sender's loop closes even with few players. Bulk sweep in the daily job, one-item
  trickle on state calls.
- **Surplus draining**: when the queue runs deep, players who finished today's loop
  receive a second parcel (hard cap: two deliveries/day).
- **Per-street day numbers**: "Day 1" is now the install day of the subreddit, not the
  global hackathon epoch (self-healing if the install trigger missed).
- **New-account gate**: accounts younger than 24 h send classic parcels only — no
  doodles or notes (fails open on API errors; account age cached per user).
- **Gather minigame juice**: synthesized SFX (combo-pitched catch pops, trinket chime,
  gust whoosh, finish notes — WebAudio, zero assets), parallax clouds and hills, wind
  gusts that push fallers mid-air, and a mute toggle.
- Hub post now auto-comments a how-to-play guide (distinguished/pinned when the app
  account has mod rights).
- The Post Office renders correctly everywhere (no more "u/the Post Office"), and the
  sent banner says when doormats refill (midnight UTC).

## 0.1.0 — 2026-07-03

Day-1 build: the complete core loop, end to end.

- Open → react → gather → craft → send, with instant reaction delivery and a
  first-session bonus parcel so the whole loop is experienced in one sitting
- In-feed splash (inline entrypoint) + full React app (expanded entrypoint)
- Phaser 4 gather minigame in a lazy-loaded chunk: sway physics, combos, trinket drops,
  procedural textures
- Redis data model: users, gifts, doormats, queues (global / pen-pal / Post Office),
  wall, shelf, outbox, reports
- Lazy on-demand matching with repeat-pair and self-delivery guards; Post Office
  fallback guarantees a parcel on every doormat
- Streaks with cosmetic tier unlocks (3/7/14/30 days); trinket shelf; pen-pal chains
  with badge
- Gratitude Wall (capped, reportable, consent-gated)
- Note safety filter (links, contact info, profanity + leetspeak) on client and server
- Report flow: quarantine, strikes, shadow-throttle, instant replacement delivery
- Opt-in push notifications on reactions
- Daily scheduler: community post, Post Office restock, wall trim
- Mod menu: create post, restock Post Office, toggle daily posts
- 39 unit tests over the shared domain; CI with type-check, lint, tests, build
