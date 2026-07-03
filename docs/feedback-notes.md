# Devvit feedback notes (for the developer survey)

Running log of real friction hit while building Parcel. Written for the Most Valuable
Feedback award: concrete, actionable, dated.

- **2026-07-03 · Redis has no list commands.** The docs' own examples lean on queues,
  but `lPush`/`rPop` don't exist on the Devvit Redis client — every queue becomes a
  sorted set scored by timestamp. Either add list commands or document the zset-as-queue
  pattern in the Redis page.
- **2026-07-03 · `developers.reddit.com` docs are hard to reach programmatically**
  (aggressive bot protection). The JSON schema at
  `developers.reddit.com/schema/config-file.v1.json` was the most reliable reference for
  `devvit.json` — link it prominently from the docs.
- **2026-07-03 · Notifications permission is undiscoverable.** `notifications.enqueue`
  ships in `@devvit/web/server`, but the config schema's `permissions` block has no
  `notifications` flag — it is unclear whether apps must be allowlisted. An error at
  build/upload time (or a schema key) would save a run-time surprise.

(add entries as they happen — survey is filled in on July 14)
