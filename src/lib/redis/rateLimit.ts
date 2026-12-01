import { NextRequest, NextResponse } from "next/server";
import { cache } from "@/lib/redis/client";

export function extractClientIp(req: NextRequest): string {
  const fwd = req.headers.get("x-forwarded-for");
  if (fwd) return fwd.split(",")[0].trim();
  return req.headers.get("x-real-ip") || "local";
}

export async function enforceResponseRateLimit(
  req: NextRequest,
  namespace: string,
  maxResponses: number,
  ttlSeconds: number
): Promise<{ limitedResponse: NextResponse | null; remaining: number; resetIn: number }> {
  const ip = extractClientIp(req);
  const key = `ratelimit:resp:${namespace}:${ip}`;
  const { count, ttlSeconds: resetIn } = await cache.incrementRateLimit(key, ttlSeconds);

  if (count > maxResponses) {
    return {
      remaining: 0,
      resetIn,
      limitedResponse: NextResponse.json(
        {
          error: `Rate limit exceeded. Maximum ${maxResponses} responses allowed per ${ttlSeconds}s. Retry in ${resetIn}s.`,
          retryAfterSeconds: resetIn,
        },
        {
          status: 429,
          headers: {
            "Retry-After": String(resetIn),
            "X-RateLimit-Limit": String(maxResponses),
            "X-RateLimit-Remaining": "0",
            "X-RateLimit-TTL": String(resetIn),
          },
        }
      ),
    };
  }

  return {
    limitedResponse: null,
    remaining: Math.max(0, maxResponses - count),
    resetIn,
  };
}
