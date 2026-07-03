/** Push notifications — strictly best-effort. Every call is wrapped: if the platform
 * declines (permissions, quota, anything), the in-app mailbox is still the source of
 * truth and the game plays on. */

import { notifications, redis } from '@devvit/web/server';
import type { T2, T3 } from '@devvit/web/shared';
import { POST_OFFICE_NAME } from '../../shared/types';
import { keys } from './keys';

export async function setNotificationOptIn(userId: string, optIn: boolean): Promise<boolean> {
  try {
    if (optIn) await notifications.optInCurrentUser();
    else await notifications.optOutCurrentUser();
  } catch (error) {
    console.error('notifications opt-in/out failed (non-fatal):', error);
  }
  await redis.hSet(keys.user(userId), { notifOptIn: optIn ? '1' : '0' });
  return optIn;
}

/** "Your parcel was opened — they loved it." Deep-links back to the hub post. */
export async function notifyReaction(
  senderId: string,
  reactionLabel: string,
  reactorName: string
): Promise<void> {
  if (!senderId) return; // Post Office gifts have no one to notify
  try {
    const [optIn, hubPostId] = await Promise.all([
      redis.hGet(keys.user(senderId), 'notifOptIn'),
      redis.hGet(keys.config, 'hubPostId'),
    ]);
    if (optIn !== '1' || !hubPostId) return;
    const who = reactorName === POST_OFFICE_NAME ? 'The Post Office' : `u/${reactorName}`;
    await notifications.enqueue({
      title: '🎁 Your parcel landed!',
      body: `${who} opened it — ${reactionLabel}`,
      recipients: [
        {
          userId: senderId as T2,
          link: hubPostId as T3,
          data: {},
        },
      ],
    });
  } catch (error) {
    console.error('notifyReaction failed (non-fatal):', error);
  }
}
