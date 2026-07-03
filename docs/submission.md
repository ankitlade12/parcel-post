# Submission package — ready to paste

Final Devpost text and video shot list, written July 3 so July 14 is assembly, not
authoring. Fill the two `[LINK]` slots at submission time.

---

## Devpost description (paste as-is, then read once out loud)

**Parcel** is a daily gift exchange between strangers. You craft a small gift — pick a
box, wrapping paper, and ribbon, tuck in a trinket you found, draw a tiny doodle, write
a note — and send it into the void. It lands on a random redditor's doormat. Tomorrow,
whatever a stranger made lands on yours.

### The inspiration

Redditgifts ran for twelve years and was the largest gift exchange on earth before it
was sunset in 2021. People still miss it. Parcel is its tiny daily reincarnation,
rebuilt as a game that fits inside a post: anonymous until opened, handmade by
construction, and warm on purpose.

### The hook

The loop is **bidirectionally anticipated**: you come back to open the new parcel on
your doormat, *and* to see how yours landed — every reaction arrives with a celebration
on your porch, an entry on the public Gratitude Wall, and (opt-in) a push notification.
Daily material rotation makes every gift a time capsule ("crafted on a 🌲🍯 kind of
day"). Sending streaks unlock cosmetic wrap tiers that become your subreddit flair.
Reply to a gift you loved and you've started a pen-pal chain. And the whole subreddit
climbs shared milestones together — cross one, and tomorrow is a **Street Festival**
for everyone: golden trinkets, gold confetti, a meadow dressed in gold.

Nobody's doormat is ever empty, and no sender is ever ghosted: if a gift waits 48 hours
unclaimed, the Post Office opens it itself and leaves a clearly-labeled reaction. No
fake humans — just a game that never lets kindness land in silence.

### Retention mechanics (named, for the sub-challenge)

Two daily appointments (open + see how yours landed) · daily material rotation ·
sending streaks with cosmetic tiers · pen-pal chains · Street milestones and Festival
Days (synchronized community returns) · opt-in push notifications · scheduled daily
community posts · first-session double delivery so new players feel the full loop on
day one.

### User contributions (for the sub-challenge)

UGC isn't a feature of Parcel — it's the entire payload. Every gift is a player's
doodle (32×32, fixed palette), note, and wrapping choices. The Gratitude Wall is a
gallery of it; opened gifts echo into the post's comments as warm one-liners.

### Phaser (for the sub-challenge)

The Gather minigame is a Phaser 4 scene in a lazy-loaded chunk: procedurally generated
textures (zero image assets), hand-rolled sway physics, tap-to-catch with combo
chains, wind gusts that push fallers mid-air, synthesized SFX, and a meadow that wears
each day's materials — on lavender days the meadow is lavender. Even the minigame is
part of the daily time capsule.

### How we built it

Devvit Web (React 19 client, Hono server), Redis for all state, the scheduler for
daily posts, and the notifications API. Two honest hard problems: keeping the gift
queue truthful at both extremes (stale mail + surplus draining, both capped), and
compressing doodles into Redis-friendly strings (custom RLE codec, worst case 2 KB).
59 automated tests including a full end-to-end suite that simulates multiple players
across multiple days against an in-memory Devvit platform.

### Safety

Notes pass a link/contact/profanity filter on both client and server; every parcel has
one-tap report with instant replacement; two strikes shadow-route a sender's gifts to
review; brand-new accounts send classic parcels only for 24 hours.

**Play it:** [LINK — demo post in r/PlayParcel]
**App listing:** developers.reddit.com/apps/parcel-post

---

## Video — 48 seconds, shot list

Record on desktop web at 1080p, phone in hand for the last shot. No music until 0:15,
then something soft. Voice: yours, unscripted-sounding, warm.

| Time | Shot | Voice |
| --- | --- | --- |
| 0:00–0:08 | Cold open: the doormat post in-feed. Press and hold the parcel — it shakes, something rattles. Release. Full unwrap: bow, ribbons, lid, confetti. | (nothing — let the rattle and paper sounds carry it) |
| 0:08–0:15 | The reveal: doodle, note, trinket. Tap a reaction. | "A stranger made this. For me. That's the whole game." |
| 0:15–0:26 | Quick cuts: gather minigame (catch a golden trinket), craft table (doodle a heart, type a note), hit Send — parcel flies into the night. | "Every day you open one… and make one back. Tomorrow it lands on someone's doormat." |
| 0:26–0:36 | Porch payoff banner ("u/… opened your parcel"), Gratitude Wall scrolling, street milestone bar, festival banner. | "You come back to see how yours landed. The whole street levels up together." |
| 0:36–0:44 | One phone shot: unwrapping on mobile. | "Redditgifts ran for twelve years. This is its little daily reincarnation." |
| 0:44–0:48 | End card: Parcel logo doormat + "r/PlayParcel". | "Come get what's on your doormat." |

Upload: YouTube, unlisted, confirm it plays logged-out. Under 1:00 hard.

---

## Submission-time slots

- [ ] Demo post link (r/PlayParcel pinned hub post)
- [ ] Subreddit link
- [ ] Video URL (YouTube, < 1 min, plays logged-out)
- [ ] 3–5 screenshots in README (unwrap, craft, wall, gather, mobile)
- [ ] Feedback survey (notes ready in [feedback-notes.md](feedback-notes.md))
