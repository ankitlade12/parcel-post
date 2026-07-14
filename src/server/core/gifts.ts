import { randomUUID } from 'node:crypto';
import { redis } from '@devvit/web/server';
import {
  BOX_BY_ID,
  MATERIAL_BY_ID,
  RIBBON_BY_ID,
  TRINKET_BY_ID,
  WRAP_BY_ID,
} from '../../shared/catalog';
import type { DateKey } from '../../shared/dates';
import { isValidDoodle } from '../../shared/doodle';
import type { GiftContents, OpenedGift, GiftStatus } from '../../shared/types';
import { POST_OFFICE_NAME } from '../../shared/types';
import { keys } from './keys';

export { POST_OFFICE_NAME };

export type GiftRecord = {
  id: string;
  senderId: string; // '' for Post Office
  senderName: string;
  box: string;
  wrap: string;
  ribbon: string;
  materialId: string;
  trinketId: string;
  doodle: string;
  note: string;
  day: DateKey;
  materials: string[];
  createdAt: number;
  status: GiftStatus;
  allowWall: boolean;
  receiverId: string;
  receiverName: string;
  openedAt: number;
  replyToGiftId: string;
  /** User id for a queued pen-pal delivery; empty for the global queue. */
  directToUserId: string;
  /** 0 = original send, 1 = first reply, ... */
  chainLen: number;
  replied: boolean;
};

export function newGiftId(): string {
  return `g_${randomUUID().replaceAll('-', '').slice(0, 20)}`;
}

/** Validates raw contents against the catalog and the sender's unlocked tier.
 * Returns a cleaned copy or an error string. */
export function validateContents(
  contents: GiftContents,
  tier: number
): { ok: true; contents: GiftContents } | { ok: false; message: string } {
  const box = BOX_BY_ID.get(contents.box);
  const wrap = WRAP_BY_ID.get(contents.wrap);
  const ribbon = RIBBON_BY_ID.get(contents.ribbon);
  if (!box || !wrap || !ribbon) return { ok: false, message: 'Unknown box, wrap, or ribbon.' };
  if (box.tier > tier || wrap.tier > tier || ribbon.tier > tier) {
    return { ok: false, message: 'That style is still locked — keep your streak going!' };
  }
  if (contents.trinketId !== undefined && !TRINKET_BY_ID.has(contents.trinketId)) {
    return { ok: false, message: 'Unknown trinket.' };
  }
  if (contents.materialId !== undefined && !MATERIAL_BY_ID.has(contents.materialId)) {
    return { ok: false, message: 'Unknown gathered material.' };
  }
  if (contents.doodle !== undefined && !isValidDoodle(contents.doodle)) {
    return { ok: false, message: 'That doodle did not survive the trip.' };
  }
  const cleaned: GiftContents = {
    box: box.id,
    wrap: wrap.id,
    ribbon: ribbon.id,
  };
  if (contents.trinketId !== undefined) cleaned.trinketId = contents.trinketId;
  if (contents.materialId !== undefined) cleaned.materialId = contents.materialId;
  if (contents.doodle !== undefined) cleaned.doodle = contents.doodle;
  if (contents.note !== undefined) cleaned.note = contents.note;
  return { ok: true, contents: cleaned };
}

export async function saveGift(gift: GiftRecord): Promise<void> {
  await redis.hSet(keys.gift(gift.id), {
    id: gift.id,
    senderId: gift.senderId,
    senderName: gift.senderName,
    box: gift.box,
    wrap: gift.wrap,
    ribbon: gift.ribbon,
    materialId: gift.materialId,
    trinketId: gift.trinketId,
    doodle: gift.doodle,
    note: gift.note,
    day: gift.day,
    materials: gift.materials.join(','),
    createdAt: String(gift.createdAt),
    status: gift.status,
    allowWall: gift.allowWall ? '1' : '0',
    receiverId: gift.receiverId,
    receiverName: gift.receiverName,
    openedAt: String(gift.openedAt),
    replyToGiftId: gift.replyToGiftId,
    directToUserId: gift.directToUserId,
    chainLen: String(gift.chainLen),
    replied: gift.replied ? '1' : '0',
  });
}

export async function loadGift(giftId: string): Promise<GiftRecord | null> {
  const raw = await redis.hGetAll(keys.gift(giftId));
  if (!raw || !raw.id) return null;
  return {
    id: raw.id,
    senderId: raw.senderId ?? '',
    senderName: raw.senderName ?? POST_OFFICE_NAME,
    box: raw.box ?? 'kraft',
    wrap: raw.wrap ?? 'plain-kraft',
    ribbon: raw.ribbon ?? 'twine',
    materialId: raw.materialId ?? '',
    trinketId: raw.trinketId ?? '',
    doodle: raw.doodle ?? '',
    note: raw.note ?? '',
    day: (raw.day ?? '2026-01-01') as DateKey,
    materials: raw.materials ? raw.materials.split(',').filter(Boolean) : [],
    createdAt: parseInt(raw.createdAt ?? '0', 10) || 0,
    status: (raw.status ?? 'queued') as GiftStatus,
    allowWall: raw.allowWall === '1',
    receiverId: raw.receiverId ?? '',
    receiverName: raw.receiverName ?? '',
    openedAt: parseInt(raw.openedAt ?? '0', 10) || 0,
    replyToGiftId: raw.replyToGiftId ?? '',
    directToUserId: raw.directToUserId ?? '',
    chainLen: parseInt(raw.chainLen ?? '0', 10) || 0,
    replied: raw.replied === '1',
  };
}

export function toOpenedGift(gift: GiftRecord, viewerId: string, dayNumber: number): OpenedGift {
  const fromPostOffice = gift.senderId === '';
  const opened: OpenedGift = {
    id: gift.id,
    box: gift.box,
    wrap: gift.wrap,
    ribbon: gift.ribbon,
    senderName: fromPostOffice ? POST_OFFICE_NAME : gift.senderName,
    fromPostOffice,
    day: gift.day,
    dayNumber,
    materials: gift.materials,
    createdAt: gift.createdAt,
    canReply: !fromPostOffice && !gift.replied && gift.senderId !== viewerId,
    wallAllowed: gift.allowWall,
  };
  if (gift.trinketId) opened.trinketId = gift.trinketId;
  if (gift.materialId) opened.materialId = gift.materialId;
  if (gift.doodle) opened.doodle = gift.doodle;
  if (gift.note) opened.note = gift.note;
  return opened;
}
