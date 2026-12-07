/**
 * Small in-memory sliding-window limiter. Per process only, which is fine for
 * a single app container; it exists to stop runaway clients, not attackers.
 */
export function createRateLimiter(options: { limit: number; windowMs: number }) {
  const hits = new Map<string, number[]>();
  return {
    /** Records a hit and returns false when the key is over its limit. */
    take(key: string, now = Date.now()): boolean {
      const since = now - options.windowMs;
      const recent = (hits.get(key) ?? []).filter((t) => t > since);
      if (recent.length >= options.limit) {
        hits.set(key, recent);
        return false;
      }
      recent.push(now);
      hits.set(key, recent);
      if (hits.size > 10_000) {
        for (const [k, times] of hits) if (times.every((t) => t <= since)) hits.delete(k);
      }
      return true;
    },
    reset() {
      hits.clear();
    },
  };
}
