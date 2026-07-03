import { describe, expect, it } from 'vitest';
import { addDays, agoPhrase, dayNumberOf, daysBetween, msOf } from './dates';

describe('dates', () => {
  it('adds days across month boundaries', () => {
    expect(addDays('2026-06-30', 1)).toBe('2026-07-01');
    expect(addDays('2026-07-01', -1)).toBe('2026-06-30');
  });

  it('counts whole days', () => {
    expect(daysBetween('2026-06-17', '2026-07-03')).toBe(16);
    expect(dayNumberOf('2026-06-17')).toBe(1);
  });

  it('phrases postmark ages warmly', () => {
    const now = msOf('2026-07-03') + 15 * 60 * 60 * 1000; // 3 pm UTC
    expect(agoPhrase(now - 10 * 60 * 1000, now)).toBe('just now');
    expect(agoPhrase(now - 3 * 60 * 60 * 1000, now)).toBe('a few hours ago');
    expect(agoPhrase(now - 8 * 60 * 60 * 1000, now)).toBe('earlier today');
    expect(agoPhrase(now - 20 * 60 * 60 * 1000, now)).toBe('yesterday');
    expect(agoPhrase(now - 3 * 24 * 60 * 60 * 1000, now)).toBe('3 days ago');
  });
});
