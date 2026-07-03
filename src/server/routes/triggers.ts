import { Hono } from 'hono';
import type { TriggerResponse } from '@devvit/web/shared';
import { redis } from '@devvit/web/server';
import { dateKeyOf } from '../../shared/dates';
import { keys } from '../core/keys';
import { createHubPost } from '../core/posts';
import { restockPostOffice } from '../core/seeds';

export const triggers = new Hono();

const describe = (error: unknown): string =>
  error instanceof Error ? `${error.name}: ${error.message}` : String(error);

/** First install: stock the Post Office and put up the hub post. Every step is
 * individually best-effort and the trigger ALWAYS reports success — a hiccup here
 * must never block installation (mods can create the post and restock from the
 * subreddit menu; state lazily self-heals). */
triggers.post('/on-app-install', async (c) => {
  const now = Date.now();
  const today = dateKeyOf(now);
  const problems: string[] = [];

  try {
    await redis.hSet(keys.config, { installedDay: today, dailyPosts: 'on' });
  } catch (error) {
    problems.push(`config: ${describe(error)}`);
  }

  try {
    await restockPostOffice(today, 20, now);
  } catch (error) {
    problems.push(`restock: ${describe(error)}`);
  }

  try {
    const post = await createHubPost(today);
    console.log(`Parcel hub post created: ${post.id}`);
  } catch (error) {
    problems.push(`hub post: ${describe(error)}`);
  }

  if (problems.length > 0) {
    console.error('on-app-install completed with issues:', problems.join(' | '));
  }
  return c.json<TriggerResponse>(
    {
      status: 'success',
      message:
        problems.length === 0
          ? 'Parcel installed: Post Office stocked, hub post up'
          : `Parcel installed with issues (recoverable via mod menu): ${problems.join(' | ')}`,
    },
    200
  );
});
