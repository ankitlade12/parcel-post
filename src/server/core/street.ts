/** Street-level (community-wide) progression: the shared parcel counter, milestone
 * crossings, and Festival Days. */

import { redis } from '@devvit/web/server';
import { addDays, type DateKey } from '../../shared/dates';
import { crossedMilestone, nextMilestoneAfter } from '../../shared/milestones';
import type { StreetInfo } from '../../shared/types';
import { keys } from './keys';

export async function getStreetInfo(today: DateKey): Promise<StreetInfo> {
  const [sentRaw, festival] = await Promise.all([
    redis.hGet(keys.stats, 'sent'),
    redis.hGet(keys.config, `festival:${today}`),
  ]);
  const totalSent = sentRaw ? parseInt(sentRaw, 10) || 0 : 0;
  return {
    totalSent,
    nextMilestone: nextMilestoneAfter(totalSent),
    festivalToday: festival === '1',
  };
}

export async function isFestival(day: DateKey): Promise<boolean> {
  return (await redis.hGet(keys.config, `festival:${day}`)) === '1';
}

/** Call with the post-increment street total. On a milestone crossing, tomorrow
 * becomes a Festival Day for the whole street. Returns the crossed milestone. */
export async function maybeScheduleFestival(
  totalAfter: number,
  today: DateKey
): Promise<number | null> {
  const milestone = crossedMilestone(totalAfter - 1, totalAfter);
  if (milestone === null) return null;
  await redis.hSet(keys.config, { [`festival:${addDays(today, 1)}`]: '1' });
  console.log(`Street milestone ${milestone} crossed — festival scheduled for tomorrow`);
  return milestone;
}
