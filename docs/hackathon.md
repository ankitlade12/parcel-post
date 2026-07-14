# Hackathon Submission Guide — Reddit's Games with a Hook

Source of truth: the [official rules](https://redditgameswithahook.devpost.com/rules),
re-verified July 3, 2026. Two facts in the original plan were wrong and are corrected
here — flagged with ⚠️.

## Hard facts

- **Deadline: July 15, 2026 @ 6:00 pm PDT** ⚠️ (the plan said 9:00 pm Pacific — it is
  three hours earlier; treat 12:00 pm PDT as the personal cutoff).
- **Demo video: under 1 minute.** ⚠️ (the plan said 3 minutes). "Judges are not required
  to watch beyond one minute." YouTube, Vimeo, Facebook Video, or Youku are all allowed —
  YouTube unlisted remains the safe choice. Must show the real app functioning on Devvit.
- Prize pool $40,000: Best App with a Hook $15k · Phaser $5k · Retention $3k ·
  User Contributions $3k · 10× honorable mentions $1k · helper/feedback awards.
- Judging Stage 1 is pass/fail (fits theme, uses Devvit Web + interactive posts).
  Stage 2 is **five equally weighted criteria**: Delightful UX, Polish, Reddit-y, Hook,
  and (for the Phaser category) Phaser Innovation.
- Judges evaluate **community play on the demo post** — a live subreddit with real
  opened gifts beats features. Player recruitment in the final 48 h is a deliverable.
- Explicitly discouraged: literal "fishing/hook" games, space shooters, trivia, clones,
  lazy AI-generated content. Parcel's lane (a generosity economy) is clear of all of it.

## Submission package checklist

- [x] App listing link — `developers.reddit.com/apps/parcel-post` (uploaded July 3, live on the account)
- [ ] Demo links — public subreddit (**r/PlayParcel — create at reddit.com/subreddits/create, then install the app there**) and the pinned hub post
- [x] Devpost text description — final draft ready to paste in [submission.md](submission.md)
- [ ] Demo video — **< 1 min**, YouTube; shot list + narration in [submission.md](submission.md)
- [ ] `README.md` screenshots — recapture Gather and Craft from v0.6 so Postal Sweep
  and the gathered-material postage seal are visible (the current real shots predate them)
- [ ] Everything shown in the video works in the live post (verify on r/PlayParcel, logged out, desktop + phone)
- [ ] Optional: developer feedback survey — 5 concrete entries already logged in [feedback-notes.md](feedback-notes.md)
- [ ] Optional: be visibly helpful in the Devvit Discord (Helper Award is nominated, not self-submitted)

Dev-side status: playtest live on r/parcel_post_dev2 · 62 automated tests incl. a
multi-user multi-day E2E suite · CI green.

## Video script (48 seconds)

1. `0:00–0:15` — cold open: a real unwrap, no narration for the first beats, then
   "A stranger made this for you."
2. `0:15–0:35` — the loop at speed: react → gather (Phaser juice) → craft → send.
3. `0:35–0:48` — the pitch: "Redditgifts ran for 12 years. Parcel is its daily
   reincarnation — you come back for what's on your doormat, and for how yours landed."
   End card: r/PlayParcel.

## Devpost description — must name, in one paragraph each

1. The **Redditgifts lineage** (judges are Reddit employees; this is their history).
2. The **retention mechanics, as a named list**: bidirectional anticipation, daily
   material rotation, sending streaks, pen-pal chains, opt-in push notifications,
   first-session double delivery.
3. **Phaser**: the Gather minigame — procedural textures, physics-y drift, particles,
   combo system, in a lazy-loaded Phaser 4 scene.
4. **User contributions**: every payload is user-made (doodle, note, wrapping choices,
   and a gathered-material postage seal); the consented, removable Gratitude Wall is a
   UGC showcase.

## Calendar (July 3 → 15)

Precedent (Slack) owns July 11–13. Parcel gets: skeleton + loop now (done in this
repo), playtest ~July 6, seeds + Devpost draft July 7–8, polish July 13–14, video +
submission buffer July 14–15 morning. Full day-by-day in the
[original plan](plan-original.md) §6 — still valid apart from the two corrections above.

## Launch-day runbook

1. `npm run login` (Reddit account with developers.reddit.com access)
2. `npm run deploy` — type-check, lint, test, build, `devvit upload`
3. Create r/PlayParcel (public), install the app there; the install trigger posts the
   hub post and seeds the Post Office
4. Pin the hub post; add the pinned how-to-play comment (three sentences + wall link)
5. `npm run dev` against the subreddit for live iteration (`devvit playtest`)
6. Before submitting: open every link logged-out, on desktop and phone
