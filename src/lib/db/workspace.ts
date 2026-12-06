import { createServerSupabaseClient } from "@/lib/supabase/server";
import { SESSION_COOKIE_NAME, SessionPayload, verifySessionToken } from "@/lib/auth/session";
import { cache } from "@/lib/redis/client";
import { NextRequest } from "next/server";

export interface ResolvedWorkspaceContext {
  session: SessionPayload;
  workspaceId: string;
  userId: string;
}

export async function getAuthenticatedSession(req: NextRequest): Promise<SessionPayload | null> {
  const token = req.cookies.get(SESSION_COOKIE_NAME)?.value;
  const session = await verifySessionToken(token);
  if (!session || session.accountType === "demo") {
    return null;
  }
  return session;
}

/**
 * Resolves the authenticated user's profile and workspace in Supabase PostgreSQL.
 * Returns null gracefully if Supabase environment keys are not configured yet.
 */
export async function resolveUserWorkspace(
  session: SessionPayload
): Promise<ResolvedWorkspaceContext | null> {
  const supabase = createServerSupabaseClient(false);
  if (!supabase) return null;

  const lookupEmail = session.username.includes("@")
    ? session.username.toLowerCase()
    : (process.env.OWNER_EMAIL || `${session.username.toLowerCase()}@gmail.com`);

  const targetWsType = session.accountType === "group_family" ? "group_family" : "individual";

  // 1. Find user profile by email
  const { data: profile } = await supabase
    .from("profiles")
    .select("id, email")
    .eq("email", lookupEmail)
    .maybeSingle();

  if (!profile) {
    return null;
  }

  // 2. Find matching workspace owned by or shared with this user
  const { data: memberships } = await supabase
    .from("workspace_members")
    .select("workspace_id, workspaces!inner(id, type, name)")
    .eq("user_id", profile.id);

  if (memberships && memberships.length > 0) {
    const match = memberships.find((m: any) => m.workspaces?.type === targetWsType) || memberships[0];
    return {
      session,
      workspaceId: match.workspace_id,
      userId: profile.id,
    };
  }

  // 3. Auto-create workspace if profile exists without one
  const { data: createdWs, error: createWsErr } = await supabase
    .from("workspaces")
    .insert({
      name: targetWsType === "group_family" ? "Family & Group Workspace" : "Personal Workspace",
      type: targetWsType,
      owner_id: profile.id,
    })
    .select("id")
    .single();

  if (createWsErr || !createdWs) return null;

  const { error: memberErr } = await supabase.from("workspace_members").insert({
    workspace_id: createdWs.id,
    user_id: profile.id,
    role: "owner",
  });

  if (memberErr) return null;

  return {
    session,
    workspaceId: createdWs.id,
    userId: profile.id,
  };
}

export async function invalidateWorkspaceWalletCache(workspaceId: string) {
  await Promise.all([
    cache.del(`cache:wallets:state:${workspaceId}`),
    cache.del(`cache:dash:metrics:${workspaceId}`),
    cache.del(`cache:ml:forecast:${workspaceId}`),
  ]);
}
