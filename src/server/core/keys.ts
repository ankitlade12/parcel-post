/** Every Redis key the app touches, in one place. Devvit Redis is scoped per
 * installation, so keys don't need an app prefix. */

export const keys = {
  user: (userId: string) => `user:${userId}`,
  gift: (giftId: string) => `gift:${giftId}`,
  doormat: (userId: string) => `doormat:${userId}`,
  gather: (userId: string, day: string) => `gather:${userId}:${day}`,
  sends: (userId: string, day: string) => `sends:${userId}:${day}`,
  deliveries: (userId: string, day: string) => `deliveries:${userId}:${day}`,
  recent: (userId: string) => `recent:${userId}`,
  outbox: (userId: string) => `outbox:${userId}`,
  inbox: (userId: string) => `inbox:${userId}`,
  shelf: (userId: string) => `shelf:${userId}`,
  reaction: (giftId: string) => `reaction:${giftId}`,
  queueGlobal: 'queue:global',
  queueDirect: (userId: string) => `queue:direct:${userId}`,
  poStock: 'po:stock',
  reviewQueue: 'review:queue',
  wall: 'wall',
  reports: 'reports',
  stats: 'stats:global',
  config: 'config',
} as const;
