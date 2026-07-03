/** All game days are UTC calendar days, so "today" is identical for every player and
 * every server instance. A date key looks like `2026-07-03`. */

export type DateKey = string;

const DAY_MS = 24 * 60 * 60 * 1000;

/** The game's epoch: day 1 of the Parcel calendar (hackathon submission window opens). */
export const PARCEL_EPOCH: DateKey = '2026-06-17';

export function dateKeyOf(ms: number): DateKey {
  return new Date(ms).toISOString().slice(0, 10);
}

export function msOf(key: DateKey): number {
  return Date.parse(`${key}T00:00:00.000Z`);
}

export function addDays(key: DateKey, days: number): DateKey {
  return dateKeyOf(msOf(key) + days * DAY_MS);
}

/** Whole days from `a` to `b` (positive when b is later). */
export function daysBetween(a: DateKey, b: DateKey): number {
  return Math.round((msOf(b) - msOf(a)) / DAY_MS);
}

/** 1-based day number on the Parcel calendar, for "Parcel Post — Day N" flavor. */
export function dayNumberOf(key: DateKey): number {
  return daysBetween(PARCEL_EPOCH, key) + 1;
}

export function isValidDateKey(key: string): boolean {
  return /^\d{4}-\d{2}-\d{2}$/.test(key) && !Number.isNaN(msOf(key));
}

/** Warm, bucketed "when" phrasing for postmarks — real mail says "yesterday", not
 * "2026-07-02T19:14:03Z". */
export function agoPhrase(thenMs: number, nowMs: number): string {
  const diff = Math.max(0, nowMs - thenMs);
  const hour = 60 * 60 * 1000;
  if (diff < hour) return 'just now';
  if (diff < 6 * hour) return 'a few hours ago';
  if (dateKeyOf(thenMs) === dateKeyOf(nowMs)) return 'earlier today';
  if (dateKeyOf(thenMs) === addDays(dateKeyOf(nowMs), -1)) return 'yesterday';
  const days = daysBetween(dateKeyOf(thenMs), dateKeyOf(nowMs));
  return `${days} days ago`;
}
