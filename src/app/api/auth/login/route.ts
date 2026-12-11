import { NextRequest, NextResponse } from "next/server";
import { cache } from "@/lib/redis/client";
import { extractClientIp } from "@/lib/redis/rateLimit";
import { authenticateUserCredentials } from "@/lib/auth/password";
import { SESSION_COOKIE_NAME, signSessionToken } from "@/lib/auth/session";

// Policy 1: Restrict total responses/requests per minute using TTL (anti-flood / anti-bot)
const MAX_REQUESTS_PER_MINUTE = 10;
const BURST_WINDOW_TTL_SECONDS = 60;

// Policy 2: Lock out continuous failed login attempts using progressive TTL
const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_TTL_SECONDS = 15 * 60; // 15 minutes
const ESCALATED_THRESHOLD = 8;
const ESCALATED_LOCKOUT_TTL_SECONDS = 60 * 60; // 60 minutes

function formatDuration(seconds: number): string {
  if (seconds >= 60) {
    const mins = Math.ceil(seconds / 60);
    return `${mins} minute${mins === 1 ? "" : "s"}`;
  }
  return `${seconds} second${seconds === 1 ? "" : "s"}`;
}

function rateLimitedResponse(
  message: string,
  retryAfterSeconds: number,
  limit: number
) {
  return NextResponse.json(
    {
      error: message,
      retryAfterSeconds,
      attemptsRemaining: 0,
    },
    {
      status: 429,
      headers: {
        "Retry-After": String(retryAfterSeconds),
        "X-RateLimit-Limit": String(limit),
        "X-RateLimit-Remaining": "0",
        "X-RateLimit-Reset": String(Math.floor(Date.now() / 1000) + retryAfterSeconds),
      },
    }
  );
}

export async function POST(req: NextRequest) {
  const ip = extractClientIp(req);

  // 1. Burst Request / Response Throttle (10 responses per 60s TTL)
  const burstKey = `ratelimit:req:login:${ip}`;
  const burstStatus = await cache.incrementRateLimit(burstKey, BURST_WINDOW_TTL_SECONDS);
  if (burstStatus.count > MAX_REQUESTS_PER_MINUTE) {
    return rateLimitedResponse(
      `Too many login requests. Please wait ${formatDuration(burstStatus.ttlSeconds)} before trying again.`,
      burstStatus.ttlSeconds,
      MAX_REQUESTS_PER_MINUTE
    );
  }

  try {
    const body = await req.json();
    const { username, password, accountType } = body || {};

    if (
      typeof username !== "string" ||
      typeof password !== "string" ||
      !username.trim() ||
      password.length === 0
    ) {
      return NextResponse.json(
        { error: "Username and password are required strings." },
        { status: 400 }
      );
    }

    const normalizedUser = username.trim().toLowerCase();
    const mode: "individual" | "group_family" =
      accountType === "group_family" ? "group_family" : "individual";

    // 2. Check Failed Login Lockout (by IP and by Username)
    const ipFailKey = `ratelimit:fail:ip:${ip}`;
    const userFailKey = `ratelimit:fail:user:${normalizedUser}`;

    const [ipFail, userFail] = await Promise.all([
      cache.getRateLimitStatus(ipFailKey),
      cache.getRateLimitStatus(userFailKey),
    ]);

    const currentFails = Math.max(ipFail.count, userFail.count);
    const activeTTL = Math.max(ipFail.ttlSeconds, userFail.ttlSeconds);

    if (currentFails >= MAX_FAILED_ATTEMPTS && activeTTL > 0) {
      // Escalate TTL if attacker continues hammering while locked
      const nextIp = await cache.incrementRateLimit(ipFailKey, LOCKOUT_TTL_SECONDS);
      let effectiveTTL = Math.max(activeTTL, nextIp.ttlSeconds);

      if (nextIp.count >= ESCALATED_THRESHOLD) {
        await Promise.all([
          cache.extendRateLimitTTL(ipFailKey, ESCALATED_LOCKOUT_TTL_SECONDS),
          cache.extendRateLimitTTL(userFailKey, ESCALATED_LOCKOUT_TTL_SECONDS),
        ]);
        effectiveTTL = ESCALATED_LOCKOUT_TTL_SECONDS;
      }

      return rateLimitedResponse(
        `Account temporarily locked after repeated attempts. Try again in ${formatDuration(effectiveTTL)}.`,
        effectiveTTL,
        MAX_FAILED_ATTEMPTS
      );
    }

    // 3. Verify Credentials Server-Side
    const authResult = await authenticateUserCredentials(normalizedUser, password, mode);

    if (!authResult.ok || !authResult.principal) {
      if (authResult.statusCode === 503) {
        return NextResponse.json(
          { error: authResult.error },
          {
            status: 503,
            headers: {
              "X-RateLimit-Limit": String(MAX_REQUESTS_PER_MINUTE),
              "X-RateLimit-Remaining": String(Math.max(0, MAX_REQUESTS_PER_MINUTE - burstStatus.count)),
            },
          }
        );
      }

      const [nextIpFail, nextUserFail] = await Promise.all([
        cache.incrementRateLimit(ipFailKey, LOCKOUT_TTL_SECONDS),
        cache.incrementRateLimit(userFailKey, LOCKOUT_TTL_SECONDS),
      ]);

      const failsNow = Math.max(nextIpFail.count, nextUserFail.count);
      const ttlNow = Math.max(nextIpFail.ttlSeconds, nextUserFail.ttlSeconds);
      const remaining = Math.max(0, MAX_FAILED_ATTEMPTS - failsNow);

      if (remaining === 0) {
        return rateLimitedResponse(
          `Maximum failed attempts reached. Access locked for ${formatDuration(ttlNow)}.`,
          ttlNow,
          MAX_FAILED_ATTEMPTS
        );
      }

      return NextResponse.json(
        {
          error: `${authResult.error || "Invalid username or password."} (${remaining} attempt${remaining === 1 ? "" : "s"} left)`,
          attemptsRemaining: remaining,
        },
        {
          status: authResult.statusCode || 401,
          headers: {
            "X-RateLimit-Limit": String(MAX_FAILED_ATTEMPTS),
            "X-RateLimit-Remaining": String(remaining),
            "X-RateLimit-Reset": String(Math.floor(Date.now() / 1000) + ttlNow),
          },
        }
      );
    }

    // 4. Reset Failed-Attempt TTL Counters & Issue Signed HttpOnly Cookie
    await Promise.all([cache.del(ipFailKey), cache.del(userFailKey)]);

    const token = await signSessionToken({
      username: authResult.principal.username,
      displayName: authResult.principal.displayName,
      accountType: mode,
      allowedModes: authResult.principal.allowedModes,
    });

    if (!token) {
      return NextResponse.json(
        { error: "AUTH_SESSION_SECRET is missing on the server." },
        { status: 500 }
      );
    }

    const userProfile = {
      email: authResult.principal.username,
      displayName: authResult.principal.displayName,
      accountType: mode,
      avatarUrl: "/11.jpg",
      isLoggedIn: true,
    };

    const res = NextResponse.json({
      authenticated: true,
      user: userProfile,
    });

    const isHttps = req.nextUrl.protocol === "https:" || process.env.VERCEL === "1";

    res.cookies.set(SESSION_COOKIE_NAME, token, {
      httpOnly: true,
      sameSite: "lax",
      secure: isHttps,
      path: "/",
      maxAge: 60 * 60 * 24 * 7, // 7 days
    });

    return res;
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }
}
