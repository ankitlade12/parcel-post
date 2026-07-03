import { Hono } from 'hono';
import { context, redis, reddit } from '@devvit/web/server';
import {
  GATHER_LIMITS,
  RARITY_WEIGHT,
  REACTION_BY_ID,
  SENDS_PER_DAY,
  TRINKETS,
  TRINKET_BY_ID,
} from '../../shared/catalog';
import { dateKeyOf } from '../../shared/dates';
import { checkNote } from '../../shared/filter';
import { rngFor, pickWeighted } from '../../shared/rng';
import { rotationFor } from '../../shared/rotation';
import { advanceStreak } from '../../shared/streak';
import type {
  ApiError,
  GatherHaul,
  GatherRequest,
  GatherResponse,
  NotificationsRequest,
  NotificationsResponse,
  OpenRequest,
  OpenResponse,
  ReactRequest,
  ReactResponse,
  ReportRequest,
  ReportResponse,
  SendRequest,
  SendResponse,
  SentParcelSummary,
  ShelfResponse,
  StateResponse,
  WallResponse,
} from '../../shared/types';
import { keys } from './../core/keys';
import { dayNumberFor } from '../core/day';
import { updateAchievementFlair } from '../core/flair';
import {
  loadGift,
  newGiftId,
  saveGift,
  toOpenedGift,
  validateContents,
  type GiftRecord,
} from '../core/gifts';
import {
  deliveriesToday,
  ensureDoormat,
  enqueueGift,
  globalQueueDepth,
  loadDoormat,
  quarantineGift,
  toWrappedParcel,
} from '../core/matching';
import { notifyReaction, setNotificationOptIn } from '../core/notify';
import { commentGiftOpened } from '../core/posts';
import { sweepStaleMail } from '../core/stale';
import { getStreetInfo, isFestival, maybeScheduleFestival } from '../core/street';
import {
  accountAgeMs,
  loadUser,
  toProfile,
  updateUser,
  visitRecap,
  type UserRecord,
} from '../core/users';
import { addWallEntry, listWall, removeWallEntriesForGift } from '../core/wall';

export const api = new Hono();

const err = (code: ApiError['code'], message: string): ApiError => ({
  status: 'error',
  code,
  message,
});

type Session = { userId: string; username: string; user: UserRecord; today: string; now: number };

/** Resolve the caller. Every /api endpoint needs a logged-in redditor. */
async function session(): Promise<Session | null> {
  const userId = context.userId;
  if (!userId) return null;
  const username = (await reddit.getCurrentUsername()) ?? 'stranger';
  const now = Date.now();
  const today = dateKeyOf(now);
  const user = await loadUser(userId, username, today);
  return { userId, username, user, today, now };
}

async function loadGatherHaul(userId: string, today: string): Promise<GatherHaul | null> {
  const raw = await redis.hGetAll(keys.gather(userId, today));
  if (!raw || !raw.done) return null;
  const haul: GatherHaul = {
    materials: JSON.parse(raw.materials || '{}') as Record<string, number>,
    skipped: raw.skipped === '1',
  };
  if (raw.trinketId) haul.trinketId = raw.trinketId;
  return haul;
}

async function sendsToday(userId: string, today: string): Promise<number> {
  const raw = await redis.get(keys.sends(userId, today));
  return raw ? parseInt(raw, 10) || 0 : 0;
}

// ---------------------------------------------------------------------------

/** Queue depth beyond which finished players get a second daily parcel, so surplus
 * gifts don't go stale while eager players wish for more. */
const SURPLUS_QUEUE_DEPTH = 12;
const MAX_DELIVERIES_PER_DAY = 2;

api.get('/state', async (c) => {
  const s = await session();
  if (!s) return c.json(err('unauthenticated', 'Log in to Reddit to open your parcel.'), 401);

  const { userId, username, user, today, now } = s;
  const rotation = rotationFor(today);

  const bonusEligible = user.bonusPending;
  const priorDoormat = bonusEligible ? await loadDoormat(userId) : null;
  let doormat = await ensureDoormat(userId, username, today, now, { allowBonus: bonusEligible });
  // the bonus flag is only spent when a fresh parcel was actually delivered —
  // otherwise it survives to a later visit instead of vanishing silently
  const bonusDelivered = bonusEligible && doormat.giftId !== priorDoormat?.giftId;
  let bonusParcelWaiting = bonusDelivered && !doormat.opened;
  if (bonusDelivered) await updateUser(userId, { bonusPending: '0' });

  const [gathered, sends, playedBefore] = await Promise.all([
    loadGatherHaul(userId, today),
    sendsToday(userId, today),
    redis.get(`gatherPlayed:${userId}`),
  ]);

  // surplus draining: the queue is deep and this player finished today's loop
  if (!bonusParcelWaiting && doormat.opened && doormat.reactedWith && sends > 0) {
    const [depth, delivered] = await Promise.all([
      globalQueueDepth(),
      deliveriesToday(userId, today),
    ]);
    if (depth > SURPLUS_QUEUE_DEPTH && delivered < MAX_DELIVERIES_PER_DAY) {
      doormat = await ensureDoormat(userId, username, today, now, { allowBonus: true });
      bonusParcelWaiting = !doormat.opened;
    }
  }

  // trickle: give the Post Office a chance to open one piece of stale mail
  try {
    await sweepStaleMail(now, 1);
  } catch (error) {
    console.error('stale sweep (trickle) failed:', error);
  }

  const gift = await loadGift(doormat.giftId);
  if (!gift) return c.json(err('internal', 'The doormat lost its parcel. Refresh?'), 500);

  const [todayNumber, giftDayNumber, street] = await Promise.all([
    dayNumberFor(today, today),
    dayNumberFor(gift.day, today),
    getStreetInfo(today),
  ]);
  const recap = await visitRecap(userId, now, street.totalSent);

  const [unseenRaw, lastReactionRaw] = await redis.hMGet(keys.user(userId), [
    'unseenReactions',
    'lastReactionJson',
  ]);
  let freshReaction: StateResponse['freshReaction'] = null;
  const unseen = unseenRaw ? parseInt(unseenRaw, 10) || 0 : 0;
  if (unseen > 0 && lastReactionRaw) {
    try {
      const last = JSON.parse(lastReactionRaw) as { emoji: string; reactorName: string };
      freshReaction = { count: unseen, emoji: last.emoji, reactorName: last.reactorName };
    } catch {
      // corrupt marker — drop silently
    }
  }

  const response: StateResponse = {
    today: {
      day: rotation.day,
      dayNumber: todayNumber,
      materialIds: rotation.materials.map((m) => m.id),
      featuredWrapId: rotation.featuredWrap.id,
    },
    street,
    profile: toProfile(user),
    recap,
    freshReaction,
    doormat: {
      parcel: toWrappedParcel(gift, giftDayNumber),
      opened: doormat.opened,
      ...(doormat.opened ? { gift: toOpenedGift(gift, userId, giftDayNumber) } : {}),
      ...(doormat.reactedWith ? { reactedWith: doormat.reactedWith } : {}),
    },
    gathered,
    hasPlayedGatherBefore: playedBefore === '1',
    sendsToday: sends,
    sendsRemaining: Math.max(0, SENDS_PER_DAY - sends),
    firstSession: user.isNew,
    bonusParcelWaiting,
  };
  return c.json(response);
});

api.post('/open', async (c) => {
  const s = await session();
  if (!s) return c.json(err('unauthenticated', 'Log in to open parcels.'), 401);
  const body = await c.req.json<OpenRequest>().catch(() => null);
  if (!body?.giftId) return c.json(err('bad-request', 'Missing giftId.'), 400);

  const doormat = await loadDoormat(s.userId);
  if (!doormat || doormat.giftId !== body.giftId) {
    return c.json(err('not-found', 'That parcel is not on your doormat.'), 404);
  }
  const gift = await loadGift(body.giftId);
  if (!gift) return c.json(err('not-found', 'Parcel not found.'), 404);

  if (!doormat.opened) {
    gift.status = 'opened';
    gift.openedAt = s.now;
    await saveGift(gift);
    await redis.hSet(keys.doormat(s.userId), { opened: '1' });
    await updateUser(s.userId, { openedCount: s.user.openedCount + 1 });
    await redis.hIncrBy(keys.stats, 'opened', 1);
    if (gift.trinketId) {
      await redis.zAdd(keys.shelf(s.userId), { member: gift.trinketId, score: s.now });
    }
    // pen-pal badge: 3 gifts deep in one chain marks both participants
    if (gift.chainLen >= 2) {
      const becamePenpal = !s.user.penpalBadge;
      await updateUser(s.userId, { penpalBadge: '1' });
      if (gift.senderId) await updateUser(gift.senderId, { penpalBadge: '1' });
      if (becamePenpal) {
        await updateAchievementFlair(s.username, toProfile(s.user).tier, true);
      }
    }
  }
  const giftDayNumber = await dayNumberFor(gift.day, s.today);
  const response: OpenResponse = { gift: toOpenedGift(gift, s.userId, giftDayNumber) };
  return c.json(response);
});

api.post('/react', async (c) => {
  const s = await session();
  if (!s) return c.json(err('unauthenticated', 'Log in first.'), 401);
  const body = await c.req.json<ReactRequest>().catch(() => null);
  if (!body?.giftId || !body.emoji) return c.json(err('bad-request', 'Missing fields.'), 400);

  const reaction = REACTION_BY_ID.get(body.emoji);
  if (!reaction) return c.json(err('bad-request', 'Unknown reaction.'), 400);

  const doormat = await loadDoormat(s.userId);
  if (!doormat || doormat.giftId !== body.giftId || !doormat.opened) {
    return c.json(err('bad-request', 'Open the parcel before reacting.'), 400);
  }
  if (doormat.reactedWith) {
    const already: ReactResponse = { ok: true, sharedToWall: false };
    return c.json(already);
  }

  let note: string | undefined;
  if (body.note !== undefined && body.note.trim() !== '') {
    const verdict = checkNote(body.note);
    if (!verdict.ok) return c.json(err('filter-rejected', verdict.message), 400);
    note = verdict.cleaned;
  }

  const gift = await loadGift(body.giftId);
  if (!gift) return c.json(err('not-found', 'Parcel not found.'), 404);

  await redis.hSet(keys.reaction(gift.id), {
    emoji: reaction.id,
    note: note ?? '',
    reactorName: s.username,
    at: String(s.now),
  });
  await redis.hSet(keys.doormat(s.userId), { reactedWith: reaction.id });
  if (gift.senderId) {
    await redis.hIncrBy(keys.user(gift.senderId), 'unseenReactions', 1);
    await redis.hSet(keys.user(gift.senderId), {
      lastReactionJson: JSON.stringify({ emoji: reaction.id, reactorName: s.username }),
    });
  }

  let sharedToWall = false;
  if (body.shareToWall && gift.allowWall) {
    await addWallEntry(gift, reaction.id, note, s.username, s.now);
    await commentGiftOpened(
      gift.senderName,
      gift.senderId === '',
      reaction.emoji,
      reaction.label,
      note,
      s.username
    );
    sharedToWall = true;
  }
  await notifyReaction(gift.senderId, reaction.label, s.username);

  const response: ReactResponse = { ok: true, sharedToWall };
  return c.json(response);
});

api.post('/gather', async (c) => {
  const s = await session();
  if (!s) return c.json(err('unauthenticated', 'Log in first.'), 401);
  const body = await c.req.json<GatherRequest>().catch(() => null);
  if (!body || typeof body.caught !== 'object') {
    return c.json(err('bad-request', 'Missing gather results.'), 400);
  }

  const existing = await loadGatherHaul(s.userId, s.today);
  if (existing) return c.json({ haul: existing } satisfies GatherResponse);

  const rotation = rotationFor(s.today);
  const todayIds = new Set(rotation.materials.map((m) => m.id));

  // clamp the untrusted client haul against today's rotation and hard caps
  const materials: Record<string, number> = {};
  let total = 0;
  for (const id of todayIds) {
    const reported = body.skipped ? 3 : Math.floor(Number(body.caught[id]) || 0);
    const clamped = Math.max(0, Math.min(reported, GATHER_LIMITS.maxPerMaterial));
    const allowed = Math.min(clamped, GATHER_LIMITS.maxTotal - total);
    materials[id] = allowed;
    total += allowed;
  }

  // server-owned trinket roll: deterministic per player+day, better odds for playing
  // well — and better still on Festival Days
  const haul: GatherHaul = { materials, skipped: body.skipped === true };
  if (!body.skipped) {
    const score = Math.max(0, Math.min(1, Number(body.score) || 0));
    const festivalBonus = (await isFestival(s.today)) ? 0.3 : 0;
    const rng = rngFor(`trinket:${s.userId}:${s.today}`);
    if (rng() < Math.min(0.95, 0.35 + 0.45 * score + festivalBonus)) {
      haul.trinketId = pickWeighted(
        TRINKETS.map((t) => ({ value: t.id, weight: RARITY_WEIGHT[t.rarity] })),
        rng
      );
    }
    await redis.set(`gatherPlayed:${s.userId}`, '1');
  }

  await redis.hSet(keys.gather(s.userId, s.today), {
    done: '1',
    materials: JSON.stringify(haul.materials),
    trinketId: haul.trinketId ?? '',
    skipped: haul.skipped ? '1' : '0',
    trinketUsed: '',
  });
  await redis.expire(keys.gather(s.userId, s.today), 60 * 60 * 48);

  return c.json({ haul } satisfies GatherResponse);
});

api.post('/send', async (c) => {
  const s = await session();
  if (!s) return c.json(err('unauthenticated', 'Log in first.'), 401);
  const body = await c.req.json<SendRequest>().catch(() => null);
  if (!body?.contents) return c.json(err('bad-request', 'Missing gift contents.'), 400);

  const sends = await sendsToday(s.userId, s.today);
  if (sends >= SENDS_PER_DAY) {
    return c.json(
      err('limit-reached', 'The mailbox is full for today — come back tomorrow.'),
      429
    );
  }

  const profile = toProfile(s.user);
  const validated = validateContents(body.contents, profile.tier);
  if (!validated.ok) return c.json(err('bad-request', validated.message), 400);
  const contents = validated.contents;

  // brand-new accounts ship classic parcels only — free text unlocks after a day
  if (contents.doodle !== undefined || (contents.note !== undefined && contents.note.trim() !== '')) {
    const age = await accountAgeMs(s.userId, s.now);
    if (age < 24 * 60 * 60 * 1000) {
      return c.json(
        err(
          'new-account',
          'Fresh accounts send classic parcels on day one — doodles and notes unlock after 24 hours. Your wrapping still says plenty.'
        ),
        403
      );
    }
  }

  // note passes the filter or the parcel doesn't ship
  if (contents.note !== undefined && contents.note.trim() !== '') {
    const verdict = checkNote(contents.note);
    if (!verdict.ok) return c.json(err('filter-rejected', verdict.message), 400);
    contents.note = verdict.cleaned;
  } else {
    delete contents.note;
  }

  // a trinket must actually be in today's haul, unused
  if (contents.trinketId) {
    const gatherKey = keys.gather(s.userId, s.today);
    const [haulTrinket, used] = await Promise.all([
      redis.hGet(gatherKey, 'trinketId'),
      redis.hGet(gatherKey, 'trinketUsed'),
    ]);
    if (haulTrinket !== contents.trinketId || used === '1') {
      return c.json(err('bad-request', 'That trinket is not in today’s basket.'), 400);
    }
    await redis.hSet(gatherKey, { trinketUsed: '1' });
  }

  // pen-pal reply routing
  let directToUserId: string | undefined;
  let chainLen = 0;
  let parent: GiftRecord | null = null;
  if (body.replyToGiftId) {
    parent = await loadGift(body.replyToGiftId);
    if (!parent || parent.receiverId !== s.userId) {
      return c.json(err('bad-request', 'You can only reply to a parcel you received.'), 400);
    }
    if (parent.replied || !parent.senderId || parent.senderId === s.userId) {
      return c.json(err('bad-request', 'That exchange already has a reply on the way.'), 400);
    }
    directToUserId = parent.senderId;
    chainLen = parent.chainLen + 1;
  }

  const rotation = rotationFor(s.today);
  const gift: GiftRecord = {
    id: newGiftId(),
    senderId: s.userId,
    senderName: s.username,
    box: contents.box,
    wrap: contents.wrap,
    ribbon: contents.ribbon,
    trinketId: contents.trinketId ?? '',
    doodle: contents.doodle ?? '',
    note: contents.note ?? '',
    day: s.today,
    materials: rotation.materials.map((m) => m.id),
    createdAt: s.now,
    status: 'queued',
    allowWall: body.allowWall !== false,
    receiverId: '',
    receiverName: '',
    openedAt: 0,
    replyToGiftId: body.replyToGiftId ?? '',
    chainLen,
    replied: false,
  };
  await saveGift(gift);

  if (parent) {
    parent.replied = true;
    await saveGift(parent);
  }

  // strikes >= 2: the sender still sees success; the gift waits in review
  if (s.user.strikes >= 2) {
    await quarantineGift(gift, s.now);
  } else {
    await enqueueGift(gift, s.now, directToUserId);
  }

  await redis.zAdd(keys.outbox(s.userId), { member: gift.id, score: s.now });
  await redis.incrBy(keys.sends(s.userId, s.today), 1);
  await redis.expire(keys.sends(s.userId, s.today), 60 * 60 * 48);
  const streetTotal = await redis.hIncrBy(keys.stats, 'sent', 1);
  await maybeScheduleFestival(streetTotal, s.today);

  const advanced = advanceStreak(
    { streak: s.user.streak, bestStreak: s.user.bestStreak, lastSendDay: s.user.lastSendDay },
    s.today
  );
  const firstEverSend = s.user.sentCount === 0;
  await updateUser(s.userId, {
    streak: advanced.streak,
    bestStreak: advanced.bestStreak,
    lastSendDay: s.today,
    sentCount: s.user.sentCount + 1,
    // sending proves presence — stamp the visit so your own parcel never shows up
    // in your next "while you were away" recap
    lastVisitAt: s.now,
    lastVisitSeen: streetTotal,
    ...(firstEverSend ? { bonusPending: '1' } : {}),
  });
  const becamePenpal = chainLen >= 2 && !s.user.penpalBadge;
  if (chainLen >= 2) {
    await updateUser(s.userId, { penpalBadge: '1' });
    if (directToUserId) await updateUser(directToUserId, { penpalBadge: '1' });
  }

  // achievements become subreddit flair (best-effort, only when something changed)
  if (advanced.newUnlocks.length > 0 || becamePenpal) {
    await updateAchievementFlair(
      s.username,
      advanced.tier,
      s.user.penpalBadge || becamePenpal
    );
  }

  const response: SendResponse = {
    ok: true,
    streak: advanced.streak,
    bestStreak: advanced.bestStreak,
    tier: advanced.tier,
    newUnlocks: advanced.newUnlocks,
    sendsRemaining: Math.max(0, SENDS_PER_DAY - sends - 1),
    bonusParcel: firstEverSend,
  };
  return c.json(response);
});

api.post('/report', async (c) => {
  const s = await session();
  if (!s) return c.json(err('unauthenticated', 'Log in first.'), 401);
  const body = await c.req.json<ReportRequest>().catch(() => null);
  if (!body?.giftId || !body.reason) return c.json(err('bad-request', 'Missing fields.'), 400);

  const doormat = await loadDoormat(s.userId);
  if (!doormat || doormat.giftId !== body.giftId) {
    return c.json(err('bad-request', 'You can only report a parcel on your doormat.'), 400);
  }
  const gift = await loadGift(body.giftId);
  if (!gift) return c.json(err('not-found', 'Parcel not found.'), 404);

  gift.status = 'reported';
  await saveGift(gift);
  await removeWallEntriesForGift(gift.id);
  await redis.zAdd(keys.reports, {
    member: JSON.stringify({
      giftId: gift.id,
      senderId: gift.senderId,
      senderName: gift.senderName,
      reportedBy: s.username,
      reason: body.reason,
      at: s.now,
    }),
    score: s.now,
  });
  await redis.hIncrBy(keys.stats, 'reported', 1);
  if (gift.senderId) {
    await redis.hIncrBy(keys.user(gift.senderId), 'strikes', 1);
  }

  // hand the reporter a fresh parcel right away
  await redis.hSet(keys.doormat(s.userId), { giftId: '', day: '' });
  await ensureDoormat(s.userId, s.username, s.today, s.now + 1);

  const response: ReportResponse = { ok: true, replacementDelivered: true };
  return c.json(response);
});

api.get('/wall', async (c) => {
  const s = await session();
  if (!s) return c.json(err('unauthenticated', 'Log in first.'), 401);
  const [entries, sentRaw] = await Promise.all([listWall(), redis.hGet(keys.stats, 'sent')]);
  const response: WallResponse = {
    entries,
    totalGiftsSent: sentRaw ? parseInt(sentRaw, 10) || 0 : 0,
  };
  return c.json(response);
});

api.get('/shelf', async (c) => {
  const s = await session();
  if (!s) return c.json(err('unauthenticated', 'Log in first.'), 401);

  const [trinkets, outboxIds] = await Promise.all([
    redis.zRange(keys.shelf(s.userId), 0, -1),
    redis.zRange(keys.outbox(s.userId), 0, -1),
  ]);

  const newestFirst = [...outboxIds].sort((a, b) => b.score - a.score).slice(0, 20);
  const outbox: SentParcelSummary[] = [];
  for (const { member: giftId } of newestFirst) {
    const gift = await loadGift(giftId);
    if (!gift) continue;
    const summary: SentParcelSummary = {
      giftId: gift.id,
      contents: {
        box: gift.box,
        wrap: gift.wrap,
        ribbon: gift.ribbon,
        ...(gift.trinketId ? { trinketId: gift.trinketId } : {}),
        ...(gift.doodle ? { doodle: gift.doodle } : {}),
        ...(gift.note ? { note: gift.note } : {}),
      },
      day: gift.day,
      sentAt: gift.createdAt,
      status: gift.status,
      wasReply: gift.replyToGiftId !== '',
    };
    const reactionRaw = await redis.hGetAll(keys.reaction(gift.id));
    if (reactionRaw && reactionRaw.emoji) {
      summary.reaction = {
        emoji: reactionRaw.emoji,
        reactorName: reactionRaw.reactorName ?? 'a stranger',
        at: parseInt(reactionRaw.at ?? '0', 10) || 0,
        ...(reactionRaw.note ? { note: reactionRaw.note } : {}),
      };
    }
    outbox.push(summary);
  }

  // the shelf is where reactions live — viewing it marks them seen
  await redis.hSet(keys.user(s.userId), { unseenReactions: '0' });

  const response: ShelfResponse = {
    profile: toProfile(s.user),
    trinketIds: trinkets.map((t) => t.member).filter((id) => TRINKET_BY_ID.has(id)),
    outbox,
  };
  return c.json(response);
});

api.post('/notifications', async (c) => {
  const s = await session();
  if (!s) return c.json(err('unauthenticated', 'Log in first.'), 401);
  const body = await c.req.json<NotificationsRequest>().catch(() => null);
  if (!body || typeof body.optIn !== 'boolean') {
    return c.json(err('bad-request', 'Missing optIn.'), 400);
  }
  const optIn = await setNotificationOptIn(s.userId, body.optIn);
  return c.json({ ok: true, optIn } satisfies NotificationsResponse);
});
