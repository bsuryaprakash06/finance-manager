import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import {
  getAuthenticatedSession,
  resolveUserWorkspace,
  invalidateWorkspaceWalletCache,
} from "@/lib/db/workspace";
import { enforceResponseRateLimit } from "@/lib/redis/rateLimit";

export async function POST(req: NextRequest) {
  const { limitedResponse } = await enforceResponseRateLimit(req, "wallets_withdraw", 30, 60);
  if (limitedResponse) return limitedResponse;

  const session = await getAuthenticatedSession(req);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { walletId, amount, title, description, budgetId, category } = body || {};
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
      return NextResponse.json({ error: "Source wallet not found" }, { status: 404 });
    }
    if (wallet.is_frozen) {
      return NextResponse.json({ error: `${wallet.name} is currently frozen.` }, { status: 400 });
    }
    if (Number(wallet.balance) < numAmount) {
      return NextResponse.json({ error: "Insufficient balance in selected wallet" }, { status: 400 });
    }

    // 1. Deduct from wallet (scoped to workspace)
    const { error: updErr } = await supabase
      .from("wallets")
      .update({ balance: Number(wallet.balance) - numAmount, updated_at: new Date().toISOString() })
      .eq("id", walletId)
      .eq("workspace_id", ws.workspaceId);

    if (updErr) {
      return NextResponse.json({ error: updErr.message }, { status: 500 });
    }

    // 2. Connect Expense with matching Budget in Supabase
    let resolvedCategory = category || "Withdrawal & Expense";
    let matchedBudgetId: string | null = null;

    if (budgetId) {
      const { data: budget } = await supabase
        .from("budgets")
        .select("id, category, spent_amount")
        .eq("id", budgetId)
        .eq("workspace_id", ws.workspaceId)
        .maybeSingle();

      if (budget) {
        matchedBudgetId = budget.id;
        resolvedCategory = budget.category;
        const { error: budgetUpdErr } = await supabase
          .from("budgets")
          .update({
            spent_amount: Number(budget.spent_amount) + numAmount,
            updated_at: new Date().toISOString(),
          })
          .eq("id", budget.id)
          .eq("workspace_id", ws.workspaceId);

        if (budgetUpdErr) {
          return NextResponse.json({ error: budgetUpdErr.message }, { status: 500 });
        }
      }
    }

    // 3. Log expense transaction
    const { error: txErr } = await supabase.from("transactions").insert({
      workspace_id: ws.workspaceId,
      wallet_id: walletId,
      budget_id: matchedBudgetId,
      created_by: ws.userId,
      title: title || resolvedCategory,
      description: description || `Charged to ${resolvedCategory} from ${wallet.name}`,
      amount: numAmount,
      type: "expense",
      category: resolvedCategory,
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
