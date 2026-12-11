import { NextRequest, NextResponse } from "next/server";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import {
  getAuthenticatedSession,
  resolveUserWorkspace,
  ResolvedWorkspaceContext,
} from "@/lib/db/workspace";
import { enforceResponseRateLimit } from "@/lib/redis/rateLimit";

export interface WorkspaceRouteContext {
  supabase: SupabaseClient;
  ws: ResolvedWorkspaceContext;
}

/**
 * Shared guard for authenticated workspace-scoped API handlers.
 * Enforces rate limiting, session verification, Supabase configuration, and workspace resolution.
 */
export async function requireWorkspaceContext(
  req: NextRequest,
  namespace: string,
  limit: number = 60,
  windowSeconds: number = 60
): Promise<{ context?: WorkspaceRouteContext; errorResponse?: NextResponse }> {
  const { limitedResponse } = await enforceResponseRateLimit(req, namespace, limit, windowSeconds);
  if (limitedResponse) return { errorResponse: limitedResponse };

  const session = await getAuthenticatedSession(req);
  if (!session) {
    return { errorResponse: NextResponse.json({ error: "Unauthorized" }, { status: 401 }) };
  }

  const supabase = createServerSupabaseClient(false);
  if (!supabase) {
    return {
      errorResponse: NextResponse.json(
        { error: "Database not configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY." },
        { status: 503 }
      ),
    };
  }

  const ws = await resolveUserWorkspace(session);
  if (!ws) {
    return { errorResponse: NextResponse.json({ error: "Workspace not found" }, { status: 404 }) };
  }

  return { context: { supabase, ws } };
}
