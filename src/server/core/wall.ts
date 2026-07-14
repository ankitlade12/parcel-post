/** The Gratitude Wall: a capped public feed of opened gifts and their reactions.
 * Entries are small JSON blobs stored directly as zset members (score = time). */

import { redis } from '@devvit/web/server';
import type { WallEntry } from '../../shared/types';
import { keys } from './keys';
import type { GiftRecord } from './gifts';
import { POST_OFFICE_NAME } from './gifts';

const WALL_CAP = 200;
const PAGE = 60;
const SNIPPET_LEN = 90;

export async function addWallEntry(
  gift: GiftRecord,
  reaction: string,
  thankYouNote: string | undefined,
  receiverName: string,
  now: number
): Promise<void> {
  const entry: WallEntry = {
    id: gift.id,
    at: now,
    day: gift.day,
    box: gift.box,
    wrap: gift.wrap,
    ribbon: gift.ribbon,
    reaction,
    senderName: gift.senderId ? gift.senderName : POST_OFFICE_NAME,
    receiverName,
  };
  if (gift.materialId) entry.materialId = gift.materialId;
  if (gift.trinketId) entry.trinketId = gift.trinketId;
  if (gift.doodle) entry.doodle = gift.doodle;
  if (thankYouNote) entry.noteSnippet = thankYouNote.slice(0, SNIPPET_LEN);
  await redis.zAdd(keys.wall, { member: JSON.stringify(entry), score: now });
  // keep only the newest WALL_CAP entries
  await redis.zRemRangeByRank(keys.wall, 0, -(WALL_CAP + 1));
}

export async function listWall(): Promise<WallEntry[]> {
  const members = await redis.zRange(keys.wall, 0, -1);
  const entries: WallEntry[] = [];
  for (const m of members) {
    try {
      entries.push(JSON.parse(m.member) as WallEntry);
    } catch {
      // tolerate any malformed member rather than break the feed
    }
  }
  entries.sort((a, b) => b.at - a.at);
  return entries.slice(0, PAGE);
}

/** Reported gifts are scrubbed from the wall immediately. */
export async function removeWallEntriesForGift(giftId: string): Promise<void> {
  const members = await redis.zRange(keys.wall, 0, -1);
  const toRemove: string[] = [];
  for (const m of members) {
    try {
      if ((JSON.parse(m.member) as WallEntry).id === giftId) toRemove.push(m.member);
    } catch {
      toRemove.push(m.member);
    }
  }
  if (toRemove.length > 0) await redis.zRem(keys.wall, toRemove);
}
