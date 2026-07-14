/** The Post Office: seeded starter gifts so a doormat is never empty — the cold-start
 * answer for judging week and for every future first-time player. Doodles are drawn
 * programmatically so seeds ship in code, not binary assets. */

import { redis } from '@devvit/web/server';
import type { DateKey } from '../../shared/dates';
import { BLANK, DOODLE_SIZE, emptyDoodle, encodeDoodle } from '../../shared/doodle';
import { rngFor, pick } from '../../shared/rng';
import { rotationFor } from '../../shared/rotation';
import { keys } from './keys';
import { newGiftId, saveGift, POST_OFFICE_NAME, type GiftRecord } from './gifts';

// --- tiny pixel-art toolkit -------------------------------------------------

type Grid = number[];

const px = (g: Grid, x: number, y: number, c: number): void => {
  if (x >= 0 && x < DOODLE_SIZE && y >= 0 && y < DOODLE_SIZE) g[y * DOODLE_SIZE + x] = c;
};

const disc = (g: Grid, cx: number, cy: number, r: number, c: number): void => {
  for (let y = -r; y <= r; y++)
    for (let x = -r; x <= r; x++) if (x * x + y * y <= r * r) px(g, cx + x, cy + y, c);
};

const ring = (g: Grid, cx: number, cy: number, r: number, c: number): void => {
  for (let a = 0; a < 64; a++) {
    const t = (a / 64) * Math.PI * 2;
    px(g, Math.round(cx + Math.cos(t) * r), Math.round(cy + Math.sin(t) * r), c);
  }
};

const heartDoodle = (): string => {
  const g = emptyDoodle();
  disc(g, 12, 12, 5, 2);
  disc(g, 20, 12, 5, 2);
  for (let y = 12; y < 27; y++) {
    const half = Math.max(0, 10 - (y - 12));
    for (let x = 16 - half; x <= 16 + half; x++) px(g, x, y, 2);
  }
  px(g, 11, 10, 7);
  px(g, 12, 9, 7);
  return encodeDoodle(g);
};

const starDoodle = (): string => {
  const g = emptyDoodle();
  disc(g, 16, 16, 3, 3);
  for (let i = 1; i <= 9; i++) {
    px(g, 16, 16 - 3 - i, 3);
    px(g, 16, 16 + 3 + i, 3);
    px(g, 16 - 3 - i, 16, 3);
    px(g, 16 + 3 + i, 16, 3);
  }
  for (let i = 1; i <= 5; i++) {
    px(g, 16 - 2 - i, 16 - 2 - i, 3);
    px(g, 16 + 2 + i, 16 - 2 - i, 3);
    px(g, 16 - 2 - i, 16 + 2 + i, 3);
    px(g, 16 + 2 + i, 16 + 2 + i, 3);
  }
  ring(g, 8, 7, 1, 7);
  ring(g, 25, 24, 1, 7);
  return encodeDoodle(g);
};

const sunDoodle = (): string => {
  const g = emptyDoodle();
  disc(g, 16, 16, 6, 3);
  ring(g, 16, 16, 8, 2);
  for (let a = 0; a < 12; a++) {
    const t = (a / 12) * Math.PI * 2;
    for (let r = 10; r <= 13; r++) {
      px(g, Math.round(16 + Math.cos(t) * r), Math.round(16 + Math.sin(t) * r), 3);
    }
  }
  return encodeDoodle(g);
};

const sproutDoodle = (): string => {
  const g = emptyDoodle();
  for (let y = 14; y < 26; y++) px(g, 16, y, 4);
  disc(g, 11, 12, 4, 4);
  disc(g, 21, 12, 4, 4);
  disc(g, 16, 27, 2, 1);
  for (let x = 10; x <= 22; x++) px(g, x, 28, 1);
  return encodeDoodle(g);
};

const rainbowDoodle = (): string => {
  const g = emptyDoodle();
  const colors = [2, 3, 4, 5];
  colors.forEach((c, i) => {
    const r = 13 - i * 2;
    for (let a = 0; a <= 32; a++) {
      const t = Math.PI + (a / 32) * Math.PI;
      px(g, Math.round(16 + Math.cos(t) * r), Math.round(24 + Math.sin(t) * r), c);
      px(g, Math.round(16 + Math.cos(t) * (r - 1)), Math.round(24 + Math.sin(t) * (r - 1)), c);
    }
  });
  disc(g, 4, 24, 2, 7);
  disc(g, 28, 24, 2, 7);
  return encodeDoodle(g);
};

const catDoodle = (): string => {
  const g = emptyDoodle();
  disc(g, 16, 18, 8, 1);
  // ears
  for (let i = 0; i < 5; i++) {
    for (let x = 9 + i; x <= 13 - i; x++) px(g, x, 9 + i, 1);
    for (let x = 19 + i; x <= 23 - i; x++) px(g, x, 9 + i, 1);
  }
  px(g, 13, 17, 0);
  px(g, 19, 17, 0);
  px(g, 16, 20, 2);
  px(g, 15, 21, 0);
  px(g, 17, 21, 0);
  // whiskers
  for (let x = 5; x <= 8; x++) px(g, x, 19, 0);
  for (let x = 24; x <= 27; x++) px(g, x, 19, 0);
  return encodeDoodle(g);
};

const mugDoodle = (): string => {
  const g = emptyDoodle();
  for (let y = 12; y <= 25; y++) for (let x = 9; x <= 20; x++) px(g, x, y, 5);
  for (let y = 14; y <= 20; y++) px(g, 23, y, 5);
  px(g, 22, 14, 5);
  px(g, 22, 20, 5);
  for (let x = 10; x <= 19; x++) px(g, x, 13, 7);
  // steam
  px(g, 12, 9, 6);
  px(g, 13, 8, 6);
  px(g, 16, 9, 6);
  px(g, 17, 8, 6);
  return encodeDoodle(g);
};

const moonDoodle = (): string => {
  const g = emptyDoodle();
  disc(g, 16, 16, 9, 3);
  // bite out of the moon
  for (let y = 0; y < DOODLE_SIZE; y++)
    for (let x = 0; x < DOODLE_SIZE; x++) {
      const dx = x - 20;
      const dy = y - 13;
      if (dx * dx + dy * dy <= 49) g[y * DOODLE_SIZE + x] = BLANK;
    }
  px(g, 25, 7, 7);
  px(g, 27, 22, 7);
  px(g, 6, 25, 7);
  return encodeDoodle(g);
};

const DOODLES: readonly (() => string)[] = [
  heartDoodle,
  starDoodle,
  sunDoodle,
  sproutDoodle,
  rainbowDoodle,
  catDoodle,
  mugDoodle,
  moonDoodle,
];

// --- seed content ------------------------------------------------------------

const SEED_NOTES: readonly string[] = [
  'Welcome to the street. The doormat is yours now — something lands on it every day.',
  'First parcels are on the house. The next one will be from a real neighbor.',
  'A small rule of this place: whatever you open, someone made on purpose.',
  'This one survived three sorting machines and a nosy pigeon to reach you.',
  'We wrapped this one slowly. Mondays deserve gentler mail.',
  'Someone once mailed us a thank-you note for a thank-you note. It never stopped.',
  'The stamp is imaginary. The sentiment is not.',
  'Open carefully — the confetti has nowhere else to be.',
  'For you: one small good thing. No reason. That is the whole idea.',
  'The Post Office keeps a shelf of unclaimed smiles. This is one of them.',
  'Rumor says a golden pinecone falls somewhere in the meadow today.',
  'Your neighbor two doors down sends their regards. They are shy.',
  'This parcel was weighed in grams of goodwill. It came in heavy.',
  'Keep it, regift the feeling, pass it on tomorrow.',
];

const SEED_TRINKETS: readonly string[] = [
  'tiny-acorn',
  'paper-crane',
  'pressed-flower',
  'lucky-button',
  'tiny-bell',
  'smooth-pebble',
  'clover-charm',
  'wax-seal',
];

const SEED_COMBOS: readonly { box: string; wrap: string; ribbon: string }[] = [
  { box: 'kraft', wrap: 'mint-stripe', ribbon: 'twine' },
  { box: 'hatbox', wrap: 'rose-dot', ribbon: 'red-satin' },
  { box: 'shoebox', wrap: 'sky-check', ribbon: 'blue-cotton' },
  { box: 'kraft', wrap: 'sage-leaf', ribbon: 'sage-band' },
  { box: 'hatbox', wrap: 'honey-wave', ribbon: 'twine' },
  { box: 'shoebox', wrap: 'plain-kraft', ribbon: 'red-satin' },
];

/** Deterministic for (day, n) so restocks are idempotent-ish in spirit; ids are unique. */
export function buildSeedGift(day: DateKey, n: number, now: number): GiftRecord {
  const rng = rngFor(`seed:${day}:${n}`);
  const combo = pick(SEED_COMBOS, rng);
  const note = pick(SEED_NOTES, rng);
  const doodle = pick(DOODLES, rng)();
  const withTrinket = rng() < 0.45;
  const rotation = rotationFor(day);
  return {
    id: newGiftId(),
    senderId: '',
    senderName: POST_OFFICE_NAME,
    box: combo.box,
    wrap: combo.wrap,
    ribbon: combo.ribbon,
    materialId: pick(rotation.materials, rng).id,
    trinketId: withTrinket ? pick(SEED_TRINKETS, rng) : '',
    doodle,
    note,
    day,
    materials: rotation.materials.map((m) => m.id),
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
}

export async function restockPostOffice(day: DateKey, count: number, now: number): Promise<number> {
  for (let n = 0; n < count; n++) {
    const gift = buildSeedGift(day, n, now + n);
    await saveGift(gift);
    await redis.zAdd(keys.poStock, { member: gift.id, score: now + n });
  }
  return count;
}

export async function postOfficeStockCount(): Promise<number> {
  return await redis.zCard(keys.poStock);
}
