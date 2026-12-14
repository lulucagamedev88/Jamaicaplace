const PUBLIC_CACHE_PREFIX = 'jam_public_cache_v1:';
const FORBIDDEN_PRIVATE_SEGMENTS = [
  'auth',
  'token',
  'session',
  'user',
  'account',
  'address',
  'order',
  'message',
  'chat',
  'notif',
  'private',
  'password',
  'secret',
];

interface PublicCacheEntry<T> {
  value: T;
  expiresAt: number;
}

const memoryCache = new Map<string, PublicCacheEntry<unknown>>();

function assertPublicCacheKey(key: string): void {
  const lower = key.toLowerCase();
  if (FORBIDDEN_PRIVATE_SEGMENTS.some((seg) => lower.includes(seg))) {
    throw new Error(`Refusing to cache sensitive key "${key}" in public cache.`);
  }
}

export function getPublicCache<T>(key: string): T | null {
  assertPublicCacheKey(key);
  const now = Date.now();
  const mem = memoryCache.get(key);
  if (mem) {
    if (mem.expiresAt > now) {
      return mem.value as T;
    }
    memoryCache.delete(key);
  }

  try {
    const raw = localStorage.getItem(PUBLIC_CACHE_PREFIX + key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as PublicCacheEntry<T>;
    if (!parsed || typeof parsed.expiresAt !== 'number' || parsed.expiresAt <= now) {
      localStorage.removeItem(PUBLIC_CACHE_PREFIX + key);
      return null;
    }
    memoryCache.set(key, parsed);
    return parsed.value;
  } catch {
    return null;
  }
}

export function setPublicCache<T>(key: string, value: T, ttlMs: number = 5 * 60 * 1000): void {
  assertPublicCacheKey(key);
  const entry: PublicCacheEntry<T> = {
    value,
    expiresAt: Date.now() + Math.max(1000, ttlMs),
  };
  memoryCache.set(key, entry);
  try {
    localStorage.setItem(PUBLIC_CACHE_PREFIX + key, JSON.stringify(entry));
  } catch {
    // Ignore quota errors on low-storage devices
  }
}

export async function fetchWithPublicCache<T>(
  key: string,
  fetcher: () => Promise<T>,
  ttlMs: number = 5 * 60 * 1000
): Promise<T> {
  const cached = getPublicCache<T>(key);
  if (cached !== null) {
    return cached;
  }
  const fresh = await fetcher();
  setPublicCache(key, fresh, ttlMs);
  return fresh;
}
