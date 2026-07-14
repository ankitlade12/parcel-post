# Changelog

## 0.6.1 — 2026-07-14

Review-package fix — the product page now renders cleanly for logged-out judges.

- Replaced unsupported Mermaid source with a Reddit-safe architecture table
- Switched walkthrough media to verified public image URLs
- Made the source repository public for anonymous judge access
- Regenerated the lockfile with npm 10/Linux compatibility; GitHub CI is green

## 0.6.0 — 2026-07-14

Judging pass — Gather now changes the gift, public UGC is explicit and removable.

- **Gather → craft continuity**: a caught material becomes the parcel's visible
  handmade postage seal, rendered in craft, unwrap, Wall, and outbox views
- **Phaser upgrade**: 24-second first round, six procedural silhouettes, visible
  basket, countdown, Festival drop density, and five-catch spatial Postal Sweeps
- **Truthful trinkets**: catching gold always awards a server-selected collectible;
  discoveries enter the shelf immediately and no longer disappear when kept
- **Private by default**: reacting no longer publishes; Wall/thread sharing is a
  separate explicit action with clear username/content disclosure
- **UGC controls**: either participant can remove a share and its mirrored comment;
  every Wall entry is reportable and reports immediately hide/action the content
- **Privacy**: self-service data deletion scrubs authored notes/doodles, public
  mirrors, queued mail, identity, profile, shelf, and history
- **Reddit deletion sync**: deleting a shared comment or hub post now removes the
  corresponding public Wall data through Devvit deletion triggers
- **First-day clarity**: the craft table explains the 24-hour UGC gate before a new
  account spends time drawing; daily reset time renders in the player's timezone
- E2E suite expanded to 64 tests; type-check, lint, tests, and production build pass

## 0.5.0 — 2026-07-03

The payoff pass — the sender's half of the loop gets its moment.

- **Porch celebration**: when someone reacts to your parcel, the porch greets you with
  it ("u/bob opened your parcel — see how it landed"), counting any others waiting;
  viewing the shelf marks them seen. Post Office stale-mail openings count too.
- **Invite a friend**: native share sheet from the send-off screen (link to the post)
- **Mod street report**: one menu tap shows sent/opened counts, queue depth, Post
  Office stock, review queue, and wall size — health monitoring for judging week
- **Submission package**: prepared the Devpost narrative and a 48-second product demo
  sequence
- E2E suite extended to cover the payoff flow (59 tests)

## 0.4.0 — 2026-07-03

Realism pass — parcels behave like real mail, the street feels lived-in.

- **Shake the parcel**: press-and-hold before unwrapping — it visibly shakes, and if a
  trinket is inside you hear it rattle ("something rattles inside…"); release to unwrap
- **Postage details**: every doormat parcel wears a dashed stamp, a circular
  "PARCEL · DAY N" postmark, and a handwritten address tag; craft previews are
  addressed "for a stranger" / "for u/name"
- **Unwrap sound**: soft synthesized paper rustles through the bow → ribbon → lid
  sequence and a two-note chime under the confetti (no audio assets, quiet, lazy)
- **Paper grain**: subtle procedural noise texture over the whole app
- **Warm timestamps**: gifts are "postmarked yesterday" not dated ISO strings; wall
  entries say how long ago they happened
- **While you were away**: returning after 8+ hours greets you with how many parcels
  crossed the street since your last visit

## 0.3.1 — 2026-07-03

Rubric-audit pass against the organizers' "what we're NOT looking for" guidance.

- **Achievement flair**: streak-tier unlocks and the pen-pal badge now become
  subreddit user flair ("🔥 Gilded set · 💌 Pen Pal") — progression visible in every
  comment thread, using the one listed subreddit feature (flair) Parcel hadn't touched
- **De-slop pass**: removed decorative emoji from action buttons and hints (kept only
  content-bearing ones — reactions, trinkets, materials, celebration banners)

## 0.3.0 — 2026-07-03

Community pass — collective mechanics aimed at the rubric's "collective joy".

- **The Street**: subreddit-wide parcel counter with shared milestones
  (25 / 75 / 150 / 300 / 500 / 1000+), progress strip on the porch and wall
- **Festival Days**: crossing a milestone schedules a festival for everyone tomorrow —
  +30% trinket odds in the meadow, gold confetti on unwraps, celebratory banners
- **Gratitude comments**: wall shares also post a warm comment on the hub post
  (consent-gated, best-effort), so the demo post reads as a living thread
- **Meadow weather**: the Phaser scene is tinted by the day's materials with drifting
  ambient motes; all-gold on festivals
- First live deploy: uploaded as `parcel-post`, playtesting on r/parcel_post_dev2;
  install trigger hardened after a real transient failure (see 0.2.x fix)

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
