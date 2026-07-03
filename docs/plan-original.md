# PARCEL — Reddit Games with a Hook Hackathon Master Plan

A daily gift economy between strangers. You craft a small gift, send it into the void, and open whatever a stranger sent you. Built on Devvit Web with Phaser.

Hackathon: Reddit's Games with a Hook (redditgameswithahook.devpost.com)
Deadline: July 15, 2026, 9:00 pm Pacific (verify exact time on Devpost before submitting)
Prize pool: $40,000

---

## 1. Rules Compliance Checklist

Every item below comes from the official rules and submission requirements. Check each one off before submitting.

### Registration and eligibility
- [ ] Registered on Devpost via Join Hackathon button
- [ ] Devvit account created at developers.reddit.com
- [ ] Age of majority confirmed (yes)
- [ ] Not a resident of an embargoed country (yes)
- [ ] W-9 ready if a prize is won (US resident, you have this from prior hackathons)

### Project requirements
- [ ] Game built on Devvit Web (not legacy Devvit blocks). Parcel uses Devvit Web + Phaser for the gathering minigame
- [ ] Uses the Interactive Posts feature — the game lives inside a Reddit post
- [ ] Newly created during the submission period (June 17 to July 15). Parcel is net new, so this is clean. Keep the git history public and obviously fresh in case provenance is questioned
- [ ] Compliant with Devvit Rules (developers.reddit.com policies). Notes for Parcel specifically:
  - No collecting personal information inside gifts (block emails, phone numbers, URLs in notes via filter)
  - Content moderation path exists (report button on every received gift)
  - No incentivized voting anywhere in the design (Parcel has none, unlike the Karma Derby concept we discarded)
- [ ] Functionality rule: app must install and run consistently, and must function exactly as depicted in the video and description. Do not show anything in the demo video that is not actually working
- [ ] Two category framing exists in this hackathon — pick the category deliberately at submission time and make the writeup speak that category's language

### Submission package (all required)
- [ ] App listing link: developers.reddit.com/apps/{app-name} (upload the app to get this; publishing is not required)
- [ ] Demo post link: a PUBLIC subreddit plus a live post running Parcel. Create r/PlayParcel early (day 2, not day 9) so it accrues activity
- [ ] Text description of features and functionality on Devpost
- [ ] Demo video: under 3 minutes, uploaded to YouTube (unlisted is fine) — NOT Vimeo. This exact mistake cost you on StoryBridge. Set a hard reminder
- [ ] Detailed README.md in the repo root explaining the game and how to play
- [ ] Video shows the project functioning on Devvit (screen capture of real gameplay, not mockups)
- [ ] English language for all submission materials
- [ ] Optional: developer satisfaction survey for the Most Valuable Feedback bonus prize — 15 minutes for a shot at a bonus, do it. Must contain actionable comments (bug reports, docs gaps, API suggestions). You will hit real friction during the build; write it down as you go
- [ ] Optional: be active and helpful in the Devvit Discord — there is a Devvit Helpers bonus prize, and you cannot nominate yourself, so being visibly helpful is how you get nominated

### Judging mechanics to internalize
- Stage One is pass/fail viability: fits the theme, uses the required platform. Parcel passes trivially
- Stage Two is equally weighted criteria (details in section 2)
- Judging primarily evaluates COMMUNITY PLAY on your live demo post. A technically perfect but empty subreddit loses to a decent game with real players. Seeding real activity in the final week is a first class deliverable, not marketing
- Judges review on desktop web, but mobile polish earns bonus points per the polish criterion

---

## 2. Judging Criteria Mapped to Design Decisions

Four equally weighted criteria. Every feature in Parcel must justify itself against at least one.

### Criterion 1: The Hook (reason to return day after day)
- Two directional anticipation: you return to open today's incoming parcel AND to see the stranger's reaction to what you sent yesterday. Nothing else in the catalog has a bidirectional loop
- Daily material rotation: today's gatherable materials differ from tomorrow's, so gifts have date flavor and mild scarcity
- Sending streak: consecutive days of sending unlock rarer wrapping paper, boxes, and trinkets (cosmetic only, never pay to win)
- Pen pal chains: a receiver can send a reply gift back to the same person, converting one exchange into an ongoing thread

### Criterion 2: Reddit-y (community identity, fresh to the platform)
- Spiritual successor to Redditgifts, the Secret Santa program Reddit ran for over a decade and shut down in 2021. Name this lineage explicitly in the Devpost writeup and video voiceover — the judges are Reddit employees
- A kindness economy is genuinely fresh: the catalog has pets, puzzles, drawing games, level builders, and clickers, but nothing built on generosity between strangers
- Gratitude Wall: a public feed of the best reactions and thank you notes, which fills the subreddit with shareable wholesome content during the judging window

### Criterion 3: Delightful UX
- The unwrapping animation is the crown jewel. Budget disproportionate time here: ribbon pull, paper tear, confetti, sound. This is the moment judges will remember
- The gathering minigame is 60 seconds, juicy, and skippable after day one (skip gives base materials; playing gives better ones)
- Warm, cozy art direction: hand drawn feel, paper textures, soft palette. Not neon arcade

### Criterion 4: Polish (launch ready, self explanatory)
- See section 3. Self explanatory design is scored here directly: "Judges should be able to understand everything we need to know by interacting with example posts"
- Mobile layout tested on actual phone before submission (bonus points explicitly offered for good mobile experience)
- Error states, empty states, and loading states all designed, not defaulted

### Special award targeting
- Best Use of Phaser: the gathering minigame is the Phaser showcase. Particles, tweens, physics on collectibles. Mention Phaser prominently in the writeup
- Best Use of Retention Mechanics: streaks, daily rotation, reaction notifications, pen pal chains — call these out as a named list in the Devpost description
- Best Use of User Contributions: every gift is user made (doodle, note, wrapping choices). UGC is not a feature of Parcel; it is the entire payload

---

## 3. Self Explanatory Design (the judge plays with zero instructions)

The rules say judges must understand everything by interacting with the post. Design the first session so that a cold visitor who has never heard of Parcel is unwrapping a gift within 15 seconds and sending one within 3 minutes.

### The first 15 seconds
1. Post loads showing a single wrapped gift sitting on a doormat with a gentle bounce animation and one line of text: "A stranger sent you this. Open it."
2. One tap starts the unwrap animation. No menu, no tutorial, no account setup screen. The reward comes BEFORE any ask
3. First time visitors always receive a seeded starter gift (pre stocked queue, see section 5) so the doormat is never empty during judging

### The next 3 minutes
4. After the reveal: "Someone made that for you. Make one back?" — single button
5. Gathering minigame launches with a one line instruction overlaid on the game itself ("Tap the falling pinecones"). Teach by doing, never by wall of text
6. Crafting screen uses drag and drop with ghost outlines showing where things go. Every element labeled. A default gift is pre assembled so even a lazy judge can hit Send in one tap
7. Send animation: the parcel flies off into a night sky. Closing line: "It will land on a stranger's doormat. Come back tomorrow to see what they thought — and there will be a new parcel waiting for you."

That last sentence IS the hook, stated in game, in context, at the exact moment of maximum warmth. The judge now understands the entire loop without reading anything.

### Self explanation infrastructure
- Pinned comment on the demo post: three sentence how to play, plus a link to the Gratitude Wall
- README.md in repo: full game explanation with screenshots (also a submission requirement)
- Every screen has exactly one primary action. If a screen has two equally weighted buttons, redesign it
- Playtest protocol: hand your phone to Yashika with zero explanation and watch. Every place she hesitates is a bug. Repeat with 2 or 3 coworkers. Do this on day 6, not day 10

---

## 4. Game Design Spec

### Core loop (one day, one player)
1. OPEN — unwrap today's incoming parcel (60 sec of delight)
2. REACT — pick a reaction (5 warm emoji options) and optionally write a thank you note. Reaction is delivered to the sender
3. GATHER — 60 second Phaser minigame to collect today's rotating materials
4. CRAFT — assemble the gift: box, wrapping, ribbon, one trinket, optional doodle (simple canvas), optional short note
5. SEND — parcel enters the global queue, matched to a random player next cycle

### Systems
- Materials: 4 slots rotate daily from a pool of ~20 (e.g. Thursday: pinecones, blue ribbon, brass buttons, mint paper). Date stamping makes every gift a small time capsule
- Trinkets: ~15 collectible items with rarity tiers, found in the minigame. Receivers keep trinkets on a shelf (their profile/collection view)
- Streaks: 3, 7, 14, 30 day sending streaks unlock cosmetic wrapping tiers
- Pen pal: after opening, "Send one back to this person" appears once per exchange. Chains longer than 3 exchanges get a subtle pen pal badge
- Gratitude Wall: opt in public gallery of opened gifts and reactions, sorted by recency, visible from the post's second tab

### Anti abuse (design it in from day one, do not bolt on)
- Notes pass a profanity/PII filter before send (block URLs, emails, phone numbers)
- Every received gift has a one tap Report. Reported senders get shadow throttled (their gifts route only to a review state), 2 strikes removes sending rights
- Doodle canvas is low resolution with a fixed palette — expressive enough for charm, constrained enough that obscene content is unrewarding and easy to spot
- New accounts (< 1 day Reddit age) receive but cannot send doodles/notes, only assembled gifts from safe parts

### Out of scope (do not build these, timeline is real)
- Payments / premium goods
- Gift trading or marketplace
- Multiplayer synchronous anything
- Audio beyond simple SFX
- Custom avatar systems

---

## 5. Architecture

### Stack
- Devvit Web app (React shell + Phaser 3 scene for the gathering minigame)
- Redis (Devvit's built in) for all state
- Devvit Scheduler for daily material rotation and queue maintenance
- Devvit Triggers for install/first run seeding
- Realtime not required — everything is asynchronous by design, which is why this fits Devvit so well

### Redis data model (sketch)
- `user:{id}` — streak count, last send date, unlock tier, strikes
- `gift:{giftId}` — sender, contents (box, wrap, ribbon, trinket, doodle blob, note), created date, status (queued/delivered/opened/reported)
- `queue:global` — list of giftIds awaiting delivery
- `doormat:{userId}` — today's assigned incoming giftId
- `reactions:{giftId}` — reaction + note back to sender
- `materials:{date}` — the day's rotation (written by scheduler)
- `wall` — capped sorted set of opt in showcase gift IDs
- `shelf:{userId}` — collected trinkets

### Matching logic
- On daily cycle (or on demand when a user opens the post with an empty doormat): pop from `queue:global`, skip self matches and repeat pairs within 7 days, assign to doormat
- Cold start: seed the queue with 40 to 50 handcrafted starter gifts (you and Yashika make these — genuinely handmade, credited to a "Parcel Post Office" system account). The doormat must NEVER be empty for a judge
- Surplus handling: if queue runs dry, Post Office gifts backfill; if queue overflows, users can receive 2 per day

### Key technical risks
1. Doodle storage size in Redis — keep canvas tiny (e.g. 64x64, indexed palette, RLE encoded string). Test size limits day 3
2. Devvit webview + Phaser asset loading time — preload during the unwrap animation so the minigame feels instant
3. Scheduler reliability for rotation — also compute rotation deterministically from date as fallback so the game never breaks if a job misses

---

## 6. Build Plan (July 3 to July 15)

Reality check: Precedent (Slack) is due July 13. Parcel gets part time until then. The plan is shaped around that.

### Phase 1 — Skeleton (July 3 to 6, part time)
- Day 1: repo, Devvit Web scaffold, hello world interactive post live in r/PlayParcel (create the subreddit NOW so it ages)
- Day 2: Redis schema, gift create/send/queue/deliver round trip with placeholder UI
- Day 3: crafting screen (drag and drop, functional not pretty), doodle canvas, note filter. Test doodle payload sizes
- Day 4: matching logic, doormat, open flow with placeholder animation, reactions round trip

### Phase 2 — The Game Part (July 7 to 10, part time)
- Day 5: Phaser gathering minigame, one mechanic done well (falling collectibles, tap to catch), material rotation scheduler
- Day 6: FIRST PLAYTEST (Yashika + 2 others, zero instruction protocol). Fix every hesitation point
- Day 7 to 8: light days (Precedent crunch). Only: make 40 to 50 seed gifts in spare moments, start writing Devpost description and feedback survey notes

### Phase 3 — Full time sprint (July 11 to 15)
- July 11: Precedent final push is July 11 to 13; Parcel gets evenings only. Streaks, trinket shelf, Gratitude Wall
- July 13 pm: Precedent submitted. Parcel becomes the only job
- July 13 to 14: POLISH DAY(S). The unwrap animation, sound, mobile layout, empty/error states, second playtest, report/moderation flow verification
- July 14: record demo video (under 3 min, upload to YOUTUBE, verify link plays while logged out). Structure: 0:00 cold open on an unwrap, 0:30 the loop, 1:30 the Redditgifts story, 2:15 retention/UGC/Phaser callouts for special awards. Write final Devpost text. Submit the feedback survey
- July 14 to 15: seed real players — post in your network, Devvit Discord showcase channel, ask hackathon friends (Sai?) to play. Judges evaluate community play; a demo post with 30 real opened gifts and thank you comments is worth more than any feature
- July 15 morning: submit with 8+ hours of buffer. Verify every link in the submission while logged out of everything

### Submission day final sweep
- [ ] App listing URL live and correct
- [ ] r/PlayParcel public, demo post pinned, pinned how to play comment
- [ ] Video on YouTube, under 3 minutes, plays logged out
- [ ] README.md complete with screenshots
- [ ] Devpost description names: the Redditgifts lineage, the retention mechanics list, Phaser usage, UGC centrality
- [ ] Feedback survey submitted
- [ ] Everything in the video actually works in the live post

---

## 7. Devpost Writeup Skeleton (draft now, refine later)

- **One liner:** Parcel is a daily gift exchange between strangers — craft a small gift, send it into the void, and open whatever the void sends back
- **The inspiration paragraph:** Redditgifts ran for 12 years and was the largest gift exchange on earth. Reddit sunset it in 2021 and people still miss it. Parcel is its tiny daily reincarnation, rebuilt as a game
- **The hook paragraph:** name the bidirectional loop explicitly — you return for what arrived AND for the reaction to what you sent
- **How we built it:** Devvit Web, React, Phaser 3, Redis, Scheduler. One or two honest sentences about a hard problem (doodle compression, cold start seeding)
- **Special awards paragraph:** one sentence each for Phaser, retention mechanics, and user contributions so judges can score you for all three without hunting

---

## 8. Known Risks and Honest Odds

- **Cold start during judging** is the biggest risk. Mitigation is the Post Office seed queue plus real player recruitment in the final 48 hours. Treat recruitment as a task with the same priority as code
- **Timeline collision with Precedent** is the second risk. If July 13 slips, the fallback is cutting the Gratitude Wall and trinket shelf — the core loop (open, react, gather, craft, send) is the game; everything else is garnish
- **Wholesome games can read as slight** to judges who want mechanical depth. The counter is the reputation of the loop itself: two appointments per day, streaks, collections, and pen pal chains are legitimate retention machinery, and section 7 makes sure judges see them named
- The concept lane (gift economy) appears genuinely empty in the Devvit catalog as of July 2026, which is the strongest single thing this entry has going for it
