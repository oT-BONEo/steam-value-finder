type CacheEntry<T> = {
  value: T;
  expiresAt: number;
};

const cache = new Map<string, CacheEntry<unknown>>();

function cleanup(): void {
  const now = Date.now();
  for (const [key, entry] of cache) {
    if (entry.expiresAt <= now) {
      cache.delete(key);
    }
  }
}

export function get<T>(key: string): T | undefined {
  cleanup();
  const entry = cache.get(key);
  if (!entry) return undefined;
  if (entry.expiresAt <= Date.now()) {
    cache.delete(key);
    return undefined;
  }
  return entry.value as T;
}

export function set<T>(key: string, value: T, ttlSeconds: number): void {
  cleanup();
  cache.set(key, {
    value,
    expiresAt: Date.now() + ttlSeconds * 1000,
  });
}

export function clear(): void {
  cache.clear();
}

export function cacheKey(prefix: string, ...parts: string[]): string {
  return `${prefix}:${parts.join(":").toLowerCase()}`;
}

export async function getCachedOrFetch<T>(
  prefix: string,
  key: string,
  ttlSeconds: number,
  fetcher: () => Promise<T>
): Promise<T> {
  const fullKey = cacheKey(prefix, key);
  const cached = get<T>(fullKey);

  if (cached !== undefined) {
    return cached;
  }

  const data = await fetcher();
  set(fullKey, data, ttlSeconds);
  return data;
}
