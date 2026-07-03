import { redis, reddit } from '@devvit/web/server';
import { tierForStreak } from '../../shared/catalog';
import type { DateKey } from '../../shared/dates';
import type { Profile } from '../../shared/types';
import { keys } from './keys';

export type UserRecord = {
  userId: string;
  username: string;
  streak: number;
  bestStreak: number;
  lastSendDay: DateKey | null;
  sentCount: number;
  openedCount: number;
  strikes: number;
  /** '' = never asked, '1'/'0' otherwise. */
  notifOptIn: '' | '1' | '0';
  penpalBadge: boolean;
  /** Set after the first-ever send; grants one extra same-day delivery. */
  bonusPending: boolean;
  firstSeenDay: DateKey;
  isNew: boolean;
};

const num = (v: string | undefined): number => (v ? parseInt(v, 10) || 0 : 0);

export async function loadUser(
  userId: string,
  username: string,
  today: DateKey
): Promise<UserRecord> {
  const key = keys.user(userId);
  const raw = await redis.hGetAll(key);
  const isNew = !raw || !raw.firstSeenDay;
  if (isNew) {
    await redis.hSet(key, {
      username,
      firstSeenDay: today,
      streak: '0',
      bestStreak: '0',
      sentCount: '0',
      openedCount: '0',
      strikes: '0',
      notifOptIn: '',
      penpalBadge: '0',
      bonusPending: '0',
      lastSendDay: '',
    });
  } else if (raw.username !== username) {
    await redis.hSet(key, { username });
  }
  return {
    userId,
    username,
    streak: num(raw?.streak),
    bestStreak: num(raw?.bestStreak),
    lastSendDay: raw?.lastSendDay ? (raw.lastSendDay as DateKey) : null,
    sentCount: num(raw?.sentCount),
    openedCount: num(raw?.openedCount),
    strikes: num(raw?.strikes),
    notifOptIn: (raw?.notifOptIn as '' | '1' | '0') ?? '',
    penpalBadge: raw?.penpalBadge === '1',
    bonusPending: raw?.bonusPending === '1',
    firstSeenDay: (raw?.firstSeenDay as DateKey) ?? today,
    isNew,
  };
}

export function toProfile(user: UserRecord): Profile {
  return {
    username: user.username,
    streak: user.streak,
    bestStreak: user.bestStreak,
    tier: tierForStreak(user.bestStreak),
    sentCount: user.sentCount,
    openedCount: user.openedCount,
    penpalBadge: user.penpalBadge,
    notifOptIn: user.notifOptIn === '' ? null : user.notifOptIn === '1',
  };
}

export async function updateUser(
  userId: string,
  fields: Partial<Record<string, string | number>>
): Promise<void> {
  const stringified: Record<string, string> = {};
  for (const [k, v] of Object.entries(fields)) {
    if (v !== undefined) stringified[k] = String(v);
  }
  await redis.hSet(keys.user(userId), stringified);
}

export async function isShadowThrottled(senderId: string): Promise<boolean> {
  const strikes = await redis.hGet(keys.user(senderId), 'strikes');
  return num(strikes) >= 2;
}

const RECAP_AWAY_MS = 8 * 60 * 60 * 1000;

/** "While you were away…" — returns street activity since the last visit when the
 * player has been gone long enough for it to feel like news, and stamps this visit. */
export async function visitRecap(
  userId: string,
  now: number,
  streetTotal: number
): Promise<{ parcelsSince: number } | null> {
  const key = keys.user(userId);
  const [lastAtRaw, seenRaw] = await redis.hMGet(key, ['lastVisitAt', 'lastVisitSeen']);
  await redis.hSet(key, { lastVisitAt: String(now), lastVisitSeen: String(streetTotal) });
  const lastAt = lastAtRaw ? parseInt(lastAtRaw, 10) || 0 : 0;
  if (lastAt === 0 || now - lastAt < RECAP_AWAY_MS) return null;
  const seen = seenRaw ? parseInt(seenRaw, 10) || 0 : 0;
  const parcelsSince = Math.max(0, streetTotal - seen);
  return parcelsSince > 0 ? { parcelsSince } : null;
}

/** Reddit account age in ms, fetched once per user and cached in their record.
 * Returns Infinity when the platform won't say (fail open — the report system is
 * the backstop, and blocking real users on an API hiccup is worse). */
export async function accountAgeMs(userId: string, now: number): Promise<number> {
  const key = keys.user(userId);
  const cached = await redis.hGet(key, 'accountCreatedAt');
  if (cached) {
    const createdAt = parseInt(cached, 10);
    return Number.isFinite(createdAt) && createdAt > 0 ? now - createdAt : Infinity;
  }
  try {
    const user = await reddit.getCurrentUser();
    if (!user) return Infinity;
    const createdAt = user.createdAt.getTime();
    await redis.hSet(key, { accountCreatedAt: String(createdAt) });
    return now - createdAt;
  } catch (error) {
    console.error('accountAgeMs failed (fail open):', error);
    return Infinity;
  }
}
