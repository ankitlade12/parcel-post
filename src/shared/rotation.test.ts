import { describe, expect, it } from 'vitest';
import { MATERIALS } from './catalog';
import { addDays } from './dates';
import { MATERIALS_PER_DAY, rotationFor } from './rotation';

describe('daily rotation', () => {
  it('is deterministic for a given date', () => {
    const a = rotationFor('2026-07-03');
    const b = rotationFor('2026-07-03');
    expect(a.materials.map((m) => m.id)).toEqual(b.materials.map((m) => m.id));
    expect(a.featuredWrap.id).toBe(b.featuredWrap.id);
  });

  it('picks the right number of distinct, real materials', () => {
    const { materials } = rotationFor('2026-07-09');
    expect(materials).toHaveLength(MATERIALS_PER_DAY);
    const ids = new Set(materials.map((m) => m.id));
    expect(ids.size).toBe(MATERIALS_PER_DAY);
    const known = new Set(MATERIALS.map((m) => m.id));
    for (const id of ids) expect(known.has(id)).toBe(true);
  });

  it('varies across days', () => {
    let day = '2026-06-17';
    const signatures = new Set<string>();
    for (let i = 0; i < 30; i++) {
      signatures.add(
        rotationFor(day)
          .materials.map((m) => m.id)
          .join(',')
      );
      day = addDays(day, 1);
    }
    // 30 consecutive days should produce plenty of distinct rotations
    expect(signatures.size).toBeGreaterThan(20);
  });

  it('always features a tier-0 wrap', () => {
    for (const day of ['2026-07-01', '2026-07-04', '2026-07-11']) {
      expect(rotationFor(day).featuredWrap.tier).toBe(0);
    }
  });
});
