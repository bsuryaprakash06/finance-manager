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

    if (!billId || !walletId || isNaN(numAmount) || numAmount <= 0) {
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

    const { data: wallet } = await supabase
      .from("wallets")
      .select("id, name, balance, is_frozen")
      .eq("id", walletId)
      .eq("workspace_id", ws.workspaceId)
      .maybeSingle();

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
    await Promise.all([
      supabase
        .from("wallets")
        .update({ balance: Number(wallet.balance) - numAmount, updated_at: new Date().toISOString() })
        .eq("id", walletId),
      supabase
        .from("bills")
        .update({ status: "paid", updated_at: new Date().toISOString() })
        .eq("id", billId)
        .eq("workspace_id", ws.workspaceId),
    ]);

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
      await supabase
        .from("budgets")
        .update({
          spent_amount: Number(matched.spent_amount) + numAmount,
          updated_at: new Date().toISOString(),
        })
        .eq("id", matched.id);
    }

    // 3. Log expense transaction
    await supabase.from("transactions").insert({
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

    await invalidateWorkspaceWalletCache(ws.workspaceId);
    return NextResponse.json({ persistedInDb: true, configured: true });
  } catch {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }
}
