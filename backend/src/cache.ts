/**
 * In-memory TTL cache for public, data-wide responses (meta, insights, recovery, risk distributions, chains,
 * neighborhoods, violation categories). Concurrent misses share one query; failures are not cached.
 * Nothing user- or location-specific goes in here. Cleared when the admin route adds an inspection.
 */
export class TtlCache {
  private readonly entries = new Map<string, { expires: number; value: Promise<unknown> }>();

  constructor(private readonly ttlMs = 10 * 60 * 1000) {}

  get<T>(key: string, load: () => Promise<T>): Promise<T> {
    const now = Date.now();
    const hit = this.entries.get(key);
    if (hit && hit.expires > now) return hit.value as Promise<T>;
    const value = load();
    this.entries.set(key, { expires: now + this.ttlMs, value });
    value.catch(() => {
      if (this.entries.get(key)?.value === value) this.entries.delete(key);
    });
    return value;
  }

  /** Drops every entry, or only the keys starting with `prefix`. */
  clear(prefix?: string) {
    if (prefix === undefined) return this.entries.clear();
    for (const k of this.entries.keys()) if (k.startsWith(prefix)) this.entries.delete(k);
  }

  get size() {
    return this.entries.size;
  }
}
