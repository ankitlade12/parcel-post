# Parcel — Game Design

> A daily gift economy between strangers. You craft a small gift, send it into the void,
> and open whatever a stranger sent you.

This is the working design spec. It refines [the original master plan](plan-original.md)
with corrections from the official hackathon rules and capabilities verified against
Devvit `0.13.6` on July 3, 2026. Deviations from the original plan are marked **[revised]**.

## The loop

One player, one day:

1. **OPEN** — a wrapped parcel waits on your doormat. Unwrap it: ribbon pull, paper tear,
   confetti. See what a stranger made for you.
2. **REACT** — pick one of five warm reactions, optionally write a thank-you note.
   The sender gets it.
3. **GATHER** — a 24-second Phaser minigame. Today's materials drift down the screen;
   catch them, chaining five for a spatial Postal Sweep. Rarely, a trinket falls; a
   visible catch always earns it. Skippable after your first completed run
   (skipping yields base materials, no trinket).
4. **CRAFT** — turn a gathered material into the parcel's visible postage seal, then
   assemble the box, wrapping, ribbon, optional trinket, doodle, and note.
5. **SEND** — the parcel flies into the night sky and joins the global queue. It lands
   on a stranger's doormat.

The hook is bidirectional anticipation: you come back tomorrow **to open a new parcel**
and **to see how yours landed**.

## What changed from the original plan, and why

The user asked: *does the idea need improvement?* Verdict: the concept is strong and the
lane (a generosity economy) is genuinely empty in the Devvit catalog. Five things needed
fixing, all in the plan's mechanics or assumptions rather than the concept:

1. **[revised] Judges must see the whole loop in one session.** In the original design,
   the payoff for sending (a stranger's reaction) arrives "tomorrow" — invisible during a
   3-minute judging session. Fixes:
   - **Reactions deliver instantly**, not on the daily cycle. Only *new parcels* are daily.
     Your "My parcels" mailbox and the Gratitude Wall update live.
   - **First-session double delivery**: right after a first-time player sends their first
     gift, a second parcel arrives ("word travels fast on this street"). A judge
     experiences open → react → craft → send → *open again* in one sitting, and the
     closing line still promises tomorrow's parcel.
2. **[new] Push notifications.** Devvit shipped an opt-in push notifications API
   (`notifications.enqueue`) that the original plan didn't know about. "🎁 Your parcel
   was opened — u/someone loved it" deep-linking back to the post is the strongest
   retention mechanic available on the platform, and using a brand-new API is itself a
   judging story. Opt-in is prompted at the moment of maximum investment: right after
   your first send. Best-effort: if the API is unavailable, the in-app mailbox still
   delivers reactions.
3. **[revised] Demo video is under 1 minute, not 3.** Official rules: "should be less
   than one (1) minute. Judges are not required to watch beyond one minute." See
   [hackathon.md](hackathon.md) for the corrected script and deadline (July 15, 6:00 pm
   PDT — also earlier than the plan assumed).
4. **[revised] The queue is a sorted set.** Devvit Redis exposes no list commands.
   All queue semantics use `zAdd`/`zRange` with enqueue-time scores.
5. **[new] Daily community posts.** A scheduler job publishes one "Parcel Post — Day N"
   post per day (mod-toggleable). Judges evaluate *community play on the demo subreddit*;
   a feed that fills itself daily reads as a living community, and every daily post is
   another entry point into the game.

Smaller refinements: the sender's username is revealed only *after* opening (gift tag
moment — mystery first, accountability after); every gift is date-stamped with the day's
materials ("crafted from Thursday's pinecones"), making each one a small time capsule.

Second-pass fixes (July 3, after a network-dynamics review):

6. **The Post Office opens stale mail.** At small scale a sent gift can wait days for
   a doormat, silently breaking the sender's half of the loop. Any global-queue gift
   older than 48 h is opened *by the Post Office itself* — a warm, clearly-labeled
   reaction ("the night shift admired this one over cocoa"), wall entry, and push
   notification. Every sender is guaranteed a reaction; no fake humans, ever.
7. **Surplus draining.** Players receive 1/day but may send 3/day, so a healthy game
   grows its queue without bound. When the queue runs deep, players who finished
   today's loop (opened, reacted, sent) receive a second parcel — capped at two
   deliveries a day so scarcity still means something.
8. **Day numbers are per-street.** "Day 1" is the day Parcel arrived on the subreddit
   (install), not a global epoch — a new community shouldn't wake up on "Day 17".
9. **New accounts send classic parcels.** Accounts younger than 24 h can't attach
   doodles or notes (wrapping choices only) — the cheapest strong lever against
   throwaway-account abuse, per the original plan's anti-abuse section.

Third pass (July 3, aimed squarely at the judging rubric's community emphasis —
"inspires collective joy", judged on community play):

10. **The Street** — a subreddit-wide progression. Every parcel anyone sends counts
    toward shared milestones (25, 75, 150, 300, 500, 1000…). A progress strip on the
    porch and the wall makes the whole community feel like it's going somewhere
    together.
11. **Festival Days** — crossing a milestone throws a festival for everyone tomorrow:
    golden trinkets fall much more easily in the meadow, unwraps burst gold confetti,
    banners celebrate street-wide. Individual streaks pull *you* back; festivals pull
    the *street* back on the same day — synchronized returns are community play.
12. **Gratitude comments** — sharing an open to the wall also posts a warm comment on
    the hub post ("🎁 u/x opened a parcel from u/y: ❤️ *Loved it* — 'it made my
    Tuesday'"). The demo post judges open reads as a living thread, in Reddit's own
    medium. Consent-gated by the same wall opt-ins; best-effort.
13. **Meadow weather** — the Phaser scene wears the day's materials: sky wash and
    ambient motes tinted by the rotation (a lavender day *looks* different from a
    pinecone day), all-gold on festivals. The minigame itself becomes part of the
    daily time capsule — the Phaser Innovation story in one sentence.

## Systems

- **Materials** — 4 of ~20 rotate daily, derived *deterministically from the date*
  (never dependent on the scheduler firing). They flavor the day's special wrap and the
  minigame's falling objects.
- **Trinkets** — ~15 collectibles in three rarities, found only by playing the minigame.
  Attach one to a gift, or keep it on your shelf. Received trinkets go to your shelf too.
- **Streaks** — consecutive sending days unlock cosmetic wrap/ribbon tiers at 3, 7, 14,
  and 30 days. Cosmetic only, never pay-to-win, no purchases anywhere.
- **Pen pals** — after opening, "send one back" routes your next gift to that person
  instead of the queue, once per exchange. Chains of 3+ earn a pen-pal badge.
- **Gratitude Wall** — a public feed of opened gifts: doodle, wrapping, reaction, and
  note snippet. Reactions stay private by default. Publishing is a separate explicit
  action; either participant can remove it and every other viewer can report it.
- **Post Office** — a seeded pool of handcrafted starter gifts. The doormat is **never**
  empty: first-timers and dry-queue days draw from the Post Office.

## Self-explanatory design

The judge plays with zero instructions:

- **First 15 seconds** — the in-feed post *is* a doormat with a gently bouncing wrapped
  gift and one line: "A stranger sent you this. Open it." One tap unwraps. Reward before
  any ask.
- **First 3 minutes** — after the reveal: "Someone made that for you. Make one back?"
  Every screen has exactly one primary action. The minigame teaches with a single
  overlaid line. Craft starts pre-assembled so one tap can reach Send.
- **The hook, stated in-game** at peak warmth: "It will land on a stranger's doormat.
  Come back tomorrow — there'll be a new parcel waiting for you."

## Anti-abuse (designed in, not bolted on)

- Notes pass a filter before send: URLs, emails, phone numbers, and profanity are
  blocked client-side and re-checked server-side.
- Every received gift has one-tap **Report**: the gift is quarantined, the reporter
  immediately receives a replacement, the sender takes a strike. Two strikes silently
  route all their future gifts to review instead of delivery.
- The doodle canvas is 32×32 with a fixed 8-color palette — expressive, but obscene
  content is low-reward and easy to spot on the wall.
- Per-day send cap (3) keeps the queue clean.

## Art direction

Warm, cozy, handmade: cream paper backgrounds with subtle grain, kraft browns, dusty
rose, sage, and a deep night navy for the send scene. Serif display type, rounded UI
elements, slightly imperfect rotations on cards. No neon, no arcade. Honors
`prefers-reduced-motion`.

## Out of scope (v1)

Payments, trading, synchronous multiplayer, audio beyond light SFX, custom avatars.
