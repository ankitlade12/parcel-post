import { context, reddit, redis } from '@devvit/web/server';
import type { DateKey } from '../../shared/dates';
import { rotationFor } from '../../shared/rotation';
import { keys } from './keys';

const FALLBACK_TEXT =
  'Parcel is an interactive gift exchange. Open this post on new Reddit (web or app) to unwrap what a stranger sent you.';

/** The pinned hub post — the game's front door. */
export async function createHubPost(day: DateKey) {
  const rotation = rotationFor(day);
  const post = await reddit.submitCustomPost({
    subredditName: context.subredditName,
    title: '🎁 Parcel — a stranger left something on your doormat',
    entry: 'default',
    postData: {
      kind: 'hub',
      day: rotation.day,
      dayNumber: rotation.dayNumber,
      materials: rotation.materials.map((m) => m.id),
    },
    textFallback: { text: FALLBACK_TEXT },
  });
  await redis.hSet(keys.config, { hubPostId: post.id });
  return post;
}

/** One community post per day: feed presence + a fresh entry point. */
export async function createDailyPost(day: DateKey) {
  const rotation = rotationFor(day);
  const names = rotation.materials.map((m) => `${m.emoji} ${m.name.toLowerCase()}`);
  const title = `📮 Parcel Post — Day ${rotation.dayNumber}: ${names.slice(0, 2).join(' & ')} in the meadow today`;
  return await reddit.submitCustomPost({
    subredditName: context.subredditName,
    title,
    entry: 'default',
    postData: {
      kind: 'daily',
      day: rotation.day,
      dayNumber: rotation.dayNumber,
      materials: rotation.materials.map((m) => m.id),
    },
    textFallback: { text: FALLBACK_TEXT },
  });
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
