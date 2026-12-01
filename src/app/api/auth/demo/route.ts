import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE_NAME, signSessionToken, SessionDemoMode } from "@/lib/auth/session";
import { enforceResponseRateLimit } from "@/lib/redis/rateLimit";

export async function POST(req: NextRequest) {
  const { limitedResponse } = await enforceResponseRateLimit(req, "demo", 15, 60);
  if (limitedResponse) return limitedResponse;

  if (
    process.env.DISABLE_DEMO === "true" ||
    process.env.NEXT_PUBLIC_ENABLE_DEMO === "false"
  ) {
    return NextResponse.json(
      { error: "Live Demo is disabled in this private deployment." },
      { status: 403 }
    );
  }

  let subMode: SessionDemoMode = "individual";
  try {
    const body = await req.json();
    if (body?.demoSubMode === "group_family") {
      subMode = "group_family";
    }
  } catch {
    // default to individual demo
  }

  const token = await signSessionToken(
    {
      username: subMode === "group_family" ? "demo.family" : "demo.individual",
      displayName: subMode === "group_family" ? "Demo Family Group" : "Demo Individual User",
      accountType: "demo",
      demoSubMode: subMode,
    },
    60 * 60 * 2 // 2-hour sandbox session
  );

  if (!token) {
    return NextResponse.json({ error: "Unable to start demo session." }, { status: 500 });
  }

  const res = NextResponse.json({
    authenticated: true,
    user: {
      email: subMode === "group_family" ? "demo.family@gmail.com" : "demo.individual@gmail.com",
      displayName: subMode === "group_family" ? "Demo Family Group" : "Demo Individual User",
      accountType: "demo" as const,
      demoSubMode: subMode,
      avatarUrl: "/11.jpg",
      isLoggedIn: true,
    },
  });

  const isHttps = req.nextUrl.protocol === "https:" || process.env.VERCEL === "1";

  res.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: isHttps,
    path: "/",
    maxAge: 60 * 60 * 2,
  });

  return res;
}
