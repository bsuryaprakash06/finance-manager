import { NextRequest, NextResponse } from "next/server";
import { SESSION_COOKIE_NAME, verifySessionToken } from "@/lib/auth/session";

const PUBLIC_PATHS = new Set(["/"]);
const PUBLIC_API_PREFIX = "/api/auth/";

function isStaticAsset(pathname: string): boolean {
  return (
    pathname.startsWith("/_next") ||
    pathname.startsWith("/fonts") ||
    pathname === "/favicon.ico" ||
    /\.(?:png|jpg|jpeg|gif|webp|svg|ico|ttf|woff|woff2|css|js|map)$/i.test(pathname)
  );
}

export async function middleware(req: NextRequest) {
  const { pathname } = req.nextUrl;

  if (isStaticAsset(pathname)) {
    return NextResponse.next();
  }

  // Allow Login page and Auth endpoints
  if (PUBLIC_PATHS.has(pathname) || pathname.startsWith(PUBLIC_API_PREFIX)) {
    return NextResponse.next();
  }

  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = await verifySessionToken(token);

  const isDemoDisabled =
    process.env.DISABLE_DEMO === "true" ||
    process.env.NEXT_PUBLIC_ENABLE_DEMO === "false";

  // Reject unauthenticated or disabled-demo sessions
  if (!session || (session.accountType === "demo" && isDemoDisabled)) {
    if (pathname.startsWith("/api/")) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }
    const loginUrl = req.nextUrl.clone();
    loginUrl.pathname = "/";
    loginUrl.search = "";
    return NextResponse.redirect(loginUrl);
  }

  // Prevent demo sandbox sessions from accessing real private API routes
  if (pathname.startsWith("/api/") && session.accountType === "demo") {
    return NextResponse.json(
      { error: "Demo mode is restricted from private backend APIs." },
      { status: 403 }
    );
  }

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!_next/static|_next/image|favicon.ico).*)"],
};
