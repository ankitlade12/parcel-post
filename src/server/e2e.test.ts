/** End-to-end exercise of the real server: actual Hono routes and core logic running
 * against the in-memory platform mock, with multiple users across multiple days. */

import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('@devvit/web/server', async () => await import('./testing/platform-mock'));

import type {
  ApiError,
  GatherResponse,
  OpenResponse,
  ReactResponse,
  ReportResponse,
  SendResponse,
  ShelfResponse,
  StateResponse,
  WallResponse,
} from '../shared/types';
import { api } from './routes/api';
import { scheduler } from './routes/scheduler';
import { triggers } from './routes/triggers';
import { enqueueGift } from './core/matching';
import { loadGift, newGiftId, saveGift, type GiftRecord } from './core/gifts';
import { actAs, redis, resetWorld, world } from './testing/platform-mock';

const T0 = Date.parse('2026-07-10T09:00:00Z');
const HOUR = 60 * 60 * 1000;
const DAY = 24 * HOUR;

const GET = async <T>(path: string): Promise<{ status: number; body: T }> => {
  const res = await api.request(path);
  return { status: res.status, body: (await res.json()) as T };
};

const POST = async <T>(path: string, body?: unknown): Promise<{ status: number; body: T }> => {
  const res = await api.request(path, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body ?? {}),
  });
  return { status: res.status, body: (await res.json()) as T };
};

/** state → open → react → (skip) gather → send. The whole daily loop for one user. */
async function fullLoop(
  userId: string,
  username: string,
  opts: { note?: string; share?: boolean; replyTo?: string } = {}
): Promise<{ state: StateResponse; opened: OpenResponse; send: SendResponse }> {
  actAs(userId, username);
  const state = (await GET<StateResponse>('/state')).body;
  const giftId = state.doormat.parcel.giftId;
  const opened = (await POST<OpenResponse>('/open', { giftId })).body;
  await POST<ReactResponse>('/react', {
    giftId,
    emoji: 'loved',
  });
  if (opts.share) await POST('/wall/share', { giftId });
  await POST<GatherResponse>('/gather', {
    caught: {},
    skipped: true,
    score: 0,
    trinketCaught: false,
  });
  const send = (
    await POST<SendResponse>('/send', {
      contents: {
        box: 'kraft',
        wrap: state.today.featuredWrapId,
        ribbon: 'twine',
        ...(opts.note ? { note: opts.note } : {}),
      },
      allowWall: true,
      ...(opts.replyTo ? { replyToGiftId: opts.replyTo } : {}),
    })
  ).body;
  return { state, opened, send };
}

/** Put `count` queued stranger gifts straight into the global queue. */
async function seedGlobalQueue(count: number, now: number): Promise<void> {
  for (let i = 0; i < count; i++) {
    const gift: GiftRecord = {
      id: newGiftId(),
      senderId: `t2_stranger${i}`,
      senderName: `stranger${i}`,
      box: 'kraft',
      wrap: 'plain-kraft',
      ribbon: 'twine',
      materialId: 'pinecone',
      trinketId: '',
      doodle: '',
      note: '',
      day: '2026-07-10',
      materials: [],
      createdAt: now,
      status: 'queued',
      allowWall: true,
      receiverId: '',
      receiverName: '',
      openedAt: 0,
      replyToGiftId: '',
      directToUserId: '',
      chainLen: 0,
      replied: false,
    };
    await saveGift(gift);
    await enqueueGift(gift, now + i);
  }
}

beforeEach(() => {
  resetWorld();
  vi.useFakeTimers({ toFake: ['Date'] });
  vi.setSystemTime(T0);
});

afterEach(() => {
  vi.useRealTimers();
});

// ---------------------------------------------------------------------------

describe('first session', () => {
  it('always finds a parcel, closes the loop, and delivers the same-day bonus', async () => {
    actAs('t2_alice', 'alice');
    const s1 = (await GET<StateResponse>('/state')).body;
    expect(s1.firstSession).toBe(true);
    expect(s1.doormat.opened).toBe(false);
    expect(s1.doormat.parcel.fromPostOffice).toBe(true); // empty world → Post Office
    expect(s1.today.dayNumber).toBe(1); // install day is day 1
    expect(s1.doormat.parcel.postmarkDay).toBe(1);
    expect(s1.sendsRemaining).toBe(3);

    const opened = (
      await POST<OpenResponse>('/open', { giftId: s1.doormat.parcel.giftId })
    ).body;
    expect(opened.gift.senderName).toBe('the Post Office');
    expect(opened.gift.canReply).toBe(false);

    const react = (
      await POST<ReactResponse>('/react', {
        giftId: s1.doormat.parcel.giftId,
        emoji: 'loved',
        note: 'this made my morning',
      })
    ).body;
    expect(react.ok).toBe(true);
    const share = await POST<{ ok: true; sharedToWall: boolean }>('/wall/share', {
      giftId: s1.doormat.parcel.giftId,
    });
    expect(share.body.sharedToWall).toBe(true);

    const gather = (
      await POST<GatherResponse>('/gather', {
        caught: Object.fromEntries(s1.today.materialIds.map((id) => [id, 99])),
        skipped: false,
        score: 1,
        trinketCaught: true,
      })
    ).body;
    // clamped against per-material and total caps
    const total = Object.values(gather.haul.materials).reduce((a, b) => a + b, 0);
    expect(total).toBeLessThanOrEqual(40);
    for (const n of Object.values(gather.haul.materials)) expect(n).toBeLessThanOrEqual(15);
    expect(gather.haul.trinketId).toBeTruthy();
    const gatheredShelf = (await GET<ShelfResponse>('/shelf')).body;
    expect(gatheredShelf.trinketIds).toContain(gather.haul.trinketId);

    const send = (
      await POST<SendResponse>('/send', {
        contents: {
          box: 'kraft',
          wrap: s1.today.featuredWrapId,
          ribbon: 'twine',
          materialId: s1.today.materialIds[0],
        },
        allowWall: true,
      })
    ).body;
    expect(send.ok).toBe(true);
    expect(send.streak).toBe(1);
    expect(send.bonusParcel).toBe(true);

    // the bonus parcel is waiting on the next visit
    const s2 = (await GET<StateResponse>('/state')).body;
    expect(s2.bonusParcelWaiting).toBe(true);
    expect(s2.doormat.opened).toBe(false);
    expect(s2.doormat.parcel.giftId).not.toBe(s1.doormat.parcel.giftId);
    expect(s2.sendsRemaining).toBe(2);
  });

  it('replays state idempotently — same parcel, no accidental redelivery', async () => {
    actAs('t2_alice', 'alice');
    const a = (await GET<StateResponse>('/state')).body;
    const b = (await GET<StateResponse>('/state')).body;
    expect(b.doormat.parcel.giftId).toBe(a.doormat.parcel.giftId);
  });
});

describe('install trigger', () => {
  it('stocks the Post Office, posts the hub, pins how-to-play', async () => {
    const res = await triggers.request('/on-app-install', { method: 'POST' });
    expect(res.status).toBe(200);
    expect(world.submittedPosts).toHaveLength(1);
    expect(world.submittedPosts[0]!.title).toContain('Parcel');
    expect(world.submittedComments.length).toBeGreaterThanOrEqual(1);
    expect(await redis.zCard('po:stock')).toBe(20);
  });
});

describe('stranger exchange', () => {
  it('delivers a crafted gift to another player; reactions return instantly with push, comment, and outbox', async () => {
    await triggers.request('/on-app-install', { method: 'POST' }); // hub post for comments

    await fullLoop('t2_alice', 'alice', { note: 'happy thursday, stranger' });
    actAs('t2_alice', 'alice');
    await POST('/notifications', { optIn: true });

    // bob's doormat gets alice's gift, not a Post Office one
    actAs('t2_bob', 'bob');
    const sb = (await GET<StateResponse>('/state')).body;
    expect(sb.doormat.parcel.fromPostOffice).toBe(false);

    const opened = (
      await POST<OpenResponse>('/open', { giftId: sb.doormat.parcel.giftId })
    ).body;
    expect(opened.gift.senderName).toBe('alice');
    expect(opened.gift.note).toBe('happy thursday, stranger');
    expect(opened.gift.canReply).toBe(true);

    await POST<ReactResponse>('/react', {
      giftId: sb.doormat.parcel.giftId,
      emoji: 'touched',
      note: 'it really did help',
    });
    await POST('/wall/share', { giftId: sb.doormat.parcel.giftId });

    // push to alice + gratitude comment on the hub post
    expect(world.pushes.some((p) => p.userId === 't2_alice')).toBe(true);
    expect(world.submittedComments.some((c) => c.text.includes('u/bob'))).toBe(true);

    // alice's porch celebrates the payoff…
    actAs('t2_alice', 'alice');
    const sa = (await GET<StateResponse>('/state')).body;
    expect(sa.freshReaction).toEqual({ count: 1, emoji: 'touched', reactorName: 'bob' });

    // …and the shelf shows the details and marks it seen
    const shelf = (await GET<ShelfResponse>('/shelf')).body;
    expect(shelf.outbox[0]!.status).toBe('opened');
    expect(shelf.outbox[0]!.reaction?.emoji).toBe('touched');
    expect(shelf.outbox[0]!.reaction?.reactorName).toBe('bob');
    const saAfter = (await GET<StateResponse>('/state')).body;
    expect(saAfter.freshReaction).toBeNull();

    // and the wall shows both entries (alice's PO share + bob's share)
    const wall = (await GET<WallResponse>('/wall')).body;
    expect(wall.entries.length).toBeGreaterThanOrEqual(1);
  });
});

describe('public sharing consent', () => {
  it('keeps reactions private until separately shared, then removes wall and Reddit mirrors', async () => {
    await triggers.request('/on-app-install', { method: 'POST' });
    await fullLoop('t2_alice', 'alice', { note: 'a small hello' });

    actAs('t2_bob', 'bob');
    const state = (await GET<StateResponse>('/state')).body;
    const giftId = state.doormat.parcel.giftId;
    await POST('/open', { giftId });
    await POST('/react', { giftId, emoji: 'touched', note: 'thank you' });
    expect((await GET<WallResponse>('/wall')).body.entries.some((e) => e.id === giftId)).toBe(false);

    await POST('/wall/share', { giftId });
    expect((await GET<WallResponse>('/wall')).body.entries.some((e) => e.id === giftId)).toBe(true);
    expect((await GET<StateResponse>('/state')).body.doormat.sharedToWall).toBe(true);
    const mirror = world.submittedComments.find((comment) => comment.text.includes('u/bob'));
    expect(mirror).toBeTruthy();

    await POST('/wall/remove', { giftId });
    expect((await GET<WallResponse>('/wall')).body.entries.some((e) => e.id === giftId)).toBe(false);
    expect(mirror?.deleted).toBe(true);
  });

  it('lets any viewer report a wall entry and immediately actions it', async () => {
    await fullLoop('t2_alice', 'alice');
    actAs('t2_bob', 'bob');
    const state = (await GET<StateResponse>('/state')).body;
    const giftId = state.doormat.parcel.giftId;
    await POST('/open', { giftId });
    await POST('/react', { giftId, emoji: 'smile' });
    await POST('/wall/share', { giftId });

    actAs('t2_charlie', 'charlie');
    const report = await POST<{ ok: true }>('/wall/report', {
      giftId,
      reason: 'inappropriate',
    });
    expect(report.status).toBe(200);
    expect((await GET<WallResponse>('/wall')).body.entries.some((e) => e.id === giftId)).toBe(false);
    expect(await redis.hGet('user:t2_alice', 'strikes')).toBe('1');
  });
});

describe('privacy controls', () => {
  it('scrubs authored UGC and deletes profile history on request', async () => {
    const loop = await fullLoop('t2_alice', 'alice', { note: 'please erase me later' });
    actAs('t2_bob', 'bob');
    await GET<StateResponse>('/state');
    expect(await redis.hGet('recent:t2_bob', 't2_alice')).toBeTruthy();

    actAs('t2_alice', 'alice');
    const shelf = (await GET<ShelfResponse>('/shelf')).body;
    const giftId = shelf.outbox[0]!.giftId;
    expect((await loadGift(giftId))?.note).toBe('please erase me later');

    const deleted = await POST<{ ok: true }>('/data/delete');
    expect(deleted.status).toBe(200);
    expect(await redis.hGetAll('user:t2_alice')).toEqual({});
    expect((await loadGift(giftId))?.note).toBe('');
    expect((await loadGift(giftId))?.senderName).toBe('deleted redditor');
    expect(await redis.hGet('recent:t2_bob', 't2_alice')).toBeUndefined();
    expect(world.flairs.at(-1)).toEqual({ username: 'alice', text: '' });
    expect(loop.send.ok).toBe(true);
  });
});

describe('Reddit deletion triggers', () => {
  it('removes a public Wall mirror when its Reddit comment is deleted', async () => {
    await triggers.request('/on-app-install', { method: 'POST' });
    await fullLoop('t2_alice', 'alice', { share: false });
    actAs('t2_bob', 'bob');
    const state = (await GET<StateResponse>('/state')).body;
    const giftId = state.doormat.parcel.giftId;
    await POST('/open', { giftId });
    await POST('/react', { giftId, emoji: 'loved' });
    await POST('/wall/share', { giftId });
    const commentId = await redis.hGet(`reaction:${giftId}`, 'wallCommentId');
    expect(commentId).toBeTruthy();

    const response = await triggers.request('/on-comment-delete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'CommentDelete', commentId }),
    });
    expect(response.status).toBe(200);
    expect((await GET<WallResponse>('/wall')).body.entries.some((entry) => entry.id === giftId)).toBe(
      false
    );
    expect(await redis.hGet(`reaction:${giftId}`, 'sharedToWall')).toBe('0');
  });

  it('clears public mirrors and the reference when the hub post is deleted', async () => {
    await triggers.request('/on-app-install', { method: 'POST' });
    const hubPostId = await redis.hGet('config', 'hubPostId');
    expect(hubPostId).toBeTruthy();
    await fullLoop('t2_alice', 'alice', { share: true });
    expect((await GET<WallResponse>('/wall')).body.entries.length).toBeGreaterThan(0);

    const response = await triggers.request('/on-post-delete', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'PostDelete', postId: hubPostId }),
    });
    expect(response.status).toBe(200);
    expect((await GET<WallResponse>('/wall')).body.entries).toEqual([]);
    expect(await redis.hGet('config', 'hubPostId')).toBe('');
  });
});

describe('pen pals', () => {
  it('routes replies directly and grants the badge three gifts deep', async () => {
    const { send: _ } = await fullLoop('t2_alice', 'alice', { note: 'hello out there' });

    // bob receives, replies directly to alice
    actAs('t2_bob', 'bob');
    const sb = (await GET<StateResponse>('/state')).body;
    await POST('/open', { giftId: sb.doormat.parcel.giftId });
    await POST('/react', { giftId: sb.doormat.parcel.giftId, emoji: 'smile' });
    await POST('/gather', { caught: {}, skipped: true, score: 0 });
    const reply1 = (
      await POST<SendResponse>('/send', {
        contents: { box: 'kraft', wrap: sb.today.featuredWrapId, ribbon: 'twine' },
        allowWall: true,
        replyToGiftId: sb.doormat.parcel.giftId,
      })
    ).body;
    expect(reply1.ok).toBe(true);
    expect(await redis.zCard('queue:direct:t2_alice')).toBe(1);

    // next day: alice's doormat drains the direct queue first
    vi.setSystemTime(T0 + DAY);
    actAs('t2_alice', 'alice');
    const sa = (await GET<StateResponse>('/state')).body;
    const openedA = (await POST<OpenResponse>('/open', { giftId: sa.doormat.parcel.giftId })).body;
    expect(openedA.gift.senderName).toBe('bob');
    expect(openedA.gift.canReply).toBe(true);
    await POST('/react', { giftId: sa.doormat.parcel.giftId, emoji: 'thanks' });
    await POST('/gather', { caught: {}, skipped: true, score: 0 });
    const reply2 = (
      await POST<SendResponse>('/send', {
        contents: { box: 'kraft', wrap: sa.today.featuredWrapId, ribbon: 'twine' },
        allowWall: true,
        replyToGiftId: sa.doormat.parcel.giftId,
      })
    ).body;
    expect(reply2.ok).toBe(true);

    // chain is now 3 gifts deep — alice earned the badge at send time
    expect(world.flairs.some((f) => f.username === 'alice' && f.text.includes('Pen Pal'))).toBe(
      true
    );

    // day 3: bob opens the chainLen-2 gift and gets the badge too
    vi.setSystemTime(T0 + 2 * DAY);
    actAs('t2_bob', 'bob');
    const sb2 = (await GET<StateResponse>('/state')).body;
    await POST('/open', { giftId: sb2.doormat.parcel.giftId });
    const shelfB = (await GET<ShelfResponse>('/shelf')).body;
    expect(shelfB.profile.penpalBadge).toBe(true);
  });
});

describe('streaks', () => {
  it('grows daily, unlocks tiers with flair, and gates cosmetics until earned', async () => {
    for (let day = 0; day < 3; day++) {
      vi.setSystemTime(T0 + day * DAY);
      const { send } = await fullLoop('t2_alice', 'alice');
      expect(send.streak).toBe(day + 1);
    }
    expect(world.flairs.some((f) => f.text.includes('Twine & Buttons'))).toBe(true);

    // tier 1 unlocked → tier-1 wrap OK, tier-2 wrap still locked
    vi.setSystemTime(T0 + 3 * DAY);
    actAs('t2_alice', 'alice');
    const s = (await GET<StateResponse>('/state')).body;
    await POST('/open', { giftId: s.doormat.parcel.giftId });
    await POST('/gather', { caught: {}, skipped: true, score: 0 });
    const okTier1 = await POST<SendResponse>('/send', {
      contents: { box: 'kraft', wrap: 'twine-buttons', ribbon: 'twine' },
      allowWall: true,
    });
    expect(okTier1.status).toBe(200);
    const lockedTier2 = await POST<ApiError>('/send', {
      contents: { box: 'kraft', wrap: 'gilded', ribbon: 'twine' },
      allowWall: true,
    });
    expect(lockedTier2.status).toBe(400);
  });
});

describe('abuse rails', () => {
  it('rejects links, contact info, forged trinkets, over-cap sends, and fresh-account notes', async () => {
    actAs('t2_alice', 'alice');
    const s = (await GET<StateResponse>('/state')).body;
    await POST('/open', { giftId: s.doormat.parcel.giftId });
    await POST('/gather', { caught: {}, skipped: true, score: 0 });

    const linky = await POST<ApiError>('/send', {
      contents: { box: 'kraft', wrap: s.today.featuredWrapId, ribbon: 'twine', note: 'visit bit.ly/xyz' },
      allowWall: true,
    });
    expect(linky.status).toBe(400);
    expect(linky.body.code).toBe('filter-rejected');

    const forged = await POST<ApiError>('/send', {
      contents: { box: 'kraft', wrap: s.today.featuredWrapId, ribbon: 'twine', trinketId: 'moon-shard' },
      allowWall: true,
    });
    expect(forged.status).toBe(400);

    for (let i = 0; i < 3; i++) {
      const ok = await POST<SendResponse>('/send', {
        contents: { box: 'kraft', wrap: s.today.featuredWrapId, ribbon: 'twine' },
        allowWall: true,
      });
      expect(ok.status).toBe(200);
    }
    const overCap = await POST<ApiError>('/send', {
      contents: { box: 'kraft', wrap: s.today.featuredWrapId, ribbon: 'twine' },
      allowWall: true,
    });
    expect(overCap.status).toBe(429);

    // day-old account: wrapped parcels fine, free text gated
    world.accountCreatedAt.set('t2_newbie', T0 - 2 * HOUR);
    actAs('t2_newbie', 'newbie');
    const sn = (await GET<StateResponse>('/state')).body;
    await POST('/open', { giftId: sn.doormat.parcel.giftId });
    await POST('/gather', { caught: {}, skipped: true, score: 0 });
    const gatedNote = await POST<ApiError>('/send', {
      contents: { box: 'kraft', wrap: sn.today.featuredWrapId, ribbon: 'twine', note: 'hi!' },
      allowWall: true,
    });
    expect(gatedNote.status).toBe(403);
    expect(gatedNote.body.code).toBe('new-account');
    const plainOk = await POST<SendResponse>('/send', {
      contents: { box: 'kraft', wrap: sn.today.featuredWrapId, ribbon: 'twine' },
      allowWall: true,
    });
    expect(plainOk.status).toBe(200);
  });

  it('report: quarantine, strike, wall scrub, instant replacement; two strikes shadow-route', async () => {
    await triggers.request('/on-app-install', { method: 'POST' });
    await fullLoop('t2_alice', 'alice', { note: 'for you', share: false });

    actAs('t2_bob', 'bob');
    const sb = (await GET<StateResponse>('/state')).body;
    const reportedId = sb.doormat.parcel.giftId;
    await POST('/open', { giftId: reportedId });
    await POST('/react', { giftId: reportedId, emoji: 'loved' });
    await POST('/wall/share', { giftId: reportedId });
    expect((await GET<WallResponse>('/wall')).body.entries.some((e) => e.id === reportedId)).toBe(
      true
    );

    const report = (
      await POST<ReportResponse>('/report', { giftId: reportedId, reason: 'inappropriate' })
    ).body;
    expect(report.ok).toBe(true);
    expect(report.replacementDelivered).toBe(true);

    const after = (await GET<StateResponse>('/state')).body;
    expect(after.doormat.parcel.giftId).not.toBe(reportedId);
    expect((await GET<WallResponse>('/wall')).body.entries.some((e) => e.id === reportedId)).toBe(
      false
    );
    expect(await redis.hGet('user:t2_alice', 'strikes')).toBe('1');

    // second strike → alice's next send is quarantined, but she never knows
    await redis.hSet('user:t2_alice', { strikes: '2' });
    actAs('t2_alice', 'alice');
    const sa = (await GET<StateResponse>('/state')).body;
    await POST('/open', { giftId: sa.doormat.parcel.giftId });
    await POST('/gather', { caught: {}, skipped: true, score: 0 });
    const shadow = await POST<SendResponse>('/send', {
      contents: { box: 'kraft', wrap: sa.today.featuredWrapId, ribbon: 'twine' },
      allowWall: true,
    });
    expect(shadow.status).toBe(200);
    expect(await redis.zCard('review:queue')).toBe(1);
    expect(await redis.zCard('queue:global')).toBe(0);
  });
});

describe('flow balance', () => {
  it('stale mail: gifts unclaimed for 48h get opened by the Post Office, sender loop closes', async () => {
    await triggers.request('/on-app-install', { method: 'POST' });
    await fullLoop('t2_alice', 'alice', { note: 'take care of yourself' });
    actAs('t2_alice', 'alice');
    await POST('/notifications', { optIn: true });

    vi.setSystemTime(T0 + 49 * HOUR);
    const res = await scheduler.request('/daily', { method: 'POST' });
    expect(res.status).toBe(200);

    expect(await redis.zCard('queue:global')).toBe(0);
    actAs('t2_alice', 'alice');
    const shelf = (await GET<ShelfResponse>('/shelf')).body;
    expect(shelf.outbox[0]!.status).toBe('opened');
    expect(shelf.outbox[0]!.reaction?.reactorName).toBe('the Post Office');
    expect(world.pushes.some((p) => p.userId === 't2_alice')).toBe(true);
    // daily job also posted the community post
    expect(world.submittedPosts.some((p) => p.title.includes('Parcel Post — Day'))).toBe(true);
  });

  it('surplus: a deep queue grants a second parcel after finishing the loop, capped at two', async () => {
    await seedGlobalQueue(14, T0 - HOUR);
    await fullLoop('t2_alice', 'alice');

    const s2 = (await GET<StateResponse>('/state')).body;
    expect(s2.bonusParcelWaiting).toBe(true); // first-send bonus consumed one delivery
    await POST('/open', { giftId: s2.doormat.parcel.giftId });
    await POST('/react', { giftId: s2.doormat.parcel.giftId, emoji: 'loved' });

    // already at two deliveries today — the cap holds even with a deep queue
    const s3 = (await GET<StateResponse>('/state')).body;
    expect(s3.doormat.parcel.giftId).toBe(s2.doormat.parcel.giftId);

    // next day the surplus flows again
    vi.setSystemTime(T0 + DAY);
    const day2 = await fullLoop('t2_alice', 'alice');
    expect(day2.state.doormat.parcel.fromPostOffice).toBe(false); // strangers' gifts drain first
    const s4 = (await GET<StateResponse>('/state')).body;
    expect(s4.bonusParcelWaiting).toBe(true); // surplus second parcel
  });

  it('festival: crossing a street milestone lights up tomorrow', async () => {
    await redis.hSet('stats:global', { sent: '24' });
    await fullLoop('t2_alice', 'alice');
    expect(await redis.hGet('config', 'festival:2026-07-11')).toBe('1');

    vi.setSystemTime(T0 + DAY);
    actAs('t2_bob', 'bob');
    const s = (await GET<StateResponse>('/state')).body;
    expect(s.street.festivalToday).toBe(true);
    expect(s.street.totalSent).toBe(25);
  });
});

describe('living street', () => {
  it('recap greets a player who was away while parcels moved', async () => {
    await fullLoop('t2_alice', 'alice');

    vi.setSystemTime(T0 + 10 * HOUR);
    await fullLoop('t2_bob', 'bob'); // street total +1 while alice is away

    actAs('t2_alice', 'alice');
    const s = (await GET<StateResponse>('/state')).body;
    expect(s.recap).toEqual({ parcelsSince: 1 });
    // immediately after, the visit is stamped — no repeat recap
    const s2 = (await GET<StateResponse>('/state')).body;
    expect(s2.recap).toBeNull();
  });

  it('gather is once per day and replays the stored haul', async () => {
    actAs('t2_alice', 'alice');
    const s = (await GET<StateResponse>('/state')).body;
    const first = (
      await POST<GatherResponse>('/gather', {
        caught: { [s.today.materialIds[0]!]: 5 },
        skipped: false,
        score: 0.5,
      })
    ).body;
    const replay = (
      await POST<GatherResponse>('/gather', {
        caught: { [s.today.materialIds[0]!]: 15 },
        skipped: false,
        score: 1,
      })
    ).body;
    expect(replay.haul).toEqual(first.haul);
  });

  it('opening a parcel that is not on your doormat 404s', async () => {
    actAs('t2_alice', 'alice');
    await GET<StateResponse>('/state');
    const res = await POST<ApiError>('/open', { giftId: 'g_nope' });
    expect(res.status).toBe(404);
  });
});
