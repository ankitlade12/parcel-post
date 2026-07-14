import { Hono } from 'hono';
import type {
  OnCommentDeleteRequest,
  OnPostDeleteRequest,
  TriggerResponse,
} from '@devvit/web/shared';
import { redis } from '@devvit/web/server';
import { dateKeyOf } from '../../shared/dates';
import { keys } from '../core/keys';
import { createHubPost } from '../core/posts';
import { restockPostOffice } from '../core/seeds';
import { listWall, removeWallEntriesForGift } from '../core/wall';

export const triggers = new Hono();

const describe = (error: unknown): string =>
  error instanceof Error ? `${error.name}: ${error.message}` : String(error);

const success = (message: string): TriggerResponse => ({ status: 'success', message });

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

/** A receiver can delete the Reddit comment created by their explicit Wall-share action.
 * Mirror that choice back into Parcel so deleted content never remains public in-app. */
triggers.post('/on-comment-delete', async (c) => {
  const event = await c.req.json<OnCommentDeleteRequest>().catch(() => null);
  if (!event?.commentId) return c.json(success('No comment id supplied; nothing to remove'), 200);

  const entries = await listWall();
  for (const entry of entries) {
    const reactionKey = keys.reaction(entry.id);
    const commentId = await redis.hGet(reactionKey, 'wallCommentId');
    if (commentId !== event.commentId) continue;
    await removeWallEntriesForGift(entry.id);
    await redis.hSet(reactionKey, { sharedToWall: '0', wallCommentId: '' });
  }

  return c.json(success('Deleted comment removed from Parcel public shares'), 200);
});

/** Deleting the hub post also deletes its comment thread. Remove every public mirror and
 * clear the stored post reference; private parcel/reaction history remains unaffected. */
triggers.post('/on-post-delete', async (c) => {
  const event = await c.req.json<OnPostDeleteRequest>().catch(() => null);
  if (!event?.postId) return c.json(success('No post id supplied; nothing to remove'), 200);

  const hubPostId = await redis.hGet(keys.config, 'hubPostId');
  if (hubPostId !== event.postId) {
    return c.json(success('Deleted post was not the Parcel hub'), 200);
  }

  const entries = await listWall();
  for (const entry of entries) {
    await removeWallEntriesForGift(entry.id);
    await redis.hSet(keys.reaction(entry.id), { sharedToWall: '0', wallCommentId: '' });
  }
  await redis.hSet(keys.config, { hubPostId: '' });

  return c.json(success('Deleted hub post and its public shares removed from Parcel'), 200);
});
