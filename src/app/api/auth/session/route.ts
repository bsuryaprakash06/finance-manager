import { NextRequest, NextResponse } from "next/server";
import {
  SESSION_COOKIE_NAME,
  signSessionToken,
  verifySessionToken,
  SessionAccountType,
  SessionDemoMode,
} from "@/lib/auth/session";

export async function GET(req: NextRequest) {
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const payload = await verifySessionToken(token);

  if (!payload) {
    return NextResponse.json({ authenticated: false, user: null });
  }

  return NextResponse.json({
    authenticated: true,
    user: {
      email: payload.username,
      displayName: payload.displayName,
      accountType: payload.accountType,
      demoSubMode: payload.demoSubMode,
      avatarUrl: "/11.jpg",
      isLoggedIn: true,
    },
  });
}

export async function PATCH(req: NextRequest) {
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const payload = await verifySessionToken(token);

  if (!payload) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  const body = await req.json();
  const nextType: SessionAccountType | undefined = body?.accountType;
  const nextDemoSubMode: SessionDemoMode | undefined = body?.demoSubMode;

  // Security guard: a sandbox Demo session may NEVER escalate into a real owner account
  if (payload.accountType === "demo") {
    const safeSubMode: SessionDemoMode =
      nextDemoSubMode === "group_family" || nextType === "group_family"
        ? "group_family"
        : "individual";

    const updatedToken = await signSessionToken(
      {
        username: safeSubMode === "group_family" ? "demo.family" : "demo.individual",
        displayName: safeSubMode === "group_family" ? "Demo Family Group" : "Demo Individual User",
        accountType: "demo",
        demoSubMode: safeSubMode,
      },
      60 * 60 * 2
    );

    if (!updatedToken) {
      return NextResponse.json({ error: "Session error" }, { status: 500 });
    }

    const res = NextResponse.json({
      authenticated: true,
      user: {
        email: safeSubMode === "group_family" ? "demo.family@gmail.com" : "demo.individual@gmail.com",
        displayName: safeSubMode === "group_family" ? "Demo Family Group" : "Demo Individual User",
        accountType: "demo" as const,
        demoSubMode: safeSubMode,
        avatarUrl: "/11.jpg",
        isLoggedIn: true,
      },
    });

    const isHttps = req.nextUrl.protocol === "https:" || process.env.VERCEL === "1";
    res.cookies.set(SESSION_COOKIE_NAME, updatedToken, {
      httpOnly: true,
      sameSite: "lax",
      secure: isHttps,
      path: "/",
      maxAge: 60 * 60 * 2,
    });
    return res;
  }

  // Authenticated real owner/member can switch within allowed modes
  const resolvedType: SessionAccountType =
    nextType === "group_family" || nextType === "individual" || nextType === "demo"
      ? nextType
      : payload.accountType;

  const isDemoDisabled =
    process.env.DISABLE_DEMO === "true" ||
    process.env.NEXT_PUBLIC_ENABLE_DEMO === "false";

  if (resolvedType === "demo" && isDemoDisabled) {
    return NextResponse.json(
      { error: "Live Demo is disabled in this deployment." },
      { status: 403 }
    );
  }

  if (
    (resolvedType === "individual" || resolvedType === "group_family") &&
    Array.isArray(payload.allowedModes) &&
    !payload.allowedModes.includes(resolvedType)
  ) {
    return NextResponse.json(
      { error: `Account is not permitted to access ${resolvedType} mode.` },
      { status: 403 }
    );
  }

  const updatedToken = await signSessionToken({
    username: payload.username,
    displayName: payload.displayName,
    accountType: resolvedType,
    demoSubMode: resolvedType === "demo" ? nextDemoSubMode || "individual" : undefined,
    allowedModes: payload.allowedModes,
  });

  if (!updatedToken) {
    return NextResponse.json({ error: "Session error" }, { status: 500 });
  }

  const res = NextResponse.json({
    authenticated: true,
    user: {
      email: payload.username,
      displayName: payload.displayName,
      accountType: resolvedType,
      demoSubMode: resolvedType === "demo" ? nextDemoSubMode || "individual" : undefined,
      avatarUrl: "/11.jpg",
      isLoggedIn: true,
    },
  });

  const isHttps = req.nextUrl.protocol === "https:" || process.env.VERCEL === "1";
  res.cookies.set(SESSION_COOKIE_NAME, updatedToken, {
    httpOnly: true,
    sameSite: "lax",
    secure: isHttps,
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
  });
  return res;
}
