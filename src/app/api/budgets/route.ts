import { NextRequest, NextResponse } from "next/server";
import { requireWorkspaceContext } from "@/lib/db/apiHandler";
import { invalidateWorkspaceWalletCache } from "@/lib/db/workspace";

function mapBudgetRow(b: any) {
  return {
    id: b.id,
    name: b.category,
    allocated: Number(b.allocated_amount) || 0,
    spent: Number(b.spent_amount) || 0,
    color: b.color || "#00c957",
    bgColor: "bg-[#00c957]/15 text-[#00c957]",
    iconName: "sparkles",
  };
}

export async function GET(req: NextRequest) {
  const { context, errorResponse } = await requireWorkspaceContext(req, "budgets_get", 60, 60);
  if (errorResponse || !context) return errorResponse!;

  const { data, error } = await context.supabase
    .from("budgets")
    .select("*")
    .eq("workspace_id", context.ws.workspaceId)
    .order("created_at", { ascending: true });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ configured: true, budgets: (data || []).map(mapBudgetRow) });
}

export async function POST(req: NextRequest) {
  const { context, errorResponse } = await requireWorkspaceContext(req, "budgets_write", 30, 60);
  if (errorResponse || !context) return errorResponse!;

  try {
    const body = await req.json();
    const { name, allocated, spent, color } = body || {};
    const numAllocated = Number(allocated);
    const numSpent = spent === undefined ? 0 : Number(spent);

    if (!name || typeof name !== "string" || !Number.isFinite(numAllocated) || numAllocated <= 0) {
      return NextResponse.json({ error: "Valid budget name and positive allocated amount required" }, { status: 400 });
    }
    if (!Number.isFinite(numSpent) || numSpent < 0) {
      return NextResponse.json({ error: "Spent amount cannot be negative" }, { status: 400 });
    }

    const monthYear = new Date().toISOString().slice(0, 7);
    const { data, error } = await context.supabase
      .from("budgets")
      .insert({
        workspace_id: context.ws.workspaceId,
        category: name.trim(),
        allocated_amount: numAllocated,
        spent_amount: numSpent,
        month_year: monthYear,
        color: typeof color === "string" && color.trim() ? color.trim() : "#00c957",
      })
      .select("*")
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    await invalidateWorkspaceWalletCache(context.ws.workspaceId);
    return NextResponse.json({ persistedInDb: true, budget: mapBudgetRow(data) });
  } catch {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }
}

export async function PATCH(req: NextRequest) {
  const { context, errorResponse } = await requireWorkspaceContext(req, "budgets_write", 30, 60);
  if (errorResponse || !context) return errorResponse!;

  try {
    const body = await req.json();
    const { id, name, allocated, spent, color } = body || {};
    if (!id || typeof id !== "string") {
      return NextResponse.json({ error: "Budget id is required" }, { status: 400 });
    }

    const updates: Record<string, any> = { updated_at: new Date().toISOString() };
    if (typeof name === "string" && name.trim()) updates.category = name.trim();
    if (allocated !== undefined && Number.isFinite(Number(allocated)) && Number(allocated) > 0) {
      updates.allocated_amount = Number(allocated);
    }
    if (spent !== undefined && Number.isFinite(Number(spent)) && Number(spent) >= 0) {
      updates.spent_amount = Number(spent);
    }
    if (typeof color === "string" && color.trim()) updates.color = color.trim();

    const { data, error } = await context.supabase
      .from("budgets")
      .update(updates)
      .eq("id", id)
      .eq("workspace_id", context.ws.workspaceId)
      .select("*")
      .maybeSingle();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    if (!data) return NextResponse.json({ error: "Budget not found" }, { status: 404 });

    await invalidateWorkspaceWalletCache(context.ws.workspaceId);
    return NextResponse.json({ persistedInDb: true, budget: mapBudgetRow(data) });
  } catch {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest) {
  const { context, errorResponse } = await requireWorkspaceContext(req, "budgets_write", 30, 60);
  if (errorResponse || !context) return errorResponse!;

  const id = req.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Budget id is required" }, { status: 400 });

  const { data, error } = await context.supabase
    .from("budgets")
    .delete()
    .eq("id", id)
    .eq("workspace_id", context.ws.workspaceId)
    .select("id")
    .maybeSingle();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  if (!data) return NextResponse.json({ error: "Budget not found" }, { status: 404 });

  await invalidateWorkspaceWalletCache(context.ws.workspaceId);
  return NextResponse.json({ persistedInDb: true, deletedId: data.id });
}
