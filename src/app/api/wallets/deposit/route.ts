import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import {
  getAuthenticatedSession,
  resolveUserWorkspace,
  invalidateWorkspaceWalletCache,
} from "@/lib/db/workspace";
import { enforceResponseRateLimit } from "@/lib/redis/rateLimit";

export async function POST(req: NextRequest) {
  const { limitedResponse } = await enforceResponseRateLimit(req, "wallets_deposit", 30, 60);
  if (limitedResponse) return limitedResponse;

  const session = await getAuthenticatedSession(req);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { walletId, amount, sourceDescription } = body || {};
    const numAmount = Number(amount);

    if (!walletId || !Number.isFinite(numAmount) || numAmount <= 0) {
      return NextResponse.json({ error: "Valid walletId and positive amount required" }, { status: 400 });
    }

    const supabase = createServerSupabaseClient(false);
    if (!supabase) {
      return NextResponse.json(
        { error: "Database not configured. Set SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY." },
        { status: 503 }
      );
    }
    const ws = await resolveUserWorkspace(session);
    if (!ws) {
      return NextResponse.json({ error: "Workspace not found" }, { status: 404 });
    }

    const { data: wallet, error: fetchErr } = await supabase
      .from("wallets")
      .select("id, name, balance")
      .eq("id", walletId)
      .eq("workspace_id", ws.workspaceId)
      .maybeSingle();

    if (fetchErr || !wallet) {
      return NextResponse.json({ error: "Target wallet not found" }, { status: 404 });
    }

    const newBalance = Number(wallet.balance) + numAmount;
    const { error: updErr } = await supabase
      .from("wallets")
      .update({ balance: newBalance, updated_at: new Date().toISOString() })
      .eq("id", walletId)
      .eq("workspace_id", ws.workspaceId);

    if (updErr) {
      return NextResponse.json({ error: updErr.message }, { status: 500 });
    }

    const { error: txErr } = await supabase.from("transactions").insert({
      workspace_id: ws.workspaceId,
      wallet_id: walletId,
      created_by: ws.userId,
      title: `Deposit to ${wallet.name}`,
      description: sourceDescription || "Direct Funds Deposit",
      amount: numAmount,
      type: "income",
      category: "Deposit",
    });

    if (txErr) {
      return NextResponse.json({ error: txErr.message }, { status: 500 });
    }

    await invalidateWorkspaceWalletCache(ws.workspaceId);
    return NextResponse.json({ persistedInDb: true, configured: true, newBalance });
  } catch {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }
}
