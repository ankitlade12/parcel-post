# Parcel — A Daily Gift Exchange on Reddit

[![Node.js 22+](https://img.shields.io/badge/Node.js-22+-339933.svg?logo=node.js&logoColor=white)](https://nodejs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-strict-3178C6.svg?logo=typescript&logoColor=white)](https://www.typescriptlang.org/)
[![Devvit Web](https://img.shields.io/badge/Devvit-Web-FF4500.svg?logo=reddit&logoColor=white)](https://developers.reddit.com/)
[![Phaser 4](https://img.shields.io/badge/Phaser-4-8A2BE2.svg)](https://phaser.io/)
[![CI](https://github.com/ankitlade12/parcel-post/actions/workflows/ci.yml/badge.svg)](https://github.com/ankitlade12/parcel-post/actions/workflows/ci.yml)
[![Tests](https://img.shields.io/badge/tests-64%20passing-brightgreen.svg)](#reproducible-testing)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

> **Open one handmade surprise. Send one back. Parcel turns Reddit into a daily gift exchange between strangers.**

Parcel is a social game played entirely inside a Reddit post. Every day, a wrapped gift
waits on the player's doormat. They unwrap what another redditor made, send a private
reaction, gather materials in a fast Phaser meadow, and craft the next parcel for someone
else.

The return hook works in both directions: come back to see what arrived for you and how
your own parcel landed. Streaks, collectibles, pen-pal chains, community milestones,
Festival Days, daily posts, and opt-in notifications turn a small act of generosity into
an ongoing community ritual.

Parcel is inspired by the human connection of
[Redditgifts](https://en.wikipedia.org/wiki/Redditgifts), redesigned as a lightweight,
safe, daily experience for Reddit's Developer Platform.

## Quick Highlights

- **Complete Daily Loop** — open, react, gather, craft, send, deliver, and return for the response
- **Phaser-Powered Gather** — procedural materials, particles, wind, sound, a responsive basket, and five-catch Postal Sweeps
- **Gathered Gifts** — what a player catches becomes the handmade postage seal on the parcel another person receives
- **Bidirectional Anticipation** — every visit can reveal both a new gift and the reaction to one previously sent
- **Community Progression** — shared Street milestones trigger synchronized Festival Days for the whole subreddit
- **Reddit-Native UGC** — doodles, notes, reactions, wrapping choices, comments, and achievement flair
- **Truthful Social Design** — Post Office activity is labeled, visible catches are always awarded, and reactions remain private by default
- **Launch-Ready Safety** — filtering, consent, reporting, moderation routing, share removal, and self-service data deletion

## Live Surfaces

| Surface | URL | Purpose |
|---|---|---|
| **App listing** | [developers.reddit.com/apps/parcel-post](https://developers.reddit.com/apps/parcel-post) | Devvit application page |
| **Playtest community** | [r/parcel_post_dev2](https://www.reddit.com/r/parcel_post_dev2/) | Current installed test build |
| **Source** | [github.com/ankitlade12/parcel-post](https://github.com/ankitlade12/parcel-post) | Code, CI, tests, and documentation |

The playable experience lives in a Parcel custom post. Open a game post in the community
and choose **Launch App**.

## How to Play

1. **Open** 📬 — hold the parcel to shake it, then release to pull the bow, slide the ribbons, lift the lid, and reveal what a stranger made.
2. **React** 💛 — choose one of five reactions and optionally add a private thank-you note for the sender.
3. **Gather** 🧺 — play a 24-second Phaser round. Chain five catches to trigger a Postal Sweep; catch a visible golden trinket and it is yours.
4. **Craft** 🎨 — choose a box, paper, ribbon, gathered-material postage seal, trinket, 32×32 doodle, and short note.
5. **Send** 🌙 — place the parcel into the stranger queue or send it directly back as the next link in a pen-pal chain.

The first completed send unlocks a same-session bonus delivery so a new player sees the
product promise immediately. After that, the doormat refills on the daily cycle.

## Product Walkthrough

| In-feed doormat | Hold, shake, and unwrap |
|:---:|:---:|
| ![Parcel doormat in the Reddit feed](https://raw.githubusercontent.com/ankitlade12/parcel-post/main/docs/screenshots/splash.png) | ![Wrapped parcel ready to open](https://raw.githubusercontent.com/ankitlade12/parcel-post/main/docs/screenshots/unwrap.png) |

| The reveal | Phaser Gather + Postal Sweep |
|:---:|:---:|
| ![Opened gift with a doodle and note](https://raw.githubusercontent.com/ankitlade12/parcel-post/main/docs/screenshots/reveal.png) | ![Postal Sweep combo in the Phaser Gather meadow](https://raw.githubusercontent.com/ankitlade12/parcel-post/main/docs/screenshots/gather.png) |

| Craft table | Gratitude Wall |
|:---:|:---:|
| ![Parcel crafting controls](https://raw.githubusercontent.com/ankitlade12/parcel-post/main/docs/screenshots/craft.png) | ![Public Gratitude Wall](https://raw.githubusercontent.com/ankitlade12/parcel-post/main/docs/screenshots/wall.png) |

## Architecture Overview

| Stage | What happens |
|---|---|
| **Reddit feed** | A Devvit custom post presents the inline Parcel doormat. |
| **Play** | The expanded React app runs opening, reactions, crafting, the Shelf, and the Wall; Phaser is lazy-loaded for Gather. |
| **Validate** | A typed Hono API independently validates every action and contribution. |
| **Match** | Redis routes direct pen-pal mail first, then stranger mail, then clearly labeled Post Office gifts. |
| **Return** | Reddit comments, flair, daily posts, and opt-in notifications bring the result back into the community. |

**Product flow:** Open → React → Gather → Craft → Send → Deliver → Return for the reaction.

The client and server share one typed domain contract. The client predicts validation for
fast feedback, while the server independently validates every ID, note, doodle, gathered
material, daily limit, reply target, and trinket attachment.

### Tech Stack

| Layer | Technology | Purpose |
|---|---|---|
| **Reddit surface** | Devvit Web custom posts | Inline feed entry and expanded game experience |
| **Client** | React 19 + TypeScript | Navigation, unwrap, craft, Wall, Shelf, and state flows |
| **Game engine** | Phaser 4 | Procedural Gather scene, movement, particles, sound, and Postal Sweep |
| **Server** | Hono on Devvit | API routes, validation, matching, moderation, and progression |
| **Persistence** | Devvit Redis | Profiles, queues, parcels, reactions, collections, and community state |
| **Platform APIs** | Reddit API, Scheduler, Notifications | Posts, comments, flair, daily events, and reaction alerts |
| **Build** | Vite 8 | Separate client/server output and lazy Phaser chunk |
| **Quality** | Vitest, ESLint, TypeScript | Multi-user E2E coverage and production gates |

## Core Product Systems

### Daily Retention

- Four materials and a featured paper rotate deterministically each UTC day.
- Sending streaks unlock cosmetic tiers at 3, 7, 14, and 30 days.
- A reply routes directly to the previous sender; a three-gift chain earns the Pen Pal badge.
- Community milestones at 25, 75, 150, and higher totals schedule Festival Days.
- One optional notification tells a sender when their parcel receives a reaction.
- A scheduled community post creates a new feed entry every day when enabled by moderators.

### A Queue That Never Lies

Delivery priority is direct pen-pal mail, then the oldest eligible stranger parcel, then
the clearly identified Post Office. A player never receives their own gift, and recent
sender pairing is avoided for seven days.

If a stranger parcel waits unclaimed for 48 hours, the Post Office opens it with a
clearly labeled reaction. When the community queue grows, eligible players can receive a
second parcel, capped so the daily ritual remains meaningful.

### User Contributions

Every parcel can carry player-created wrapping choices, a gathered seal, a fixed-palette
doodle, a note, and a collectible trinket. Reactions remain private until the receiver
separately chooses to share an opening. A shared opening appears on the Gratitude Wall
and in the game-post discussion with clear attribution.

## Safety, Consent, and Privacy

- Free text is filtered client-side and server-side for links, contact information, length, and hostile language.
- Accounts under 24 hours old can send classic parcels but cannot attach free-text notes or doodles.
- Public sharing is a separate explicit action and requires consent selected by the original sender.
- Either participant can remove a Wall share and its mirrored comment; other viewers can report it.
- Reporting a received parcel immediately hides it, quarantines it, and delivers a replacement.
- Two sender strikes route future gifts to the moderator review queue without exposing the reporter.
- Players can delete their Parcel profile, history, shelf, authored content, public mirrors, and queued mail.
- Send and trinket limits are enforced atomically on the server.

## Quick Start

### Prerequisites

- Node.js 22.2 or newer
- npm
- A Reddit account connected at [developers.reddit.com](https://developers.reddit.com/)
- A test subreddit you moderate with fewer than 200 members

### Install and Verify

```bash
git clone https://github.com/ankitlade12/parcel-post.git
cd parcel-post
npm install
npm run check
```

### Start a Live Playtest

```bash
npm run login
npm run dev -- parcel_post_dev2 --show-timestamps
```

Playtest uploads a prerelease build, installs it in the selected test subreddit, and
streams server logs. Keep the process running while iterating and refresh Reddit after a
successful build.

On a fresh installation, Parcel creates a hub post and stocks the Post Office. Moderators
also receive four subreddit actions:

- **Parcel: create game post**
- **Parcel: restock Post Office**
- **Parcel: toggle daily posts**
- **Parcel: street report**

## Reproducible Testing

```bash
# TypeScript, ESLint, all tests, and the production build
npm run check

# Individual gates
npm run type-check
npm run lint
npm run test -- --run
npm run build
```

Current verified result:

```text
Test Files  7 passed (7)
Tests       64 passed (64)
Build       complete
```

Coverage includes daily rotation, doodle encoding, filtering, streaks, milestones,
multi-user delivery, direct replies, concurrency limits, UGC consent, Wall removal and
reporting, Reddit deletion events, stale mail, Festival Days, notifications, and privacy deletion.

## Deployment and Review

```bash
# Private/test release visible to the app owner
npm run deploy

# Submit an unlisted production release for Reddit review
npm run launch
```

`npm run deploy` runs every quality gate before `devvit upload`. `npm run launch` runs
the same gates before `devvit publish`, which creates a stable version and files an app
review request. Games intended for one dedicated community can remain unlisted after
approval.

No environment variables are required. Platform permissions, custom-post entrypoints,
moderator actions, the scheduler, and the install trigger are declared in
[`devvit.json`](devvit.json).

## Project Structure

```text
parcel-post/
├── src/
│   ├── client/
│   │   ├── splash.*             # Instant in-feed doormat
│   │   └── app/                 # React screens, components, SFX, and Phaser scene
│   ├── server/
│   │   ├── routes/              # Player API, moderator actions, scheduler, triggers
│   │   ├── core/                # Matching, gifts, users, wall, posts, notifications
│   │   └── testing/             # In-memory Devvit platform used by E2E tests
│   └── shared/                  # Domain types, catalog, rotation, filters, codecs
├── docs/
│   ├── architecture.md          # Redis schema, delivery, server surfaces
│   └── screenshots/             # Product walkthrough media
├── devvit.json                  # Devvit app definition
├── vite.config.ts               # Client/server build
└── package.json                 # Commands and dependency contract
```

For deeper implementation details, see [Architecture](docs/architecture.md) and the
[Changelog](CHANGELOG.md).

## License

[MIT](LICENSE) © 2026 Ankit Lade.

---

**Built for Reddit's [Games with a Hook](https://redditgameswithahook.devpost.com/) hackathon.**

*Something from a stranger is waiting on your doormat.*
