/** Domain types + the complete client↔server API contract. Every endpoint's request
 * and response shape lives here; neither side invents its own. */

import type { DateKey } from './dates';

// ---------------------------------------------------------------------------
// Domain
// ---------------------------------------------------------------------------

/** Display name of the system sender/reactor. Never prefixed with `u/`. */
export const POST_OFFICE_NAME = 'the Post Office';

export type GiftStatus = 'queued' | 'delivered' | 'opened' | 'reported';

/** What a sender chooses at the craft table. */
export type GiftContents = {
  box: string;
  wrap: string;
  ribbon: string;
  /** A gathered material used as the parcel's handmade postage seal. */
  materialId?: string;
  trinketId?: string;
  /** Encoded with the shared doodle codec. */
  doodle?: string;
  note?: string;
};

/** A gift as the receiver sees it after opening. */
export type OpenedGift = GiftContents & {
  id: string;
  /** Display name; 'the Post Office' for seeded gifts. */
  senderName: string;
  fromPostOffice: boolean;
  /** Day it was crafted + that day's materials: the time-capsule stamp. */
  day: DateKey;
  dayNumber: number;
  materials: string[];
  createdAt: number;
  /** True while a reply-back to this sender is still available. */
  canReply: boolean;
  /** Sender consented to public wall sharing for this parcel. */
  wallAllowed: boolean;
};

/** The wrapped parcel on the doormat — contents hidden until opened, but a parcel
 * has physical presence: you can shake it. */
export type WrappedParcel = {
  giftId: string;
  box: string;
  wrap: string;
  ribbon: string;
  materialId?: string;
  fromPostOffice: boolean;
  /** Something small and solid is inside (a trinket) — it rattles when shaken. */
  rattles: boolean;
  /** Day number stamped on the postmark. */
  postmarkDay: number;
};

export type ReactionNote = {
  emoji: string;
  note?: string;
  reactorName: string;
  at: number;
};

export type SentParcelSummary = {
  giftId: string;
  contents: GiftContents;
  day: DateKey;
  sentAt: number;
  status: GiftStatus;
  reaction?: ReactionNote;
  /** Set when this was a pen-pal reply. */
  wasReply: boolean;
};

export type WallEntry = {
  id: string;
  at: number;
  day: DateKey;
  box: string;
  wrap: string;
  ribbon: string;
  materialId?: string;
  trinketId?: string;
  doodle?: string;
  reaction: string;
  noteSnippet?: string;
  senderName: string;
  receiverName: string;
};

export type Profile = {
  username: string;
  snoovatarUrl?: string;
  streak: number;
  bestStreak: number;
  /** Highest unlocked cosmetic tier (from best streak). */
  tier: number;
  sentCount: number;
  openedCount: number;
  penpalBadge: boolean;
  /** null = never asked; the client uses this to show the one-time prompt. */
  notifOptIn: boolean | null;
};

export type TodayInfo = {
  day: DateKey;
  dayNumber: number;
  materialIds: string[];
  featuredWrapId: string;
};

/** The community-wide progression: total parcels the whole subreddit has sent. */
export type StreetInfo = {
  totalSent: number;
  nextMilestone: number | null;
  /** Festival Day: a milestone was crossed yesterday — golden trinkets fall easier. */
  festivalToday: boolean;
};

export type GatherHaul = {
  materials: Record<string, number>;
  trinketId?: string;
  /** True if the player skipped instead of playing. */
  skipped: boolean;
};

// ---------------------------------------------------------------------------
// API contract
// ---------------------------------------------------------------------------

export type ApiError = { status: 'error'; code: ErrorCode; message: string };
export type ErrorCode =
  | 'unauthenticated'
  | 'bad-request'
  | 'not-found'
  | 'filter-rejected'
  | 'limit-reached'
  | 'sending-disabled'
  | 'new-account'
  | 'internal';

export type StateResponse = {
  today: TodayInfo;
  street: StreetInfo;
  profile: Profile;
  /** Set when the player returns after 8+ hours and things happened meanwhile. */
  recap: { parcelsSince: number } | null;
  /** Reactions to your sent parcels that you haven't seen yet — the payoff half of
   * the loop, celebrated on the porch. Cleared when the shelf is viewed. */
  freshReaction: { count: number; emoji: string; reactorName: string } | null;
  /** Today's parcel. Never null for a logged-in player (Post Office guarantees it). */
  doormat: {
    parcel: WrappedParcel;
    opened: boolean;
    /** Present once opened. */
    gift?: OpenedGift;
    /** Present once reacted. */
    reactedWith?: string;
    /** The receiver explicitly published this opening to the public wall. */
    sharedToWall?: boolean;
  };
  /** Today's gather haul, if the minigame was already played/skipped. */
  gathered: GatherHaul | null;
  hasPlayedGatherBefore: boolean;
  sendsToday: number;
  sendsRemaining: number;
  /** True on a player's very first visit — drives the compressed first session. */
  firstSession: boolean;
  /** Set when a bonus same-day parcel was just delivered after the first send. */
  bonusParcelWaiting: boolean;
  /** Notes and doodles unlock after the Reddit account is 24 hours old. */
  ugcAllowed: boolean;
};

export type OpenRequest = { giftId: string };
export type OpenResponse = { gift: OpenedGift };

export type ReactRequest = {
  giftId: string;
  emoji: string;
  note?: string;
};
export type ReactResponse = { ok: true };

export type ShareWallRequest = { giftId: string };
export type ShareWallResponse = { ok: true; sharedToWall: boolean };
export type RemoveWallRequest = { giftId: string };
export type RemoveWallResponse = { ok: true };
export type ReportWallRequest = {
  giftId: string;
  reason: 'inappropriate' | 'spam' | 'other';
};
export type ReportWallResponse = { ok: true };

export type GatherRequest = {
  /** Raw client-reported catch counts; the server clamps against catalog limits. */
  caught: Record<string, number>;
  skipped: boolean;
  /** 0–1 performance score from the minigame, used for the result celebration. */
  score: number;
  /** True only when the golden object was visibly caught in the Phaser scene. */
  trinketCaught: boolean;
};
export type GatherResponse = { haul: GatherHaul };

export type SendRequest = {
  contents: GiftContents;
  allowWall: boolean;
  /** Present when replying to the sender of this gift (pen pal). */
  replyToGiftId?: string;
};
export type SendResponse = {
  ok: true;
  streak: number;
  bestStreak: number;
  tier: number;
  newUnlocks: string[];
  sendsRemaining: number;
  /** First-ever send delivers a same-day bonus parcel so the loop closes in-session. */
  bonusParcel: boolean;
};

export type ReportRequest = {
  giftId: string;
  reason: 'inappropriate' | 'spam' | 'other';
};
export type ReportResponse = { ok: true; replacementDelivered: boolean };

export type WallResponse = {
  entries: WallEntry[];
  totalGiftsSent: number;
  viewerName: string;
};

export type ShelfResponse = {
  profile: Profile;
  trinketIds: string[];
  outbox: SentParcelSummary[];
};

export type NotificationsRequest = { optIn: boolean };
export type NotificationsResponse = { ok: true; optIn: boolean };
export type DeleteDataResponse = { ok: true };

export const api = {
  state: '/api/state',
  open: '/api/open',
  react: '/api/react',
  shareWall: '/api/wall/share',
  removeWall: '/api/wall/remove',
  reportWall: '/api/wall/report',
  gather: '/api/gather',
  send: '/api/send',
  report: '/api/report',
  wall: '/api/wall',
  shelf: '/api/shelf',
  notifications: '/api/notifications',
  deleteData: '/api/data/delete',
} as const;
