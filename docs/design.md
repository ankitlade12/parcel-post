# Parcel — Game Design

> A daily gift economy between strangers. Open what someone made for you, create the
> next parcel, and return to see how it landed.

## Product Promise

Parcel turns generosity into a lightweight daily ritual inside Reddit. The experience
must feel warm before it asks for effort, personal without exposing private information,
and social without inventing fake players or fake activity.

The central retention mechanic is **bidirectional anticipation**:

- return to discover what arrived on your doormat
- return to see the reaction to the parcel you sent

Every system should reinforce one or both reasons to return.

## Daily Loop

1. **Open** — a wrapped parcel waits on the doormat. Holding it produces a tactile shake;
   releasing pulls the bow, slides the ribbon, lifts the lid, and reveals the gift.
2. **React** — choose one of five warm reactions and optionally add a private thank-you
   note. The sender sees the response in their Shelf.
3. **Gather** — play a 24-second Phaser round. Today's materials drift through the
   meadow; every fifth consecutive catch triggers a spatial Postal Sweep. A visibly
   caught golden trinket is always awarded.
4. **Craft** — turn a gathered material into a postage seal, then choose the box, paper,
   ribbon, optional trinket, fixed-palette doodle, and note.
5. **Send** — route the parcel to a stranger or directly back to the previous sender as
   part of a pen-pal chain.

## Product Principles

### Reward Before Effort

The first meaningful action is opening a gift, not reading instructions or completing a
form. The player receives warmth before Parcel asks them to make something for another
person.

### One Primary Action

Each screen has one visually dominant next step. Optional actions remain available but
never compete with the daily loop.

### Truthful Social Feedback

- Post Office parcels and reactions are always labeled.
- A trinket shown as caught is always awarded.
- A public share never happens as a side effect of a private reaction.
- Empty or slow queues are handled without impersonating human activity.

### The Minigame Changes the Gift

Gather is not a detached score challenge. Daily rotation changes its objects and color;
the player's catch changes the physical postage seal on a parcel delivered to someone
else.

### Cosmetics, Not Power

Progress unlocks wrapping choices, badges, flair, and collections. Parcel has no
purchases, paid advantages, or competitive economy.

## First Session

The first visit demonstrates the full promise without requiring a next-day return:

1. A Post Office or player parcel is immediately available.
2. The unwrap and reaction establish the emotional exchange.
3. Gather teaches itself with one overlay and tactile feedback.
4. Craft starts in a valid state so sending never becomes form completion.
5. The first send grants one same-session bonus delivery.
6. The closing state explains when the daily doormat refills.

The bonus does not replace the daily hook; it proves the loop before asking a new player
to trust it.

## Progression Systems

### Daily Rotation

Four of roughly twenty materials rotate from the UTC date. The same deterministic
rotation selects a featured paper and gives each parcel a recognizable day-specific
identity.

### Trinket Shelf

Fifteen collectibles span common, uncommon, and rare tiers. Discoveries remain on the
Shelf even when a trinket is attached to a parcel, making the Shelf a record of finds
rather than an inventory tax.

### Streaks and Flair

Consecutive sending days unlock cosmetic tiers at 3, 7, 14, and 30 days. The current
achievement can become subreddit user flair so progression is visible in Reddit's own
community surface.

### Pen Pals

After receiving a player-created parcel, the receiver may send one directly back. A
three-gift chain awards the Pen Pal badge to both participants without exposing contact
information or creating an off-platform relationship.

### The Street and Festival Days

Every sent parcel advances a shared subreddit total. Crossing a milestone schedules a
Festival Day for the community: gold presentation, denser trinket opportunities, and a
synchronized reason to return.

## Delivery Economy

Parcel matches in this order:

1. direct pen-pal queue
2. oldest eligible stranger parcel
3. handcrafted Post Office stock
4. deterministic Post Office fallback

Players never receive their own parcel. Recent sender pairings are avoided for seven
days. A stranger parcel that remains unclaimed for 48 hours is opened by the clearly
labeled Post Office so the sender's loop closes. When the stranger queue becomes deep,
eligible players can receive a second parcel, capped at two deliveries per day.

## User Contributions

A parcel can contain:

- box, paper, and ribbon choices
- a postage seal made from a gathered material
- an optional collectible trinket
- a 32×32 fixed-palette doodle
- a note of up to 280 characters
- a private reaction and optional thank-you note from the receiver

The receiver may separately publish a favorite opening to the Gratitude Wall if the
sender consented during crafting. The public entry includes clear attribution and may be
removed by either participant or reported by another viewer.

## Safety and Privacy

- Notes are filtered for links, contact details, hostile language, and length on both
  client and server.
- Accounts under 24 hours old cannot attach free-text notes or doodles.
- Reports immediately quarantine content and deliver a replacement parcel.
- Two sender strikes route future parcels into moderator review.
- Doodles use a small fixed canvas and palette to limit abusive surface area.
- Public sharing is explicit, reversible, reportable, and separate from gameplay.
- Self-service deletion removes profile data, authored content, public mirrors, queued
  mail, history, collection state, and identifying references.

## Art and Sound Direction

Parcel is warm, handmade, and calm: cream paper, kraft brown, dusty rose, sage, and deep
night navy. Serif display type and slightly imperfect card rotations make the interface
feel assembled by hand. Sound is synthesized and restrained: paper rustle, a soft
rattle, catch tones, and a short reveal chime.

Motion supports meaning and honors `prefers-reduced-motion`. Parcel avoids neon arcade
language, manipulative urgency, and noisy reward systems.

## Out of Scope

- payments or virtual currency
- tradable collectibles
- synchronous multiplayer
- open-ended private messaging
- custom avatars
- off-platform identity or contact exchange
