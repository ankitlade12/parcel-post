# 🎁 Parcel

**A daily gift exchange between strangers, played inside a Reddit post.**

Craft a small gift — wrap it, doodle on it, tuck in a trinket, write a note. Send it into
the void. Tomorrow, a stranger opens it somewhere on Reddit… and whatever a stranger made
lands on *your* doormat.

Parcel is a spiritual successor to [Redditgifts](https://en.wikipedia.org/wiki/Redditgifts) —
the gift exchange Reddit ran for twelve years and sunset in 2021 — reborn as a tiny daily
ritual, built on **Devvit Web** with **React**, **Phaser 4**, and **Redis**.

> Built for Reddit's [Games with a Hook](https://redditgameswithahook.devpost.com) hackathon
> (June 17 – July 15, 2026).

---

## How to play

You need zero instructions — that's the point — but here's the loop:

1. **Open** 📬 — a wrapped parcel sits on your doormat. Tap it: the bow pulls, the ribbons
   slide, the lid pops, confetti. Someone made this for you on purpose.
2. **React** 💛 — pick one of five reactions, optionally write a thank-you note. The sender
   sees it (and can get a push notification the moment it happens).
3. **Gather** 🧺 — a fast 24-second minigame in the meadow. Today's four materials drift
   down; chain five catches for a Postal Sweep that bends nearby finds into your basket.
   Somewhere in there, a golden trinket falls. Catch it and it is yours—always. Skippable
   after your first run, but skipping never finds trinkets.
4. **Craft** 🎨 — turn one gathered material into the parcel's handmade postage seal,
   then choose a box, paper, ribbon, trinket, 32×32 doodle, and short note. Pre-assembled
   so even the laziest visitor can hit Send in one tap.
5. **Send** 🌙 — your parcel flies into the night sky and joins the queue. It lands on a
   random stranger's doormat.

**The hook is bidirectional:** you come back tomorrow to open a new parcel *and* to see how
yours landed. Streaks unlock rarer wrapping (cosmetic only, forever). Reply to a gift you
loved and you've started a pen-pal chain.

Nobody's doormat is ever empty: on cold days **the Post Office** — a stock of hand-packed
starter gifts — fills in for the strangers.

## Screenshots

| The doormat, in your feed | Shake it — then unwrap |
| :---: | :---: |
| ![The in-feed splash: a wrapped parcel on a doormat at dusk](docs/screenshots/splash.png) | ![A wrapped parcel with stamp and postmark waiting to be opened](docs/screenshots/unwrap.png) |

| **The reveal** | **The meadow (Phaser)** |
| :---: | :---: |
| ![An opened box with tissue paper, a pixel doodle, and a taped note](docs/screenshots/reveal.png) | ![The gather minigame: materials drifting down a green meadow](docs/screenshots/gather.png) |

| **The craft table** | **The Gratitude Wall** |
| :---: | :---: |
| ![Choosing wrap, ribbon, doodle and note for a parcel](docs/screenshots/craft.png) | ![A public feed of opened gifts, doodles and thank-you notes](docs/screenshots/wall.png) |

## The loop

```mermaid
flowchart LR
    A[📬 Open<br/>today's parcel] --> B[💛 React<br/>thanks + note]
    B --> C[🧺 Gather<br/>Phaser minigame]
    C --> D[🎨 Craft<br/>wrap · doodle · note]
    D --> E[🌙 Send<br/>into the void]
    E -.->|lands on a stranger's doormat| A
    E -.->|their reaction, your mailbox 🔔| A
```

## Features

| | |
| --- | --- |
| **Daily rotation** | Four of ~20 materials rotate each UTC day, derived purely from the date — every gift is stamped as a little time capsule ("crafted on a 🌲🍯 kind of day"). |
| **Trinkets** | 15 collectibles in 3 rarities, found only by playing. Received trinkets live on your shelf. |
| **Streaks** | 3 / 7 / 14 / 30-day sending streaks unlock cosmetic wrap tiers. No purchases, no pay-to-win. |
| **Pen pals** | "Send one back" turns an exchange into a chain; 3+ deep earns the pen-pal badge for both. |
| **Gratitude Wall** | A public feed of opened gifts — doodles, reactions, thank-you snippets. Reactions stay private by default; the receiver publishes separately and either participant can remove the share. Every entry is reportable. |
| **Push notifications** | Opt-in, one kind only: *"your parcel was opened — they loved it."* Deep-links back to the post. |
| **A queue that never lies** | If nobody claims your gift within 48 h, the Post Office opens it itself and leaves a labeled reaction — every sender's loop closes, no fake humans. When the queue runs deep, players who finished today's loop get a second parcel. |
| **The Street & Festival Days** | Every parcel anyone sends counts toward community milestones. Crossing one throws a Festival Day for the whole subreddit: golden trinkets, gold confetti, a meadow dressed in gold. Wall shares also land as warm comments on the game post, so the thread itself is alive. |
| **Safety by design** | Notes pass a link/contact/profanity filter on both client and server; every parcel has one-tap report; two strikes shadow-route a sender's gifts to review; the doodle canvas is deliberately tiny and fixed-palette. |
| **Privacy controls** | Players can remove their Wall shares or delete all Parcel data; authored notes/doodles and public mirrors are scrubbed, queued gifts withdrawn, and identity removed from history. |

## Development

**Prereqs:** Node ≥ 22.2, a Reddit account connected at
[developers.reddit.com](https://developers.reddit.com), and a test subreddit you moderate.

```bash
npm install
npm run login      # authenticate the Devvit CLI
npm run dev        # devvit playtest — live-reloads into your test subreddit
```

Quality gates (CI runs the same):

```bash
npm run check      # type-check + lint + unit tests + build
```

Deploy:

```bash
npm run deploy     # runs check, then devvit upload
```

On install to a subreddit, the app posts the pinned hub post and stocks the Post Office
automatically. Moderators get three menu actions: **create game post**, **restock Post
Office**, and **toggle daily posts** (a scheduler publishes one "Parcel Post — Day N"
community post per day, midnight UTC).

## Architecture

```
src/
  shared/   Pure domain logic, imported by both sides — catalog, daily rotation,
            doodle codec (RLE, 32×32×8 colors), note filter, streak math. Unit-tested.
  server/   Hono app on Devvit's Node runtime. Redis for all state, lazy on-demand
            gift matching (pen-pal queue → global queue → Post Office → synthesized),
            scheduler for daily posts, push notifications on reactions.
  client/   Two entrypoints: an instant, framework-free splash (the doormat in the
            feed) and the full React 19 app. Phaser 4 ships as a lazy chunk that only
            loads when the minigame starts. All art is CSS/SVG/procedural — no assets.
```

Deep dives: [docs/design.md](docs/design.md) · [docs/architecture.md](docs/architecture.md) ·
[docs/hackathon.md](docs/hackathon.md)

## Project status

Submission build: the full loop works end to end — open → react → gather → craft → send
→ deliver — plus consented Wall sharing, removal/reporting, privacy deletion, shelf,
streaks, pen-pal replies, seeding, daily posts, and notifications. The quality gate runs
62 automated tests plus type-check, lint, and production build. The remaining work is
operational: public demo playtest and the under-one-minute video. Submission checklist
lives in [docs/hackathon.md](docs/hackathon.md).

## License

[MIT](LICENSE) © 2026 Ankit Lade
