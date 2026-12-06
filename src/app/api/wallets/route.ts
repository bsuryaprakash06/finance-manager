import { NextRequest, NextResponse } from "next/server";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import {
  getAuthenticatedSession,
  resolveUserWorkspace,
  invalidateWorkspaceWalletCache,
} from "@/lib/db/workspace";
import { cache } from "@/lib/redis/client";
import { enforceResponseRateLimit } from "@/lib/redis/rateLimit";

export async function GET(req: NextRequest) {
  const { limitedResponse } = await enforceResponseRateLimit(req, "wallets_get", 60, 60);
  if (limitedResponse) return limitedResponse;

  const session = await getAuthenticatedSession(req);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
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

  const cacheKey = `cache:wallets:state:${ws.workspaceId}`;
  try {
    const state = await cache.fetchOrSet(
      cacheKey,
      async () => {
        const [walletsRes, txsRes, budgetsRes] = await Promise.all([
          supabase
            .from("wallets")
            .select("*")
            .eq("workspace_id", ws.workspaceId)
            .order("created_at", { ascending: true }),
          supabase
            .from("transactions")
            .select("*")
            .eq("workspace_id", ws.workspaceId)
            .order("transaction_date", { ascending: false })
            .limit(40),
          supabase
            .from("budgets")
            .select("*")
            .eq("workspace_id", ws.workspaceId)
            .order("created_at", { ascending: true }),
        ]);

        if (walletsRes.error || txsRes.error || budgetsRes.error) {
          throw new Error(
            walletsRes.error?.message ||
              txsRes.error?.message ||
              budgetsRes.error?.message ||
              "Failed to load workspace data"
          );
        }

        return {
        wallets: (walletsRes.data || []).map((w: any) => ({
          id: w.id,
          name: w.name,
          balance: Number(w.balance) || 0,
          type: w.type,
          iconName: w.icon_name || "bank",
          color: w.color || "#00c957",
          isDefault: Boolean(w.is_default),
          isFrozen: Boolean(w.is_frozen),
        })),
        transactions: (txsRes.data || []).map((t: any) => ({
          id: t.id,
          walletId: t.wallet_id,
          budgetId: t.budget_id || undefined,
          title: t.title,
          desc: t.description || t.category,
          category: t.category,
          amount: Number(t.amount) || 0,
          isExpense: t.type === "expense",
          txType: t.type,
          time: new Date(t.transaction_date).toLocaleString("en-US", {
            month: "short",
            day: "numeric",
            hour: "numeric",
            minute: "2-digit",
          }),
          iconName: t.type === "expense" ? "shopping" : t.type === "transfer" ? "sparkles" : "bank",
        })),
        budgets: (budgetsRes.data || []).map((b: any) => ({
          id: b.id,
          name: b.category,
          allocated: Number(b.allocated_amount) || 0,
          spent: Number(b.spent_amount) || 0,
          color: b.color || "#00c957",
          bgColor: "bg-[#00c957]/15 text-[#00c957]",
          iconName: "sparkles",
        })),
      };
    },
    180
    );

    return NextResponse.json({
      configured: true,
      workspaceId: ws.workspaceId,
      ...state,
    });
  } catch (err: any) {
    return NextResponse.json(
      { error: err?.message || "Failed to load workspace data" },
      { status: 500 }
    );
  }
}

export async function POST(req: NextRequest) {
  const { limitedResponse } = await enforceResponseRateLimit(req, "wallets_write", 30, 60);
  if (limitedResponse) return limitedResponse;

  const session = await getAuthenticatedSession(req);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { name, type, balance, color, iconName } = body || {};
    if (!name || typeof name !== "string") {
      return NextResponse.json({ error: "Wallet name is required" }, { status: 400 });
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

    const allowedTypes = new Set(["bank", "card", "wallet", "investment"]);
    const safeType = allowedTypes.has(type) ? type : "bank";
    const parsedBalance = balance === undefined || balance === null || balance === "" ? 0 : Number(balance);
    if (!Number.isFinite(parsedBalance) || parsedBalance < 0) {
      return NextResponse.json({ error: "Initial balance must be a non-negative number" }, { status: 400 });
    }

    const { data, error } = await supabase
      .from("wallets")
      .insert({
        workspace_id: ws.workspaceId,
        name: name.trim(),
        type: safeType,
        balance: parsedBalance,
        color: color || "#00c957",
        icon_name: iconName || "bank",
        is_default: false,
        is_frozen: false,
      })
      .select("*")
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    await invalidateWorkspaceWalletCache(ws.workspaceId);

    return NextResponse.json({
      persistedInDb: true,
      configured: true,
      wallet: {
        id: data.id,
        name: data.name,
        balance: Number(data.balance) || 0,
        type: data.type,
        iconName: data.icon_name,
        color: data.color,
        isDefault: Boolean(data.is_default),
        isFrozen: Boolean(data.is_frozen),
      },
    });
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }
}

export async function PATCH(req: NextRequest) {
  const { limitedResponse } = await enforceResponseRateLimit(req, "wallets_write", 30, 60);
  if (limitedResponse) return limitedResponse;

  const session = await getAuthenticatedSession(req);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { walletId, isFrozen, name } = body || {};
    if (!walletId) {
      return NextResponse.json({ error: "walletId is required" }, { status: 400 });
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

    const updates: Record<string, any> = { updated_at: new Date().toISOString() };
    if (typeof isFrozen === "boolean") updates.is_frozen = isFrozen;
    if (typeof name === "string" && name.trim()) updates.name = name.trim();

    const { data: updatedWallet, error } = await supabase
      .from("wallets")
      .update(updates)
      .eq("id", walletId)
      .eq("workspace_id", ws.workspaceId)
      .select("id")
      .maybeSingle();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }
    if (!updatedWallet) {
      return NextResponse.json({ error: "Wallet not found" }, { status: 404 });
    }

    await invalidateWorkspaceWalletCache(ws.workspaceId);
    return NextResponse.json({ persistedInDb: true, configured: true });
  } catch {
    return NextResponse.json({ error: "Invalid request body" }, { status: 400 });
  }
}
