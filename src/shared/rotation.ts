/** Daily rotation, computed purely from the date. If every scheduled job on the
 * platform silently died, materials would still rotate — the scheduler is only used
 * for community posts and housekeeping, never for correctness. */

import { MATERIALS, WRAPS, type Material, type Wrap } from './catalog';
import type { DateKey } from './dates';
import { dayNumberOf } from './dates';
import { rngFor, shuffle } from './rng';

export const MATERIALS_PER_DAY = 4;

export type DayRotation = {
  day: DateKey;
  dayNumber: number;
  /** Today's four gatherable materials. */
  materials: Material[];
  /** A tier-0 wrap featured today (crafted gifts using it get a “made with today's
   * paper” date stamp — every gift becomes a small time capsule). */
  featuredWrap: Wrap;
};

export function rotationFor(day: DateKey): DayRotation {
  const rng = rngFor(`rotation:${day}`);
  const materials = shuffle(MATERIALS, rng).slice(0, MATERIALS_PER_DAY);
  const starterWraps = WRAPS.filter((w) => w.tier === 0);
  const featuredWrap = starterWraps[Math.floor(rng() * starterWraps.length)]!;
  return { day, dayNumber: dayNumberOf(day), materials, featuredWrap };
}
