/** Pure streak arithmetic — kept out of the server so it can be unit-tested and so
 * the client can render optimistic previews with the same rules. */

import { STREAK_TIERS, tierForStreak } from './catalog';
import { addDays, type DateKey } from './dates';

export type StreakState = {
  streak: number;
  bestStreak: number;
  lastSendDay: DateKey | null;
};

export type StreakAdvance = {
  streak: number;
  bestStreak: number;
  tier: number;
  /** Labels of tiers newly crossed by this send (usually empty or one). */
  newUnlocks: string[];
};

/** Advance the streak for a send happening on `today`. Same-day repeat sends don't
 * extend a streak; a gap of exactly one day continues it; anything longer resets. */
export function advanceStreak(state: StreakState, today: DateKey): StreakAdvance {
  let streak: number;
  if (state.lastSendDay === today) {
    streak = Math.max(1, state.streak);
  } else if (state.lastSendDay !== null && addDays(state.lastSendDay, 1) === today) {
    streak = state.streak + 1;
  } else {
    streak = 1;
  }

  const bestBefore = Math.max(state.bestStreak, state.streak);
  const bestStreak = Math.max(bestBefore, streak);
  const tierBefore = tierForStreak(bestBefore);
  const tier = tierForStreak(bestStreak);
  const newUnlocks = STREAK_TIERS.filter((t) => t.tier > tierBefore && t.tier <= tier).map(
    (t) => t.label
  );

  return { streak, bestStreak, tier, newUnlocks };
}
