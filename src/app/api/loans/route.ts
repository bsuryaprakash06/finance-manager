import { NextRequest, NextResponse } from "next/server";
import { requireWorkspaceContext } from "@/lib/db/apiHandler";
import { invalidateWorkspaceWalletCache } from "@/lib/db/workspace";

function toDbLoanType(type?: string): "loan" | "borrowing" | "lending" {
  if (type === "borrowing" || type === "lending") return type;
  return "loan";
}

function toDbLoanStatus(status?: string): "active" | "near_payoff" | "paid_off" {
  if (status === "paid_off" || status === "completed") return "paid_off";
  if (status === "near_payoff") return "near_payoff";
  return "active";
}

function mapLoanRow(l: any) {
  return {
    id: l.id,
    type: l.type,
    loanType: l.type === "loan" ? l.title_or_counterparty : undefined,
    lenderName: l.type !== "loan" ? l.title_or_counterparty : undefined,
    amount: Number(l.principal_amount) || 0,
    interestPercentage: Number(l.interest_rate_apr) || 0,
    dueDate: l.due_date || "End of Month",
    alreadyPaidAmount: Number(l.already_paid_amount) || 0,
    totalAmount: Number(l.total_amount) || 0,
    status: l.status === "paid_off" ? "completed" : l.status || "active",
  };
}

export async function GET(req: NextRequest) {
  const { context, errorResponse } = await requireWorkspaceContext(req, "loans_get", 60, 60);
  if (errorResponse || !context) return errorResponse!;

  const { data, error } = await context.supabase
    .from("loans")
    .select("*")
    .eq("workspace_id", context.ws.workspaceId)
    .order("created_at", { ascending: false });

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  return NextResponse.json({ configured: true, loans: (data || []).map(mapLoanRow) });
}

export async function POST(req: NextRequest) {
  const { context, errorResponse } = await requireWorkspaceContext(req, "loans_write", 30, 60);
  if (errorResponse || !context) return errorResponse!;

  try {
    const body = await req.json();
    const {
      type,
      loanType,
      lenderName,
      amount,
      interestPercentage,
      dueDate,
      alreadyPaidAmount,
      totalAmount,
      status,
    } = body || {};

    const principal = Number(amount);
    const total = Number(totalAmount ?? principal);
    const paid = Number(alreadyPaidAmount ?? 0);
    const apr = Number(interestPercentage ?? 0);
    const title = String(loanType || lenderName || "").trim();

    if (!title || !Number.isFinite(principal) || principal <= 0 || !Number.isFinite(total) || total <= 0) {
      return NextResponse.json({ error: "Valid title/counterparty and positive principal/total amount required" }, { status: 400 });
    }

    const { data, error } = await context.supabase
      .from("loans")
      .insert({
        workspace_id: context.ws.workspaceId,
        type: toDbLoanType(type),
        title_or_counterparty: title,
        principal_amount: principal,
        interest_rate_apr: Number.isFinite(apr) && apr >= 0 ? apr : 0,
        already_paid_amount: Number.isFinite(paid) && paid >= 0 ? paid : 0,
        total_amount: total,
        due_date: typeof dueDate === "string" && dueDate.trim() ? dueDate.trim() : "End of Month",
        status: toDbLoanStatus(status),
      })
      .select("*")
      .single();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    await invalidateWorkspaceWalletCache(context.ws.workspaceId);
    return NextResponse.json({ persistedInDb: true, loan: mapLoanRow(data) });
  } catch {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }
}

export async function PATCH(req: NextRequest) {
  const { context, errorResponse } = await requireWorkspaceContext(req, "loans_write", 30, 60);
  if (errorResponse || !context) return errorResponse!;

  try {
    const body = await req.json();
    const { id, paymentAmount, type, loanType, lenderName, amount, interestPercentage, dueDate, alreadyPaidAmount, totalAmount, status } = body || {};
    if (!id || typeof id !== "string") {
      return NextResponse.json({ error: "Loan id is required" }, { status: 400 });
    }

    if (paymentAmount !== undefined) {
      const addAmt = Number(paymentAmount);
      if (!Number.isFinite(addAmt) || addAmt <= 0) {
        return NextResponse.json({ error: "Payment amount must be positive" }, { status: 400 });
      }
      const { data: existing, error: fetchErr } = await context.supabase
        .from("loans")
        .select("*")
        .eq("id", id)
        .eq("workspace_id", context.ws.workspaceId)
        .maybeSingle();

      if (fetchErr) return NextResponse.json({ error: fetchErr.message }, { status: 500 });
      if (!existing) return NextResponse.json({ error: "Loan not found" }, { status: 404 });

      const totalVal = Number(existing.total_amount) || 0;
      const nextPaid = Math.min(totalVal, (Number(existing.already_paid_amount) || 0) + addAmt);
      const nextStatus = nextPaid >= totalVal ? "paid_off" : nextPaid / (totalVal || 1) > 0.75 ? "near_payoff" : "active";

      const { data: updated, error: updErr } = await context.supabase
        .from("loans")
        .update({
          already_paid_amount: nextPaid,
          status: nextStatus,
          updated_at: new Date().toISOString(),
        })
        .eq("id", id)
        .eq("workspace_id", context.ws.workspaceId)
        .select("*")
        .single();

      if (updErr) return NextResponse.json({ error: updErr.message }, { status: 500 });

      await context.supabase.from("loan_payments").insert({
        loan_id: id,
        payment_amount: addAmt,
      });

      await invalidateWorkspaceWalletCache(context.ws.workspaceId);
      return NextResponse.json({ persistedInDb: true, loan: mapLoanRow(updated) });
    }

    const updates: Record<string, any> = { updated_at: new Date().toISOString() };
    if (type) updates.type = toDbLoanType(type);
    const title = loanType ?? lenderName;
    if (typeof title === "string" && title.trim()) updates.title_or_counterparty = title.trim();
    if (amount !== undefined && Number.isFinite(Number(amount))) updates.principal_amount = Number(amount);
    if (interestPercentage !== undefined && Number.isFinite(Number(interestPercentage))) updates.interest_rate_apr = Number(interestPercentage);
    if (alreadyPaidAmount !== undefined && Number.isFinite(Number(alreadyPaidAmount))) updates.already_paid_amount = Number(alreadyPaidAmount);
    if (totalAmount !== undefined && Number.isFinite(Number(totalAmount))) updates.total_amount = Number(totalAmount);
    if (typeof dueDate === "string" && dueDate.trim()) updates.due_date = dueDate.trim();
    if (status) updates.status = toDbLoanStatus(status);

    const { data, error } = await context.supabase
      .from("loans")
      .update(updates)
      .eq("id", id)
      .eq("workspace_id", context.ws.workspaceId)
      .select("*")
      .maybeSingle();

    if (error) return NextResponse.json({ error: error.message }, { status: 500 });
    if (!data) return NextResponse.json({ error: "Loan not found" }, { status: 404 });

    await invalidateWorkspaceWalletCache(context.ws.workspaceId);
    return NextResponse.json({ persistedInDb: true, loan: mapLoanRow(data) });
  } catch {
    return NextResponse.json({ error: "Invalid request payload" }, { status: 400 });
  }
}

export async function DELETE(req: NextRequest) {
  const { context, errorResponse } = await requireWorkspaceContext(req, "loans_write", 30, 60);
  if (errorResponse || !context) return errorResponse!;

  const id = req.nextUrl.searchParams.get("id");
  if (!id) return NextResponse.json({ error: "Loan id is required" }, { status: 400 });

  const { data, error } = await context.supabase
    .from("loans")
    .delete()
    .eq("id", id)
    .eq("workspace_id", context.ws.workspaceId)
    .select("id")
    .maybeSingle();

  if (error) return NextResponse.json({ error: error.message }, { status: 500 });
  if (!data) return NextResponse.json({ error: "Loan not found" }, { status: 404 });

  await invalidateWorkspaceWalletCache(context.ws.workspaceId);
  return NextResponse.json({ persistedInDb: true, deletedId: data.id });
}
