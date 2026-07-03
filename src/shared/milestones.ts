/** Street milestones — the community-wide progression. Every parcel anyone sends
 * counts toward the street total; crossing a milestone throws a Festival Day for
 * everyone tomorrow. Individual streaks make you come back; the street total makes
 * the *subreddit* feel like it's going somewhere together. */

export const STREET_MILESTONES: readonly number[] = [
  25, 75, 150, 300, 500, 1000, 2000, 5000, 10000,
];

/** The next milestone strictly above `total`, or null past the last one. */
export function nextMilestoneAfter(total: number): number | null {
  for (const m of STREET_MILESTONES) if (m > total) return m;
  return null;
}

/** The milestone crossed by going from `before` to `after`, or null. */
export function crossedMilestone(before: number, after: number): number | null {
  for (const m of STREET_MILESTONES) if (before < m && after >= m) return m;
  return null;
}
