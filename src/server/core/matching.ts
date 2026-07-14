/** Delivery. Lazy and on-demand: the doormat fills when the player shows up, so the
 * game never depends on a scheduled job to work. Waterfall: pen-pal replies first,
 * then the global stranger queue, then Post Office stock, then a synthesized Post
 * Office gift. A logged-in player ALWAYS finds a parcel. */

import { redis } from '@devvit/web/server';
import type { DateKey } from '../../shared/dates';
import { daysBetween } from '../../shared/dates';
import type { WrappedParcel } from '../../shared/types';
import { keys } from './keys';
import { loadGift, saveGift, type GiftRecord } from './gifts';
import { buildSeedGift } from './seeds';
import { isShadowThrottled } from './users';

const REPEAT_PAIR_DAYS = 7;
const QUEUE_SCAN_LIMIT = 25;

export type DoormatRecord = {
  giftId: string;
  day: DateKey;
  opened: boolean;
  reactedWith: string;
};

export async function loadDoormat(userId: string): Promise<DoormatRecord | null> {
  const raw = await redis.hGetAll(keys.doormat(userId));
  if (!raw || !raw.giftId) return null;
  return {
    giftId: raw.giftId,
    day: (raw.day ?? '') as DateKey,
    opened: raw.opened === '1',
    reactedWith: raw.reactedWith ?? '',
  };
}

async function writeDoormat(userId: string, giftId: string, day: DateKey): Promise<void> {
  await redis.hSet(keys.doormat(userId), {
    giftId,
    day,
    opened: '0',
    reactedWith: '',
  });
}

/** Atomically claim a gift id from a zset queue. Returns null when the queue is
 * drained or nothing is claimable. zRem returning 0 means another request won the
 * race for that member — move on. */
async function claimFromQueue(
  queueKey: string,
  userId: string,
  today: DateKey,
  checkPair: boolean
): Promise<GiftRecord | null> {
  const candidates = await redis.zRange(queueKey, 0, QUEUE_SCAN_LIMIT - 1);
  for (const candidate of candidates) {
    const giftId = candidate.member;
    const gift = await loadGift(giftId);
    if (!gift || gift.status !== 'queued') {
      await redis.zRem(queueKey, [giftId]);
      continue;
    }
    if (gift.senderId === userId) continue; // never self-deliver
    if (gift.senderId && (await isShadowThrottled(gift.senderId))) continue; // stays in review limbo
    if (checkPair && gift.senderId) {
      const lastPaired = await redis.hGet(keys.recent(userId), gift.senderId);
      if (lastPaired && daysBetween(lastPaired as DateKey, today) < REPEAT_PAIR_DAYS) continue;
    }
    const claimed = await redis.zRem(queueKey, [giftId]);
    if (claimed === 0) continue; // lost the race
    return gift;
  }
  return null;
}

/** Ensures today's parcel exists on the doormat. Returns the current doormat record.
 * `allowBonus` delivers a fresh parcel even though one was already opened today —
 * used once, right after a player's first-ever send. */
export async function ensureDoormat(
  userId: string,
  username: string,
  today: DateKey,
  now: number,
  opts: { allowBonus?: boolean } = {}
): Promise<DoormatRecord> {
  const existing = await loadDoormat(userId);
  const isFresh = existing && existing.day === today;
  const bonusEligible = opts.allowBonus === true && isFresh && existing.opened;
  if (isFresh && !bonusEligible) return existing;

  // pen-pal replies jump the line
  let gift = await claimFromQueue(keys.queueDirect(userId), userId, today, false);
  if (!gift) gift = await claimFromQueue(keys.queueGlobal, userId, today, true);
  if (!gift) gift = await claimFromQueue(keys.poStock, userId, today, false);
  if (!gift) {
    // synthesize: sub-second Post Office fallback, unique per user+time
    gift = buildSeedGift(today, Math.floor(now % 100000), now);
    await saveGift(gift);
  }

  gift.status = 'delivered';
  gift.receiverId = userId;
  gift.receiverName = username;
  await saveGift(gift);
  await writeDoormat(userId, gift.id, today);
  await redis.zAdd(keys.inbox(userId), { member: gift.id, score: now });
  await redis.incrBy(keys.deliveries(userId, today), 1);
  await redis.expire(keys.deliveries(userId, today), 60 * 60 * 48);
  if (gift.senderId) {
    await redis.hSet(keys.recent(userId), { [gift.senderId]: today });
  }
  return { giftId: gift.id, day: today, opened: false, reactedWith: '' };
}

export async function deliveriesToday(userId: string, today: DateKey): Promise<number> {
  const raw = await redis.get(keys.deliveries(userId, today));
  return raw ? parseInt(raw, 10) || 0 : 0;
}

export async function globalQueueDepth(): Promise<number> {
  return await redis.zCard(keys.queueGlobal);
}

export function toWrappedParcel(gift: GiftRecord, postmarkDay: number): WrappedParcel {
  return {
    giftId: gift.id,
    box: gift.box,
    wrap: gift.wrap,
    ribbon: gift.ribbon,
    ...(gift.materialId ? { materialId: gift.materialId } : {}),
    fromPostOffice: gift.senderId === '',
    rattles: gift.trinketId !== '',
    postmarkDay,
  };
}

/** Queue a crafted gift for a stranger (global) or a pen pal (direct). */
export async function enqueueGift(gift: GiftRecord, now: number, directToUserId?: string): Promise<void> {
  const queueKey = directToUserId ? keys.queueDirect(directToUserId) : keys.queueGlobal;
  await redis.zAdd(queueKey, { member: gift.id, score: now });
}

/** Shadow-throttled senders think they sent; their gifts wait in review instead. */
export async function quarantineGift(gift: GiftRecord, now: number): Promise<void> {
  await redis.zAdd(keys.reviewQueue, { member: gift.id, score: now });
}
