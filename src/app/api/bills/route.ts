import { NextRequest, NextResponse } from "next/server";
import { requireWorkspaceContext } from "@/lib/db/apiHandler";
import { invalidateWorkspaceWalletCache } from "@/lib/db/workspace";

function formatDisplayDate(rawDate: string, type: string, period?: string | null): string {
  const parsed = new Date(rawDate);
  if (isNaN(parsed.getTime())) return rawDate;
  if (type === "periodic") {
    const day = parsed.getUTCDate();
    const suffix =
      day >= 11 && day <= 13 ? "th" : day % 10 === 1 ? "st" : day % 10 === 2 ? "nd" : day % 10 === 3 ? "rd" : "th";
    if (period === "year") {
      const monthName = parsed.toLocaleString("en-US", { month: "short", timeZone: "UTC" });
      return `${monthName} ${day}${suffix} every year`;
    }
    return `${day}${suffix} of every month`;
  }
  return parsed.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });
}

function mapBillRow(b: any) {
  const rawDate = String(b.due_date || "").slice(0, 10);
  const type = b.type === "non-periodic" ? "non-periodic" : "periodic";
  const period = b.period === "year" ? "year" : b.period === "month" ? "month" : undefined;
  return {
    id: b.id,
    name: b.name,
    category: b.category,
    amount: Number(b.amount) || 0,
    type,
    period,
    dueDate: formatDisplayDate(rawDate, type, period),
    rawDate,
    paymentMethod: b.payment_method || "Visa Platinum (4242)",
    status: b.status === "paid" ? "paid" : "unpaid",
    iconName: type === "periodic" ? "energy" : "bill",
    iconBg: type === "periodic" ? "bg-[#00c957]/15 text-[#00c957]" : "bg-sky-500/15 text-sky-400",
  };
}

export async function GET(req: NextRequest) {
  const { context, errorResponse } = await requireWorkspaceContext(req, "bills_get", 60, 60);
  if (errorResponse || !context) return errorResponse!;

  const { data, error } = await context.supabase
    .from("bills")
    .select("*")
    .eq("workspace_id", context.ws.workspaceId)
    .order("due_date", { ascending: true });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ configured: true, bills: (data || []).map(mapBillRow) });
}

export async function POST(req: NextRequest) {
  const { context, errorResponse } = await requireWorkspaceContext(req, "bills_write", 30, 60);
  if (errorResponse || !context) return errorResponse!;

  try {
    const body = await req.json();
    const { name, category, amount, type, period, rawDate, paymentMethod, status } = body || {};
    const numAmount = Number(amount);

    if (!name || typeof name !== "string" || !Number.isFinite(numAmount) || numAmount <= 0 || !rawDate) {
      return NextResponse.json({ error: "Valid bill name, positive amount, and due date are required" }, { status: 400 });
    }

    const safeType = type === "non-periodic" ? "non-periodic" : "periodic";
    const safePeriod = safeType === "periodic" ? (period === "year" ? "year" : "month") : null;
    const safeStatus = status === "paid" ? "paid" : "unpaid";

    const { data, error } = await context.supabase
      .from("bills")
      .insert({
        workspace_id: context.ws.workspaceId,
        name: name.trim(),
        category: typeof category === "string" && category.trim() ? category.trim() : "Utilities",
        amount: numAmount,
        type: safeType,
        period: safePeriod,
        due_date: String(rawDate).slice(0, 10),
        payment_method: typeof paymentMethod === "string" && paymentMethod.trim() ? paymentMethod.trim() : "Visa Platinum (4242)",
        status: safeStatus,
      })
      .select("*")
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    await invalidateWorkspaceWalletCache(context.ws.workspaceId);
    return NextResponse.json({ persistedInDb: true, bill: mapBillRow(data) });
  } catch {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }
}

export async function PATCH(req: NextRequest) {
  const { context, errorResponse } = await requireWorkspaceContext(req, "bills_write", 30, 60);
  if (errorResponse || !context) return errorResponse!;

  try {
    const body = await req.json();
    const { id, name, category, amount, type, period, rawDate, paymentMethod, status } = body || {};
    if (!id || typeof id !== "string") {
      return NextResponse.json({ error: "Bill id is required" }, { status: 400 });
    }

    const updates: Record<string, any> = { updated_at: new Date().toISOString() };
    if (typeof name === "string" && name.trim()) updates.name = name.trim();
    if (typeof category === "string" && category.trim()) updates.category = category.trim();
    if (amount !== undefined) {
      const numAmount = Number(amount);
      if (!Number.isFinite(numAmount) || numAmount <= 0) {
        return NextResponse.json({ error: "Amount must be positive" }, { status: 400 });
      }
      updates.amount = numAmount;
    }
    if (type === "periodic" || type === "non-periodic") {
      updates.type = type;
      updates.period = type === "periodic" ? (period === "year" ? "year" : "month") : null;
    } else if (period === "month" || period === "year") {
      updates.period = period;
    }
    if (typeof rawDate === "string" && rawDate.trim()) updates.due_date = rawDate.trim().slice(0, 10);
    if (typeof paymentMethod === "string" && paymentMethod.trim()) updates.payment_method = paymentMethod.trim();
    if (status === "paid" || status === "unpaid") updates.status = status;

    const { data, error } = await context.supabase
      .from("bills")
      .update(updates)
      .eq("id", id)
      .eq("workspace_id", context.ws.workspaceId)
      .select("*")
      .maybeSingle();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    if (!data) return NextResponse.json({ error: "Bill not found" }, { status: 404 });

    await invalidateWorkspaceWalletCache(context.ws.workspaceId);
    return NextResponse.json({ persistedInDb: true, bill: mapBillRow(data) });
  } catch {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest) {
  const { context, errorResponse } = await requireWorkspaceContext(req, "bills_write", 30, 60);
  if (errorResponse || !context) return errorResponse!;

  const id = req.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Bill id is required" }, { status: 400 });

  const { data, error } = await context.supabase
    .from("bills")
    .delete()
    .eq("id", id)
    .eq("workspace_id", context.ws.workspaceId)
    .select("id")
    .maybeSingle();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  if (!data) return NextResponse.json({ error: "Bill not found" }, { status: 404 });

  await invalidateWorkspaceWalletCache(context.ws.workspaceId);
  return NextResponse.json({ persistedInDb: true, deletedId: data.id });
}
