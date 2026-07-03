/** Per-installation day numbering. "Day 1" is the day Parcel arrived on this
 * subreddit — a brand-new street shouldn't greet its first visitor with "Day 17".
 * Self-healing: if the install trigger ever failed to record the date, the first
 * caller stamps today. */

import { redis } from '@devvit/web/server';
import type { DateKey } from '../../shared/dates';
import { daysBetween } from '../../shared/dates';
import { keys } from './keys';

export async function getInstallDay(today: DateKey): Promise<DateKey> {
  const stored = await redis.hGet(keys.config, 'installedDay');
  if (stored) return stored as DateKey;
  await redis.hSet(keys.config, { installedDay: today });
  return today;
}

/** 1-based day number on this street's calendar (clamped — gifts crafted "before
 * day 1" can't exist, but clock skew shouldn't produce day 0). */
export async function dayNumberFor(day: DateKey, today: DateKey): Promise<number> {
  const installDay = await getInstallDay(today);
  return Math.max(1, daysBetween(installDay, day) + 1);
}
