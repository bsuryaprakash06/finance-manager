import { NextRequest, NextResponse } from "next/server";
import { requireWorkspaceContext } from "@/lib/db/apiHandler";
import { invalidateWorkspaceWalletCache } from "@/lib/db/workspace";

function mapGoalRow(g: any) {
  return {
    id: g.id,
    name: g.title,
    target: Number(g.target_amount) || 0,
    current: Number(g.current_amount) || 0,
    color: g.color || "#00c957",
    targetDate: g.deadline ? String(g.deadline).slice(0, 10) : "2027-12-31",
    iconName: "sparkles",
  };
}

export async function GET(req: NextRequest) {
  const { context, errorResponse } = await requireWorkspaceContext(req, "goals_get", 60, 60);
  if (errorResponse || !context) return errorResponse!;

  const { data, error } = await context.supabase
    .from("goals")
    .select("*")
    .eq("workspace_id", context.ws.workspaceId)
    .order("created_at", { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ configured: true, goals: (data || []).map(mapGoalRow) });
}

export async function POST(req: NextRequest) {
  const { context, errorResponse } = await requireWorkspaceContext(req, "goals_write", 30, 60);
  if (errorResponse || !context) return errorResponse!;

  try {
    const body = await req.json();
    const { name, target, current, color, targetDate } = body || {};
    const numTarget = Number(target);
    const numCurrent = current === undefined ? 0 : Number(current);

    if (!name || typeof name !== "string" || !Number.isFinite(numTarget) || numTarget <= 0) {
      return NextResponse.json({ error: "Valid goal name and positive target amount required" }, { status: 400 });
    }
    if (!Number.isFinite(numCurrent) || numCurrent < 0) {
      return NextResponse.json({ error: "Current amount cannot be negative" }, { status: 400 });
    }

    const deadlineParsed = targetDate ? new Date(targetDate) : null;
    const deadlineSql =
      deadlineParsed && !isNaN(deadlineParsed.getTime()) ? deadlineParsed.toISOString().slice(0, 10) : null;

    const { data, error } = await context.supabase
      .from("goals")
      .insert({
        workspace_id: context.ws.workspaceId,
        title: name.trim(),
        target_amount: numTarget,
        current_amount: Math.min(numTarget, numCurrent),
        deadline: deadlineSql,
        color: typeof color === "string" && color.trim() ? color.trim() : "#00c957",
      })
      .select("*")
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    await invalidateWorkspaceWalletCache(context.ws.workspaceId);
    return NextResponse.json({ persistedInDb: true, goal: mapGoalRow(data) });
  } catch {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }
}

export async function PATCH(req: NextRequest) {
  const { context, errorResponse } = await requireWorkspaceContext(req, "goals_write", 30, 60);
  if (errorResponse || !context) return errorResponse!;

  try {
    const body = await req.json();
    const { id, addAmount, name, target, current, color, targetDate } = body || {};
    if (!id || typeof id !== "string") {
      return NextResponse.json({ error: "Goal id is required" }, { status: 400 });
    }

    if (addAmount !== undefined) {
      const addVal = Number(addAmount);
      if (!Number.isFinite(addVal) || addVal <= 0) {
        return NextResponse.json({ error: "Contribution amount must be positive" }, { status: 400 });
      }
      const { data: existing, error: fetchErr } = await context.supabase
        .from("goals")
        .select("*")
        .eq("id", id)
        .eq("workspace_id", context.ws.workspaceId)
        .maybeSingle();

      if (fetchErr) return NextResponse.json({ error: fetchErr.message }, { status: 500 });
      if (!existing) return NextResponse.json({ error: "Goal not found" }, { status: 404 });

      const nextCurrent = Math.min(
        Number(existing.target_amount) || 0,
        (Number(existing.current_amount) || 0) + addVal
      );

      const { data: updated, error: updErr } = await context.supabase
        .from("goals")
        .update({ current_amount: nextCurrent })
        .eq("id", id)
        .eq("workspace_id", context.ws.workspaceId)
        .select("*")
        .single();

      if (updErr) return NextResponse.json({ error: updErr.message }, { status: 500 });
      await invalidateWorkspaceWalletCache(context.ws.workspaceId);
      return NextResponse.json({ persistedInDb: true, goal: mapGoalRow(updated) });
    }

    const updates: Record<string, any> = {};
    if (typeof name === "string" && name.trim()) updates.title = name.trim();
    if (target !== undefined && Number.isFinite(Number(target)) && Number(target) > 0) {
      updates.target_amount = Number(target);
    }
    if (current !== undefined && Number.isFinite(Number(current)) && Number(current) >= 0) {
      updates.current_amount = Number(current);
    }
    if (typeof color === "string" && color.trim()) updates.color = color.trim();
    if (typeof targetDate === "string" && targetDate.trim()) {
      const d = new Date(targetDate);
      if (!isNaN(d.getTime())) updates.deadline = d.toISOString().slice(0, 10);
    }

    const { data, error } = await context.supabase
      .from("goals")
      .update(updates)
      .eq("id", id)
      .eq("workspace_id", context.ws.workspaceId)
      .select("*")
      .maybeSingle();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    if (!data) return NextResponse.json({ error: "Goal not found" }, { status: 404 });

    await invalidateWorkspaceWalletCache(context.ws.workspaceId);
    return NextResponse.json({ persistedInDb: true, goal: mapGoalRow(data) });
  } catch {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest) {
  const { context, errorResponse } = await requireWorkspaceContext(req, "goals_write", 30, 60);
  if (errorResponse || !context) return errorResponse!;

  const id = req.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Goal id is required" }, { status: 400 });

  const { data, error } = await context.supabase
    .from("goals")
    .delete()
    .eq("id", id)
    .eq("workspace_id", context.ws.workspaceId)
    .select("id")
    .maybeSingle();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  if (!data) return NextResponse.json({ error: "Goal not found" }, { status: 404 });

  await invalidateWorkspaceWalletCache(context.ws.workspaceId);
  return NextResponse.json({ persistedInDb: true, deletedId: data.id });
}
