/**
 * In-Memory Cache for Rate Limiting & Caching (3-User Scale)
 *
 * No external Redis required — uses globalThis Map with TTL.
 * Perfect for small-scale deployments (3-10 users).
 * Persists across hot reloads in development via globalThis.
 */

// Fixed-window in-memory cache (persisted on globalThis across route chunks)
class MemoryCache {
  private store = new Map<string, { value: any; expiresAt: number }>();

  async get<T>(key: string): Promise<T | null> {
    const item = this.store.get(key);
    if (!item) return null;
    if (Date.now() > item.expiresAt) {
      this.store.delete(key);
      return null;
    }
    return item.value as T;
  }

  async set(key: string, value: any, options?: { ex?: number }): Promise<void> {
    const ttlSeconds = options?.ex || 300;
    this.store.set(key, {
      value,
      expiresAt: Date.now() + ttlSeconds * 1000,
    });
  }

  async del(key: string): Promise<void> {
    this.store.delete(key);
  }

  async incrWithWindow(key: string, windowSeconds: number): Promise<{ count: number; ttlSeconds: number }> {
    const now = Date.now();
    const existing = this.store.get(key);

    if (!existing || now > existing.expiresAt) {
      const expiresAt = now + windowSeconds * 1000;
      this.store.set(key, { value: 1, expiresAt });
      return { count: 1, ttlSeconds: windowSeconds };
    }

    const nextCount = (Number(existing.value) || 0) + 1;
    this.store.set(key, { value: nextCount, expiresAt: existing.expiresAt });
    const remaining = Math.max(1, Math.ceil((existing.expiresAt - now) / 1000));
    return { count: nextCount, ttlSeconds: remaining };
  }

  async ttl(key: string): Promise<number> {
    const item = this.store.get(key);
    if (!item) return 0;
    const remaining = Math.ceil((item.expiresAt - Date.now()) / 1000);
    if (remaining <= 0) {
      this.store.delete(key);
      return 0;
    }
    return remaining;
  }

  async expire(key: string, ttlSeconds: number): Promise<void> {
    const item = this.store.get(key);
    if (item) {
      this.store.set(key, {
        value: item.value,
        expiresAt: Date.now() + ttlSeconds * 1000,
      });
    }
  }
}

// Persist cache across hot reloads in development
const globalForCache = globalThis as unknown as {
  __FINANCE_MEMORY_CACHE__?: MemoryCache;
};

const memoryCache = globalForCache.__FINANCE_MEMORY_CACHE__ ?? new MemoryCache();
globalForCache.__FINANCE_MEMORY_CACHE__ = memoryCache;

/**
 * Unified cache interface — in-memory only for 3-user scale
 *
 * Features:
 * - Rate limiting with TTL-based windows
 * - Caching with configurable TTL
 * - fetchOrSet pattern for cache-aside
 * - Zero external dependencies
 */
export const cache = {
  /** Returns the backend mode — always "memory" for this scale */
  async getBackendMode(): Promise<"memory"> {
    return "memory";
  },

  async get<T>(key: string): Promise<T | null> {
    return memoryCache.get<T>(key);
  },

  async set(key: string, value: any, ttlSeconds: number = 300): Promise<void> {
    await memoryCache.set(key, value, { ex: ttlSeconds });
  },

  async del(key: string): Promise<void> {
    await memoryCache.del(key);
  },

  async fetchOrSet<T>(key: string, fetchFn: () => Promise<T>, ttlSeconds: number = 300): Promise<T> {
    const cached = await this.get<T>(key);
    if (cached !== null && cached !== undefined) {
      return cached;
    }
    const freshData = await fetchFn();
    await this.set(key, freshData, ttlSeconds);
    return freshData;
  },

  async incrementRateLimit(
    key: string,
    windowSeconds: number = 900
  ): Promise<{ count: number; ttlSeconds: number }> {
    return memoryCache.incrWithWindow(key, windowSeconds);
  },

  async extendRateLimitTTL(key: string, newWindowSeconds: number): Promise<void> {
    await memoryCache.expire(key, newWindowSeconds);
  },

  async getRateLimitStatus(key: string): Promise<{ count: number; ttlSeconds: number }> {
    const val = await memoryCache.get<number>(key);
    const ttl = await memoryCache.ttl(key);
    return {
      count: typeof val === "number" ? val : Number(val) || 0,
      ttlSeconds: ttl,
    };
  },

  async getRateLimitCount(key: string): Promise<number> {
    const status = await this.getRateLimitStatus(key);
    return status.count;
  },
};