export interface AmortizationRow {
  month: number;
  payment: number;
  principal: number;
  interest: number;
  remaining_balance: number;
}

export interface AmortizationScheduleResult {
  monthly_installment: number;
  total_principal: number;
  total_interest: number;
  total_payable: number;
  schedule: AmortizationRow[];
}

export interface AnomalyItem {
  id?: string;
  title: string;
  amount: number;
  category: string;
  reason: string;
}

/**
 * Computes monthly EMI and month-by-month principal/interest amortization schedule.
 * Matches ml_service/services/loan_math.py output shape.
 */
export function computeAmortizationSchedule(
  principal: number,
  annualInterestRatePercent: number,
  tenureMonths: number
): AmortizationScheduleResult {
  if (!Number.isFinite(principal) || principal <= 0 || !Number.isFinite(tenureMonths) || tenureMonths <= 0) {
    return {
      monthly_installment: 0,
      total_principal: 0,
      total_interest: 0,
      total_payable: 0,
      schedule: [],
    };
  }

  const safeTenure = Math.floor(tenureMonths);
  const safeApr = Number.isFinite(annualInterestRatePercent) && annualInterestRatePercent >= 0 ? annualInterestRatePercent : 0;
  const monthlyRate = safeApr / 100 / 12;

  let emi: number;
  let totalInterest: number;

  if (monthlyRate === 0) {
    emi = principal / safeTenure;
    totalInterest = 0;
  } else {
    const factor = Math.pow(1 + monthlyRate, safeTenure);
    emi = (principal * (monthlyRate * factor)) / (factor - 1);
    totalInterest = emi * safeTenure - principal;
  }

  const schedule: AmortizationRow[] = [];
  let balance = principal;

  for (let m = 1; m <= safeTenure; m++) {
    const interestForMonth = balance * monthlyRate;
    const principalForMonth = emi - interestForMonth;
    balance = Math.max(0, balance - principalForMonth);

    schedule.push({
      month: m,
      payment: Math.round(emi * 100) / 100,
      principal: Math.round(principalForMonth * 100) / 100,
      interest: Math.round(interestForMonth * 100) / 100,
      remaining_balance: Math.round(balance * 100) / 100,
    });
  }

  return {
    monthly_installment: Math.round(emi * 100) / 100,
    total_principal: Math.round(principal * 100) / 100,
    total_interest: Math.round(totalInterest * 100) / 100,
    total_payable: Math.round(emi * safeTenure * 100) / 100,
    schedule,
  };
}

/**
 * Statistical z-score / IQR fallback anomaly detector when Python IsolationForest service is offline.
 */
export function detectStatisticalAnomalies(
  transactions: Array<{ id?: string; title?: string; amount: number; category?: string; type?: string }>
): AnomalyItem[] {
  const valid = transactions.filter(
    (t) => Number.isFinite(Number(t.amount)) && Number(t.amount) > 0 && t.type !== "transfer"
  );
  if (valid.length < 4) return [];

  const amounts = valid.map((t) => Number(t.amount));
  const mean = amounts.reduce((a, b) => a + b, 0) / amounts.length;
  const variance = amounts.reduce((sum, x) => sum + Math.pow(x - mean, 2), 0) / amounts.length;
  const stdDev = Math.sqrt(variance);

  const sorted = [...amounts].sort((a, b) => a - b);
  const q1 = sorted[Math.floor(sorted.length * 0.25)];
  const q3 = sorted[Math.floor(sorted.length * 0.75)];
  const iqrThreshold = q3 + 1.5 * (q3 - q1);
  const zThreshold = mean + 1.8 * stdDev;
  const threshold = Math.max(iqrThreshold, zThreshold);

  return valid
    .filter((t) => Number(t.amount) > threshold && Number(t.amount) > mean * 1.5)
    .map((t) => ({
      id: t.id,
      title: t.title || "Unknown Transaction",
      amount: Number(t.amount),
      category: t.category || "General",
      reason: `Amount (${Number(t.amount).toLocaleString()}) significantly exceeds typical transaction average (${Math.round(mean).toLocaleString()}).`,
    }));
}
