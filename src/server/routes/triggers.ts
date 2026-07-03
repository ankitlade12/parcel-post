import { Hono } from 'hono';
import type { TriggerResponse } from '@devvit/web/shared';
import { redis } from '@devvit/web/server';
import { dateKeyOf } from '../../shared/dates';
import { keys } from '../core/keys';
import { createHubPost } from '../core/posts';
import { restockPostOffice } from '../core/seeds';

export const triggers = new Hono();

/** First install: put up the hub post and stock the Post Office so the very first
 * visitor already has a parcel waiting. */
triggers.post('/on-app-install', async (c) => {
  try {
    const now = Date.now();
    const today = dateKeyOf(now);
    await redis.hSet(keys.config, { installedDay: today, dailyPosts: 'on' });
    await restockPostOffice(today, 20, now);
    const post = await createHubPost(today);
    return c.json<TriggerResponse>(
      { status: 'success', message: `Parcel hub post created: ${post.id}` },
      200
    );
  } catch (error) {
    console.error('on-app-install failed:', error);
    return c.json<TriggerResponse>({ status: 'error', message: 'Install setup failed' }, 400);
  }
});
