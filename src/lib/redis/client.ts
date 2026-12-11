/**
 * Unified Cache & Rate Limiting Client
 *
 * Uses Upstash Redis REST API when UPSTASH_REDIS_REST_URL & UPSTASH_REDIS_REST_TOKEN
 * are configured (recommended for multi-instance / Vercel serverless deployments),
 * and seamlessly falls back to an in-memory TTL Map for local / single-node setups.
 */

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

const globalForCache = globalThis as unknown as {
  __FINANCE_MEMORY_CACHE__?: MemoryCache;
};

const memoryCache = globalForCache.__FINANCE_MEMORY_CACHE__ ?? new MemoryCache();
globalForCache.__FINANCE_MEMORY_CACHE__ = memoryCache;

function getUpstashConfig(): { url: string; token: string } | null {
  const url = process.env.UPSTASH_REDIS_REST_URL?.trim();
  const token = process.env.UPSTASH_REDIS_REST_TOKEN?.trim();
  if (
    !url ||
    !token ||
    url.includes("your-upstash-redis") ||
    url.includes("your-redis-url") ||
    token.includes("your-upstash-redis") ||
    token.includes("your-redis-token")
  ) {
    return null;
  }
  return { url: url.replace(/\/+$/, ""), token };
}

async function upstashCommand(parts: (string | number)[]): Promise<any> {
  const cfg = getUpstashConfig();
  if (!cfg) return undefined;

  const res = await fetch(`${cfg.url}/pipeline`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${cfg.token}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify([parts]),
    signal: AbortSignal.timeout(2500),
  });

  if (!res.ok) {
    throw new Error(`Upstash REST error: ${res.status}`);
  }
  const data = await res.json();
  if (Array.isArray(data) && data[0]?.error) {
    throw new Error(String(data[0].error));
  }
  return Array.isArray(data) ? data[0]?.result : undefined;
}

export const cache = {
  /** Returns active backend mode ("upstash" or "memory") */
  async getBackendMode(): Promise<"upstash" | "memory"> {
    return getUpstashConfig() ? "upstash" : "memory";
  },

  async get<T>(key: string): Promise<T | null> {
    if (getUpstashConfig()) {
      try {
        const raw = await upstashCommand(["GET", key]);
        if (raw === null || raw === undefined) return null;
        if (typeof raw === "string") {
          try {
            return JSON.parse(raw) as T;
          } catch {
            return raw as unknown as T;
          }
        }
        return raw as T;
      } catch {
        // fallback to memoryCache
      }
    }
    return memoryCache.get<T>(key);
  },

  async set(key: string, value: any, ttlSeconds: number = 300): Promise<void> {
    if (getUpstashConfig()) {
      try {
        await upstashCommand(["SET", key, JSON.stringify(value), "EX", Math.max(1, Math.floor(ttlSeconds))]);
        return;
      } catch {
        // fallback to memoryCache
      }
    }
    await memoryCache.set(key, value, { ex: ttlSeconds });
  },

  async del(key: string): Promise<void> {
    if (getUpstashConfig()) {
      try {
        await upstashCommand(["DEL", key]);
        return;
      } catch {
        // fallback to memoryCache
      }
    }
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
    if (getUpstashConfig()) {
      try {
        const count = Number(await upstashCommand(["INCR", key])) || 1;
        let ttl = Number(await upstashCommand(["TTL", key]));
        if (count === 1 || ttl < 0) {
          await upstashCommand(["EXPIRE", key, windowSeconds]);
          ttl = windowSeconds;
        }
        return { count, ttlSeconds: Math.max(1, ttl) };
      } catch {
        // fallback to memoryCache
      }
    }
    return memoryCache.incrWithWindow(key, windowSeconds);
  },

  async extendRateLimitTTL(key: string, newWindowSeconds: number): Promise<void> {
    if (getUpstashConfig()) {
      try {
        await upstashCommand(["EXPIRE", key, newWindowSeconds]);
        return;
      } catch {
        // fallback
      }
    }
    await memoryCache.expire(key, newWindowSeconds);
  },

  async getRateLimitStatus(key: string): Promise<{ count: number; ttlSeconds: number }> {
    if (getUpstashConfig()) {
      try {
        const [rawCount, rawTtl] = await Promise.all([
          upstashCommand(["GET", key]),
          upstashCommand(["TTL", key]),
        ]);
        const count = Number(rawCount) || 0;
        const ttl = Number(rawTtl);
        return { count, ttlSeconds: ttl > 0 ? ttl : 0 };
      } catch {
        // fallback
      }
    }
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
