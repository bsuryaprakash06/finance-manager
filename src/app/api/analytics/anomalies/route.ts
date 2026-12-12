import { NextRequest, NextResponse } from "next/server";
import { cache } from "@/lib/redis/client";
import { enforceResponseRateLimit } from "@/lib/redis/rateLimit";
import { createServerSupabaseClient } from "@/lib/supabase/server";
import { getAuthenticatedSession, resolveUserWorkspace } from "@/lib/db/workspace";
import { detectStatisticalAnomalies } from "@/lib/finance/math";

export async function POST(req: NextRequest) {
  const { limitedResponse } = await enforceResponseRateLimit(req, "analytics_anomalies", 30, 60);
  if (limitedResponse) return limitedResponse;

  const session = await getAuthenticatedSession(req);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const { transactions, contamination = 0.05 } = body || {};
    const parsedContam = Number(contamination);
    const safeContam =
      Number.isFinite(parsedContam) && parsedContam > 0 && parsedContam <= 0.5 ? parsedContam : 0.05;

    const ws = await resolveUserWorkspace(session);
    const workspaceId = ws?.workspaceId || `user:${session.username}`;
    const cacheKey = `cache:ml:anomalies:${workspaceId}`;

    if (!Array.isArray(transactions) || transactions.length === 0) {
      const cached = await cache.get(cacheKey);
      if (cached) return NextResponse.json({ source: "cache", data: cached });
    }

    let txData = Array.isArray(transactions) ? transactions : [];
    if (txData.length === 0 && ws) {
      const supabase = createServerSupabaseClient(false);
      if (supabase) {
        const { data: dbTxs, error: txErr } = await supabase
          .from("transactions")
          .select("id, title, amount, type, category, transaction_date")
          .eq("workspace_id", ws.workspaceId)
          .order("transaction_date", { ascending: false })
          .limit(100);

        if (txErr) {
          return NextResponse.json({ error: txErr.message }, { status: 500 });
        }
        if (dbTxs && dbTxs.length > 0) {
          txData = dbTxs.map((t: any) => ({
            id: t.id,
            title: t.title || t.category || "Transaction",
            amount: Number(t.amount) || 0,
            type: t.type,
            category: t.category || "General",
            date: t.transaction_date,
          }));
        }
      }
    }

    const pythonServiceUrl = process.env.PYTHON_ML_SERVICE_URL || "http://localhost:8000";
    const mlSecret = process.env.ML_SERVICE_SECRET || "";

    try {
      const response = await fetch(`${pythonServiceUrl}/api/v1/detect/anomalies`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(mlSecret ? { "X-ML-Secret": mlSecret } : {}),
        },
        body: JSON.stringify({
          workspace_id: workspaceId,
          transactions: txData,
          contamination: safeContam,
        }),
        signal: AbortSignal.timeout(5000),
      });

      if (response.ok) {
        const mlResult = await response.json();
        await cache.set(cacheKey, mlResult, 600);
        return NextResponse.json({ source: "python_ml_service", data: mlResult });
      }
    } catch {
      // Fallback to TypeScript statistical outlier detection
    }

    const items = detectStatisticalAnomalies(txData);
    const fallbackResult = {
      workspace_id: workspaceId,
      anomalies_detected: items.length,
      items,
    };
    await cache.set(cacheKey, fallbackResult, 300);
    return NextResponse.json({ source: "statistical_fallback", data: fallbackResult });
  } catch (error: any) {
    return NextResponse.json({ error: error?.message || "Internal server error" }, { status: 500 });
  }
}
