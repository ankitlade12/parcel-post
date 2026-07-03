import { Hono } from 'hono';
import type { UiResponse } from '@devvit/web/shared';
import { context } from '@devvit/web/server';
import { dateKeyOf } from '../../shared/dates';
import { createHubPost, toggleDailyPosts } from '../core/posts';
import { restockPostOffice, postOfficeStockCount } from '../core/seeds';

export const menu = new Hono();

menu.post('/post-create', async (c) => {
  try {
    const post = await createHubPost(dateKeyOf(Date.now()));
    return c.json<UiResponse>(
      {
        navigateTo: `https://reddit.com/r/${context.subredditName}/comments/${post.id}`,
      },
      200
    );
  } catch (error) {
    console.error('post-create failed:', error);
    return c.json<UiResponse>({ showToast: 'Failed to create the Parcel post' }, 400);
  }
});

menu.post('/restock', async (c) => {
  try {
    const now = Date.now();
    const added = await restockPostOffice(dateKeyOf(now), 15, now);
    const stock = await postOfficeStockCount();
    return c.json<UiResponse>(
      { showToast: `Post Office restocked: +${added} parcels (${stock} in stock)` },
      200
    );
  } catch (error) {
    console.error('restock failed:', error);
    return c.json<UiResponse>({ showToast: 'Restock failed' }, 400);
  }
});

menu.post('/toggle-daily', async (c) => {
  try {
    const enabled = await toggleDailyPosts();
    return c.json<UiResponse>(
      { showToast: `Daily community posts are now ${enabled ? 'ON' : 'OFF'}` },
      200
    );
  } catch (error) {
    console.error('toggle-daily failed:', error);
    return c.json<UiResponse>({ showToast: 'Toggle failed' }, 400);
  }
});
