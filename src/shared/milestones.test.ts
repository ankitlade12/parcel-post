import { describe, expect, it } from 'vitest';
import { STREET_MILESTONES, crossedMilestone, nextMilestoneAfter } from './milestones';

describe('street milestones', () => {
  it('is strictly increasing', () => {
    for (let i = 1; i < STREET_MILESTONES.length; i++) {
      expect(STREET_MILESTONES[i]!).toBeGreaterThan(STREET_MILESTONES[i - 1]!);
    }
  });

  it('finds the next milestone', () => {
    expect(nextMilestoneAfter(0)).toBe(25);
    expect(nextMilestoneAfter(24)).toBe(25);
    expect(nextMilestoneAfter(25)).toBe(75);
    expect(nextMilestoneAfter(9999)).toBe(10000);
    expect(nextMilestoneAfter(10000)).toBeNull();
  });

  it('detects a crossing', () => {
    expect(crossedMilestone(24, 25)).toBe(25);
    expect(crossedMilestone(25, 26)).toBeNull();
    expect(crossedMilestone(70, 80)).toBe(75);
    expect(crossedMilestone(0, 30)).toBe(25); // first crossing wins
    expect(crossedMilestone(10000, 10001)).toBeNull();
  });
});
