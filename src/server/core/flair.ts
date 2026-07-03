/** Streak and pen-pal achievements become subreddit user flair — progression that
 * lives in Reddit's own furniture, visible in every comment thread on the street.
 * Strictly best-effort: flair requires the app account to have flair powers, and a
 * missing permission must never break a send. */

import { context, reddit } from '@devvit/web/server';
import { STREAK_TIERS } from '../../shared/catalog';

const FLAIR_BG = '#f2cc8f';
const FLAIR_TEXT = 'dark';

export async function updateAchievementFlair(
  username: string,
  tier: number,
  penpalBadge: boolean
): Promise<void> {
  const parts: string[] = [];
  const tierLabel = STREAK_TIERS.find((t) => t.tier === tier)?.label;
  if (tierLabel) parts.push(`🔥 ${tierLabel}`);
  if (penpalBadge) parts.push('💌 Pen Pal');
  if (parts.length === 0) return;

  try {
    await reddit.setUserFlair({
      subredditName: context.subredditName,
      username,
      text: parts.join(' · ').slice(0, 60),
      backgroundColor: FLAIR_BG,
      textColor: FLAIR_TEXT,
    });
  } catch (error) {
    console.error('flair update failed (non-fatal):', error);
  }
}
