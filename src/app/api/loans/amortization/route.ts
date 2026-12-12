import { NextRequest, NextResponse } from "next/server";
import { enforceResponseRateLimit } from "@/lib/redis/rateLimit";
import { getAuthenticatedSession } from "@/lib/db/workspace";
import { computeAmortizationSchedule } from "@/lib/finance/math";

export async function POST(req: NextRequest) {
  const { limitedResponse } = await enforceResponseRateLimit(req, "loans_amortization", 60, 60);
  if (limitedResponse) return limitedResponse;

  const session = await getAuthenticatedSession(req);
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const body = await req.json();
    const principal = Number(body?.principal);
    const interestRate = Number(body?.interest_rate ?? 0);
    const tenureMonths = Number(body?.tenure_months);

    if (
      !Number.isFinite(principal) ||
      principal <= 0 ||
      !Number.isFinite(interestRate) ||
      interestRate < 0 ||
      !Number.isFinite(tenureMonths) ||
      tenureMonths < 1 ||
      tenureMonths > 600
    ) {
      return NextResponse.json(
        { error: "Valid principal (>0), interest_rate (>=0), and tenure_months (1..600) are required" },
        { status: 400 }
      );
    }

    const safeTenure = Math.floor(tenureMonths);
    const pythonServiceUrl = process.env.PYTHON_ML_SERVICE_URL || "http://localhost:8000";
    const mlSecret = process.env.ML_SERVICE_SECRET || "";

    try {
      const response = await fetch(`${pythonServiceUrl}/api/v1/loans/amortization`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          ...(mlSecret ? { "X-ML-Secret": mlSecret } : {}),
        },
        body: JSON.stringify({
          principal,
          interest_rate: interestRate,
          tenure_months: safeTenure,
        }),
        signal: AbortSignal.timeout(5000),
      });

      if (response.ok) {
        const mlSchedule = await response.json();
        return NextResponse.json({ source: "python_ml_service", data: mlSchedule });
      }
    } catch {
      // Fallback to TypeScript amortization formula
    }

    const fallback = computeAmortizationSchedule(principal, interestRate, safeTenure);
    return NextResponse.json({ source: "statistical_fallback", data: fallback });
  } catch (error: any) {
    return NextResponse.json({ error: error?.message || "Invalid request payload" }, { status: 400 });
  }
}
