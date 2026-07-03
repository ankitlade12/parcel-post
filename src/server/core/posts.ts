import { context, reddit, redis } from '@devvit/web/server';
import type { T3 } from '@devvit/web/shared';
import type { DateKey } from '../../shared/dates';
import { rotationFor } from '../../shared/rotation';
import { POST_OFFICE_NAME } from '../../shared/types';
import { dayNumberFor } from './day';
import { keys } from './keys';

const FALLBACK_TEXT =
  'Parcel is an interactive gift exchange. Open this post on new Reddit (web or app) to unwrap what a stranger sent you.';

const HOW_TO_PLAY = [
  '**How to play Parcel** — no instructions needed, but since you asked:',
  '',
  '1. Tap the parcel on the doormat and unwrap what a stranger made for you.',
  '2. React (and thank them — they really do see it).',
  '3. Gather today’s materials in the meadow, craft a little gift, and send it into the void.',
  '',
  'Come back tomorrow: a new parcel lands on your doormat, and you’ll see how yours was received. The best opens end up on the Gratitude Wall (💌 tab). Be kind — every gift here was made by a real person, on purpose.',
].join('\n');

/** The pinned hub post — the game's front door. Also leaves the how-to-play comment
 * and distinguishes it when the app account has mod rights (best-effort). */
export async function createHubPost(day: DateKey) {
  const rotation = rotationFor(day);
  const dayNumber = await dayNumberFor(day, day);
  const post = await reddit.submitCustomPost({
    subredditName: context.subredditName,
    title: '🎁 Parcel — a stranger left something on your doormat',
    entry: 'default',
    postData: {
      kind: 'hub',
      day: rotation.day,
      dayNumber,
      materials: rotation.materials.map((m) => m.id),
    },
    textFallback: { text: FALLBACK_TEXT },
  });
  await redis.hSet(keys.config, { hubPostId: post.id });

  try {
    const comment = await reddit.submitComment({ id: post.id, text: HOW_TO_PLAY });
    await comment.distinguish(true);
  } catch (error) {
    console.error('how-to-play comment failed (non-fatal):', error);
  }

  return post;
}

/** One community post per day: feed presence + a fresh entry point. */
export async function createDailyPost(day: DateKey) {
  const rotation = rotationFor(day);
  const dayNumber = await dayNumberFor(day, day);
  const names = rotation.materials.map((m) => `${m.emoji} ${m.name.toLowerCase()}`);
  const title = `📮 Parcel Post — Day ${dayNumber}: ${names.slice(0, 2).join(' & ')} in the meadow today`;
  return await reddit.submitCustomPost({
    subredditName: context.subredditName,
    title,
    entry: 'default',
    postData: {
      kind: 'daily',
      day: rotation.day,
      dayNumber,
      materials: rotation.materials.map((m) => m.id),
    },
    textFallback: { text: FALLBACK_TEXT },
  });
}

/** Mirror a wall share onto the hub post as a comment, so the post itself reads as a
 * living thread. Consent-gated upstream (receiver shared + sender allowed the wall);
 * strictly best-effort. */
export async function commentGiftOpened(
  senderName: string,
  fromPostOffice: boolean,
  reactionEmoji: string,
  reactionLabel: string,
  note: string | undefined,
  receiverName: string
): Promise<void> {
  try {
    const hubPostId = await redis.hGet(keys.config, 'hubPostId');
    if (!hubPostId) return;
    const from = fromPostOffice ? POST_OFFICE_NAME : `u/${senderName}`;
    const quote = note ? ` — “${note.slice(0, 140)}”` : '';
    const text = `🎁 u/${receiverName} opened a parcel from ${from}: ${reactionEmoji} *${reactionLabel}*${quote}`;
    await reddit.submitComment({ id: hubPostId as T3, text });
  } catch (error) {
    console.error('gratitude comment failed (non-fatal):', error);
  }
}

export async function isDailyPostEnabled(): Promise<boolean> {
  const flag = await redis.hGet(keys.config, 'dailyPosts');
  return flag !== 'off';
}

export async function toggleDailyPosts(): Promise<boolean> {
  const enabled = await isDailyPostEnabled();
  await redis.hSet(keys.config, { dailyPosts: enabled ? 'off' : 'on' });
  return !enabled;
}
