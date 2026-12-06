import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import {
  getAuthenticatedSession,
  resolveUserWorkspace,
  invalidateWorkspaceWalletCache,
} from "@/lib/db/workspace";
import { enforceResponseRateLimit } from "@/lib/redis/rateLimit";

export async function POST(req: NextRequest) {
  const { limitedResponse } = await enforceResponseRateLimit(req, "wallets_transfer", 30, 60);
  if (limitedResponse) return limitedResponse;

  const session = await getAuthenticatedSession(req);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { fromWalletId, toWalletId, amount, note } = body || {};
    const numAmount = Number(amount);

    if (!fromWalletId || !toWalletId || fromWalletId === toWalletId) {
      return NextResponse.json({ error: "Select two distinct wallets for transfer" }, { status: 400 });
    }
    if (!Number.isFinite(numAmount) || numAmount <= 0) {
      return NextResponse.json({ error: "Amount must be greater than 0" }, { status: 400 });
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

    const { data: bothWallets, error: fetchErr } = await supabase
      .from("wallets")
      .select("id, name, balance, is_frozen")
      .in("id", [fromWalletId, toWalletId])
      .eq("workspace_id", ws.workspaceId);

    if (fetchErr) {
      return NextResponse.json({ error: fetchErr.message }, { status: 500 });
    }

    const fromW = bothWallets?.find((w: any) => w.id === fromWalletId);
    const toW = bothWallets?.find((w: any) => w.id === toWalletId);

    if (!fromW || !toW) {
      return NextResponse.json({ error: "Source or destination wallet not found" }, { status: 404 });
    }
    if (fromW.is_frozen) {
      return NextResponse.json({ error: `${fromW.name} is currently frozen.` }, { status: 400 });
    }
    if (Number(fromW.balance) < numAmount) {
      return NextResponse.json({ error: "Insufficient funds in source wallet" }, { status: 400 });
    }

    const nowIso = new Date().toISOString();
    const { error: debitErr } = await supabase
      .from("wallets")
      .update({ balance: Number(fromW.balance) - numAmount, updated_at: nowIso })
      .eq("id", fromWalletId)
      .eq("workspace_id", ws.workspaceId);

    if (debitErr) {
      return NextResponse.json({ error: debitErr.message }, { status: 500 });
    }

    const { error: creditErr } = await supabase
      .from("wallets")
      .update({ balance: Number(toW.balance) + numAmount, updated_at: nowIso })
      .eq("id", toWalletId)
      .eq("workspace_id", ws.workspaceId);

    if (creditErr) {
      // Rollback debit if credit failed
      await supabase
        .from("wallets")
        .update({ balance: Number(fromW.balance), updated_at: nowIso })
        .eq("id", fromWalletId)
        .eq("workspace_id", ws.workspaceId);
      return NextResponse.json({ error: creditErr.message }, { status: 500 });
    }

    const { error: txErr } = await supabase.from("transactions").insert({
      workspace_id: ws.workspaceId,
      wallet_id: fromWalletId,
      created_by: ws.userId,
      title: `Transfer: ${fromW.name} → ${toW.name}`,
      description: note || `Internal transfer from ${fromW.name} to ${toW.name}`,
      amount: numAmount,
      type: "transfer",
      category: "Transfer",
    });

    if (txErr) {
      return NextResponse.json({ error: txErr.message }, { status: 500 });
    }

    await invalidateWorkspaceWalletCache(ws.workspaceId);
    return NextResponse.json({ persistedInDb: true, configured: true });
  } catch {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }
}
