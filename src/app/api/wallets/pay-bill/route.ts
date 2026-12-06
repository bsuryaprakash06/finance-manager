import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import {
  getAuthenticatedSession,
  resolveUserWorkspace,
  invalidateWorkspaceWalletCache,
} from "@/lib/db/workspace";
import { enforceResponseRateLimit } from "@/lib/redis/rateLimit";

export async function POST(req: NextRequest) {
  const { limitedResponse } = await enforceResponseRateLimit(req, "wallets_pay_bill", 30, 60);
  if (limitedResponse) return limitedResponse;

  const session = await getAuthenticatedSession(req);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { billId, walletId, billName, billCategory, amount } = body || {};
    const numAmount = Number(amount);

    if (!billId || !walletId || !Number.isFinite(numAmount) || numAmount <= 0) {
      return NextResponse.json({ error: "billId, walletId, and positive amount required" }, { status: 400 });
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

    const { data: wallet, error: walletFetchErr } = await supabase
      .from("wallets")
      .select("id, name, balance, is_frozen")
      .eq("id", walletId)
      .eq("workspace_id", ws.workspaceId)
      .maybeSingle();

    if (walletFetchErr) {
      return NextResponse.json({ error: walletFetchErr.message }, { status: 500 });
    }
    if (!wallet) {
      return NextResponse.json({ error: "Wallet not found" }, { status: 404 });
    }
    if (wallet.is_frozen) {
      return NextResponse.json({ error: `${wallet.name} is frozen.` }, { status: 400 });
    }
    if (Number(wallet.balance) < numAmount) {
      return NextResponse.json({ error: "Insufficient balance to pay this bill" }, { status: 400 });
    }

    // 1. Deduct wallet & mark bill paid if present in DB
    const nowIso = new Date().toISOString();
    const [walletUpdRes, billUpdRes] = await Promise.all([
      supabase
        .from("wallets")
        .update({ balance: Number(wallet.balance) - numAmount, updated_at: nowIso })
        .eq("id", walletId)
        .eq("workspace_id", ws.workspaceId),
      supabase
        .from("bills")
        .update({ status: "paid", updated_at: nowIso })
        .eq("id", billId)
        .eq("workspace_id", ws.workspaceId),
    ]);

    if (walletUpdRes.error) {
      return NextResponse.json({ error: walletUpdRes.error.message }, { status: 500 });
    }
    if (billUpdRes.error) {
      return NextResponse.json({ error: billUpdRes.error.message }, { status: 500 });
    }

    // 2. Auto-match and increment budget spent_amount by category
    const { data: wsBudgets } = await supabase
      .from("budgets")
      .select("id, category, spent_amount")
      .eq("workspace_id", ws.workspaceId);

    const catLower = String(billCategory || "").toLowerCase();
    const matched = wsBudgets?.find((b: any) => {
      const bLower = String(b.category || "").toLowerCase();
      return (
        bLower === catLower ||
        bLower.includes(catLower) ||
        (catLower === "utilities" && bLower.includes("housing"))
      );
    });

    if (matched) {
      const { error: budgetErr } = await supabase
        .from("budgets")
        .update({
          spent_amount: Number(matched.spent_amount) + numAmount,
          updated_at: nowIso,
        })
        .eq("id", matched.id)
        .eq("workspace_id", ws.workspaceId);

      if (budgetErr) {
        return NextResponse.json({ error: budgetErr.message }, { status: 500 });
      }
    }

    // 3. Log expense transaction
    const { error: txErr } = await supabase.from("transactions").insert({
      workspace_id: ws.workspaceId,
      wallet_id: walletId,
      budget_id: matched?.id || null,
      created_by: ws.userId,
      title: `Bill Paid: ${billName || "Scheduled Bill"}`,
      description: `${billCategory || "Bills"} • Paid via ${wallet.name}`,
      amount: numAmount,
      type: "expense",
      category: matched?.category || billCategory || "Bills & Utilities",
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
