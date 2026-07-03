# Contributing

Parcel is a hackathon entry with a real deadline (July 15, 2026, 6 pm PDT), so the bar
for changes is: does it make the first three minutes warmer, clearer, or more reliable?

## Setup

```bash
npm install
npm run login   # Devvit CLI auth
npm run dev     # playtest against your test subreddit
```

## Before you push

```bash
npm run check   # type-check + lint + tests + build — must be green
```

CI (GitHub Actions) runs the same four gates on every push and PR.

## Ground rules

- **Shared logic lives in `src/shared/`** and must stay platform-free (no Devvit, no DOM).
  If the server validates it, the client should predict it from the same function.
- **The server never trusts the client.** Any new endpoint revalidates ids against the
  catalog, re-runs the note filter, and clamps numbers.
- **No image assets.** Parcels, doodles, and minigame sprites are all data-driven
  (CSS patterns, canvas, generated textures). Keeps the bundle honest and the look coherent.
- **Every screen keeps exactly one primary action.** If a change adds a second
  equally-weighted button to a screen, redesign it.
- **Kindness is a feature.** Anything that lets strangers exchange free text goes through
  `checkNote` on both sides, and anything visible publicly must be reportable.

## Commit style

Plain, imperative subject lines (`feat: …`, `fix: …`, `docs: …`). Keep commits scoped to
one concern.
