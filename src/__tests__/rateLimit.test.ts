import { describe, it, expect } from "vitest";
import { cache } from "@/lib/redis/client";

describe("In-Memory Cache & Rate Limiter", () => {
  it("stores, retrieves, and deletes cached keys", async () => {
    const key = `test:cache:${Date.now()}`;
    await cache.set(key, { hello: "world" }, 60);
    expect(await cache.get<{ hello: string }>(key)).toEqual({ hello: "world" });

    await cache.del(key);
    expect(await cache.get(key)).toBeNull();
  });

  it("tracks fixed-window rate limits and extends TTL", async () => {
    const key = `test:rl:${Date.now()}`;
    const first = await cache.incrementRateLimit(key, 60);
    const second = await cache.incrementRateLimit(key, 60);

    expect(first.count).toBe(1);
    expect(second.count).toBe(2);
    expect(second.ttlSeconds).toBeGreaterThan(0);

    await cache.extendRateLimitTTL(key, 120);
    const status = await cache.getRateLimitStatus(key);
    expect(status.count).toBe(2);
    expect(status.ttlSeconds).toBeGreaterThan(60);

    await cache.del(key);
  });
});
