/** The Post Office opens stale mail. If a gift has waited in the global queue longer
 * than STALE_MS, no doormat claimed it — so the Post Office opens it itself, leaves a
 * warm, clearly-labeled reaction, and the sender's half of the loop still closes.
 * No fake humans: the reactor is always "the Post Office".
 *
 * Runs from the daily scheduler (bulk) and opportunistically on /state (trickle), so
 * the guarantee holds even if the cron job misses a day. Pen-pal direct queues are
 * never touched — those are personal. */

import { redis } from '@devvit/web/server';
import { REACTIONS } from '../../shared/catalog';
import { pick, rngFor } from '../../shared/rng';
import { keys } from './keys';
import { loadGift, saveGift, POST_OFFICE_NAME } from './gifts';
import { notifyReaction } from './notify';
import { addWallEntry } from './wall';

export const STALE_MS = 48 * 60 * 60 * 1000;

const PO_NOTES: readonly string[] = [
  'This waited two days for a doormat, so we opened it ourselves. Lovely work. — the Post Office',
  'No doormat free today, so it brightened the sorting room instead. — the Post Office',
  'Inspected for warmth. Passed. We kept the feeling and forwarded the credit. — the Post Office',
  'The night shift admired this one over cocoa. — the Post Office',
  'Held at the counter, unwrapped with care, rated excellent. — the Post Office',
];

/** Open up to `limit` stale global-queue gifts. Returns how many were opened. */
export async function sweepStaleMail(now: number, limit: number): Promise<number> {
  const candidates = await redis.zRange(keys.queueGlobal, 0, Math.max(0, limit * 2 - 1));
  let openedCount = 0;

  for (const { member: giftId, score: queuedAt } of candidates) {
    if (openedCount >= limit) break;
    if (now - queuedAt < STALE_MS) break; // zset is time-ordered: the rest are fresher

    const claimed = await redis.zRem(keys.queueGlobal, [giftId]);
    if (claimed === 0) continue; // someone else got it — fine

    const gift = await loadGift(giftId);
    if (!gift || gift.status !== 'queued') continue;

    const rng = rngFor(`stale:${gift.id}`);
    const reaction = pick(REACTIONS, rng);
    const note = pick(PO_NOTES, rng);

    gift.status = 'opened';
    gift.openedAt = now;
    gift.receiverId = '';
    gift.receiverName = POST_OFFICE_NAME;
    await saveGift(gift);

    await redis.hSet(keys.reaction(gift.id), {
      emoji: reaction.id,
      note,
      reactorName: POST_OFFICE_NAME,
      at: String(now),
    });
    if (gift.senderId) {
      await redis.hIncrBy(keys.user(gift.senderId), 'unseenReactions', 1);
      await redis.hSet(keys.user(gift.senderId), {
        lastReactionJson: JSON.stringify({ emoji: reaction.id, reactorName: POST_OFFICE_NAME }),
      });
    }
    if (gift.allowWall) {
      await addWallEntry(gift, reaction.id, note, POST_OFFICE_NAME, now);
    }
    await notifyReaction(gift.senderId, reaction.label, POST_OFFICE_NAME);
    openedCount++;
  }
  return openedCount;
}
