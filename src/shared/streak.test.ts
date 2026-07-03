import { describe, expect, it } from 'vitest';
import { advanceStreak } from './streak';

describe('streaks', () => {
  it('starts at 1 on first send', () => {
    const r = advanceStreak({ streak: 0, bestStreak: 0, lastSendDay: null }, '2026-07-03');
    expect(r.streak).toBe(1);
    expect(r.bestStreak).toBe(1);
    expect(r.tier).toBe(0);
  });

  it('continues on consecutive days', () => {
    const r = advanceStreak({ streak: 2, bestStreak: 2, lastSendDay: '2026-07-02' }, '2026-07-03');
    expect(r.streak).toBe(3);
    expect(r.newUnlocks).toEqual(['Twine & Buttons set']);
  });

  it('does not double-count same-day sends', () => {
    const r = advanceStreak({ streak: 3, bestStreak: 3, lastSendDay: '2026-07-03' }, '2026-07-03');
    expect(r.streak).toBe(3);
    expect(r.newUnlocks).toEqual([]);
  });

  it('resets after a gap', () => {
    const r = advanceStreak({ streak: 9, bestStreak: 9, lastSendDay: '2026-06-28' }, '2026-07-03');
    expect(r.streak).toBe(1);
    expect(r.bestStreak).toBe(9);
  });

  it('keeps unlocked tiers after a reset (cosmetics are never taken away)', () => {
    const r = advanceStreak({ streak: 0, bestStreak: 14, lastSendDay: '2026-06-01' }, '2026-07-03');
    expect(r.tier).toBe(3);
  });

  it('unlocks tiers exactly at their thresholds', () => {
    const r7 = advanceStreak({ streak: 6, bestStreak: 6, lastSendDay: '2026-07-02' }, '2026-07-03');
    expect(r7.streak).toBe(7);
    expect(r7.newUnlocks).toEqual(['Gilded set']);
  });

  it('handles month boundaries', () => {
    const r = advanceStreak({ streak: 1, bestStreak: 1, lastSendDay: '2026-06-30' }, '2026-07-01');
    expect(r.streak).toBe(2);
  });
});
