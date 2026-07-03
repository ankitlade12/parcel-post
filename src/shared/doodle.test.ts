import { describe, expect, it } from 'vitest';
import {
  BLANK,
  DOODLE_CELLS,
  decodeDoodle,
  doodleHasInk,
  emptyDoodle,
  encodeDoodle,
  isValidDoodle,
} from './doodle';

describe('doodle codec', () => {
  it('round-trips an empty doodle', () => {
    const cells = emptyDoodle();
    expect(decodeDoodle(encodeDoodle(cells))).toEqual(cells);
  });

  it('round-trips a busy doodle', () => {
    const cells = emptyDoodle().map((_, i) => (i % 11 === 0 ? i % 8 : i % 3 === 0 ? BLANK : (i * 7) % 8));
    expect(decodeDoodle(encodeDoodle(cells))).toEqual(cells);
  });

  it('round-trips alternating pixels (worst case for RLE)', () => {
    const cells = emptyDoodle().map((_, i) => (i % 2 === 0 ? 0 : 7));
    const encoded = encodeDoodle(cells);
    expect(decodeDoodle(encoded)).toEqual(cells);
    // worst case must still fit comfortably in a redis hash field
    expect(encoded.length).toBeLessThanOrEqual(3 + DOODLE_CELLS * 2);
  });

  it('compresses solid runs well', () => {
    const cells = emptyDoodle().fill(3);
    expect(encodeDoodle(cells).length).toBeLessThan(80);
  });

  it('rejects wrong cell counts', () => {
    expect(() => encodeDoodle([0, 1, 2])).toThrow();
  });

  it('rejects out-of-palette values', () => {
    const cells = emptyDoodle();
    cells[5] = 9;
    expect(() => encodeDoodle(cells)).toThrow();
  });

  it('rejects malformed strings without throwing via isValidDoodle', () => {
    expect(isValidDoodle('nonsense')).toBe(false);
    expect(isValidDoodle('d1:')).toBe(false);
    expect(isValidDoodle('d1:.z')).toBe(false); // underflow
    expect(isValidDoodle(42)).toBe(false);
    expect(isValidDoodle(null)).toBe(false);
  });

  it('accepts a real encoded doodle via isValidDoodle', () => {
    expect(isValidDoodle(encodeDoodle(emptyDoodle()))).toBe(true);
  });

  it('detects ink', () => {
    const cells = emptyDoodle();
    expect(doodleHasInk(cells)).toBe(false);
    cells[100] = 2;
    expect(doodleHasInk(cells)).toBe(true);
  });
});
