# Changelog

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
