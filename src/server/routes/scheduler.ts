import { Hono } from 'hono';
import { redis } from '@devvit/web/server';
import { dateKeyOf } from '../../shared/dates';
import { keys } from '../core/keys';
import { createDailyPost, isDailyPostEnabled } from '../core/posts';
import { postOfficeStockCount, restockPostOffice } from '../core/seeds';

export const scheduler = new Hono();

const MIN_PO_STOCK = 10;
const WALL_CAP = 200;

/** Midnight UTC housekeeping. Rotation itself is date-derived and needs no job —
 * this task only handles community posts and stock. */
scheduler.post('/daily', async (c) => {
  const now = Date.now();
  const today = dateKeyOf(now);

  try {
    if (await isDailyPostEnabled()) {
      await createDailyPost(today);
    }
  } catch (error) {
    console.error('daily post failed (continuing):', error);
  }

  try {
    const stock = await postOfficeStockCount();
    if (stock < MIN_PO_STOCK) {
      await restockPostOffice(today, MIN_PO_STOCK - stock + 5, now);
    }
    await redis.zRemRangeByRank(keys.wall, 0, -(WALL_CAP + 1));
  } catch (error) {
    console.error('daily housekeeping failed:', error);
  }

  return c.json({ status: 'ok' });
});
