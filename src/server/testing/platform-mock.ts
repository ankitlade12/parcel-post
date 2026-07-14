/** In-memory stand-in for `@devvit/web/server`, faithful to the subset Parcel uses.
 * The e2e suite vi.mocks the platform module to this file, so the REAL routes,
 * matching, streaks, and moderation logic run unmodified against it. */

type ZMember = { member: string; score: number };

// ---------------------------------------------------------------------------
// test-controllable world state
// ---------------------------------------------------------------------------

export const world = {
  kv: new Map<string, string>(),
  hashes: new Map<string, Map<string, string>>(),
  zsets: new Map<string, ZMember[]>(),
  currentUserId: 't2_alice',
  currentUsername: 'alice',
  accountCreatedAt: new Map<string, number>(),
  submittedPosts: [] as { title: string; entry?: string; postData?: unknown }[],
  submittedComments: [] as { id: string; text: string; commentId: string; deleted?: boolean }[],
  flairs: [] as { username: string; text: string }[],
  pushes: [] as { title: string; body: string; userId: string }[],
  postCounter: 0,
};

export function resetWorld(): void {
  world.kv.clear();
  world.hashes.clear();
  world.zsets.clear();
  world.currentUserId = 't2_alice';
  world.currentUsername = 'alice';
  world.accountCreatedAt.clear();
  world.submittedPosts = [];
  world.submittedComments = [];
  world.flairs = [];
  world.pushes = [];
  world.postCounter = 0;
}

export function actAs(userId: string, username: string): void {
  world.currentUserId = userId;
  world.currentUsername = username;
}

// ---------------------------------------------------------------------------
// redis
// ---------------------------------------------------------------------------

const hash = (key: string): Map<string, string> => {
  let h = world.hashes.get(key);
  if (!h) {
    h = new Map();
    world.hashes.set(key, h);
  }
  return h;
};

const zset = (key: string): ZMember[] => {
  let z = world.zsets.get(key);
  if (!z) {
    z = [];
    world.zsets.set(key, z);
  }
  return z;
};

const zsort = (z: ZMember[]): void => {
  z.sort((a, b) => a.score - b.score || a.member.localeCompare(b.member));
};

/** Resolve possibly-negative inclusive rank bounds against length n. */
const bounds = (start: number, stop: number, n: number): [number, number] => {
  const lo = start < 0 ? Math.max(0, n + start) : start;
  const hi = stop < 0 ? n + stop : Math.min(stop, n - 1);
  return [lo, hi];
};

export const redis = {
  async get(key: string): Promise<string | undefined> {
    return world.kv.get(key);
  },
  async set(key: string, value: string): Promise<string> {
    world.kv.set(key, value);
    return 'OK';
  },
  async del(...keys: string[]): Promise<void> {
    for (const k of keys) {
      world.kv.delete(k);
      world.hashes.delete(k);
      world.zsets.delete(k);
    }
  },
  async incrBy(key: string, by: number): Promise<number> {
    const next = (parseInt(world.kv.get(key) ?? '0', 10) || 0) + by;
    world.kv.set(key, String(next));
    return next;
  },
  async expire(_key: string, _seconds: number): Promise<void> {},
  async hGet(key: string, field: string): Promise<string | undefined> {
    return hash(key).get(field);
  },
  async hMGet(key: string, fields: string[]): Promise<(string | null)[]> {
    return fields.map((f) => hash(key).get(f) ?? null);
  },
  async hSet(key: string, fieldValues: Record<string, string>): Promise<number> {
    const h = hash(key);
    for (const [f, v] of Object.entries(fieldValues)) h.set(f, v);
    return Object.keys(fieldValues).length;
  },
  async hGetAll(key: string): Promise<Record<string, string>> {
    return Object.fromEntries(hash(key));
  },
  async hDel(key: string, fields: string[]): Promise<number> {
    const h = hash(key);
    let removed = 0;
    for (const field of fields) {
      if (h.delete(field)) removed++;
    }
    return removed;
  },
  async hIncrBy(key: string, field: string, by: number): Promise<number> {
    const h = hash(key);
    const next = (parseInt(h.get(field) ?? '0', 10) || 0) + by;
    h.set(field, String(next));
    return next;
  },
  async zAdd(key: string, ...members: ZMember[]): Promise<number> {
    const z = zset(key);
    let added = 0;
    for (const m of members) {
      const existing = z.find((e) => e.member === m.member);
      if (existing) existing.score = m.score;
      else {
        z.push({ ...m });
        added++;
      }
    }
    zsort(z);
    return added;
  },
  async zRange(key: string, start: number, stop: number): Promise<ZMember[]> {
    const z = zset(key);
    const [lo, hi] = bounds(start, stop, z.length);
    if (lo > hi) return [];
    return z.slice(lo, hi + 1).map((m) => ({ ...m }));
  },
  async zRem(key: string, members: string[]): Promise<number> {
    const z = zset(key);
    let removed = 0;
    for (const m of members) {
      const idx = z.findIndex((e) => e.member === m);
      if (idx >= 0) {
        z.splice(idx, 1);
        removed++;
      }
    }
    return removed;
  },
  async zCard(key: string): Promise<number> {
    return zset(key).length;
  },
  async zScore(key: string, member: string): Promise<number | undefined> {
    return zset(key).find((e) => e.member === member)?.score;
  },
  async zRemRangeByRank(key: string, start: number, stop: number): Promise<number> {
    const z = zset(key);
    const [lo, hi] = bounds(start, stop, z.length);
    if (lo > hi) return 0;
    const removed = z.splice(lo, hi - lo + 1);
    return removed.length;
  },
};

// ---------------------------------------------------------------------------
// reddit / notifications / context
// ---------------------------------------------------------------------------

export const reddit = {
  async getCurrentUsername(): Promise<string | undefined> {
    return world.currentUsername;
  },
  async getCurrentUser(): Promise<{ createdAt: Date } | undefined> {
    const at = world.accountCreatedAt.get(world.currentUserId);
    // default: a comfortably old account
    return { createdAt: new Date(at ?? Date.now() - 400 * 24 * 60 * 60 * 1000) };
  },
  async submitCustomPost(opts: {
    title: string;
    entry?: string;
    postData?: unknown;
  }): Promise<{ id: string }> {
    world.submittedPosts.push(opts);
    world.postCounter++;
    return { id: `t3_mock${world.postCounter}` };
  },
  async submitComment(opts: { id: string; text: string }): Promise<{
    id: string;
    distinguish: (sticky?: boolean) => Promise<void>;
  }> {
    const commentId = `t1_mock${world.submittedComments.length + 1}`;
    world.submittedComments.push({ ...opts, commentId });
    return { id: commentId, distinguish: async () => {} };
  },
  async getCommentById(id: string): Promise<{ delete: () => Promise<void> }> {
    return {
      delete: async () => {
        const comment = world.submittedComments.find((c) => c.commentId === id);
        if (comment) comment.deleted = true;
      },
    };
  },
  async setUserFlair(opts: { username: string; text: string }): Promise<void> {
    world.flairs.push({ username: opts.username, text: opts.text });
  },
};

export const notifications = {
  async optInCurrentUser(): Promise<void> {},
  async optOutCurrentUser(): Promise<void> {},
  async enqueue(opts: {
    title: string;
    body: string;
    recipients: { userId: string }[];
  }): Promise<{ successCount: number; failureCount: number; errors: never[] }> {
    for (const r of opts.recipients) {
      world.pushes.push({ title: opts.title, body: opts.body, userId: r.userId });
    }
    return { successCount: opts.recipients.length, failureCount: 0, errors: [] };
  },
};

export const context = {
  get userId(): string | undefined {
    return world.currentUserId || undefined;
  },
  subredditName: 'PlayParcel',
  subredditId: 't5_mock',
  postId: 't3_mock1',
  appName: 'parcel-post',
};

// unused by routes, present for import-compat if anything pulls them in
export const createServer = (): never => {
  throw new Error('createServer is not available in tests');
};
export const getServerPort = (): number => 0;
