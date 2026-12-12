import { describe, it, expect } from "vitest";
import { computeAmortizationSchedule, detectStatisticalAnomalies } from "@/lib/finance/math";

describe("Loan Amortization & Anomaly Detection Math", () => {
  it("computes accurate monthly EMI and zero remaining balance at end of tenure", () => {
    const result = computeAmortizationSchedule(12000, 12, 12);
    expect(result.schedule).toHaveLength(12);
    expect(result.monthly_installment).toBeCloseTo(1066.19, 1);
    expect(result.total_principal).toBe(12000);
    expect(result.total_interest).toBeGreaterThan(0);
    expect(result.schedule[11].remaining_balance).toBe(0);
  });

  it("handles 0% APR loans cleanly", () => {
    const result = computeAmortizationSchedule(6000, 0, 12);
    expect(result.monthly_installment).toBe(500);
    expect(result.total_interest).toBe(0);
    expect(result.schedule[11].remaining_balance).toBe(0);
  });

  it("flags statistical spending spikes while ignoring transfers", () => {
    const txs = [
      { id: "1", title: "Coffee", amount: 50, category: "Food", type: "expense" },
      { id: "2", title: "Groceries", amount: 120, category: "Food", type: "expense" },
      { id: "3", title: "Fuel", amount: 80, category: "Transport", type: "expense" },
      { id: "4", title: "Dinner", amount: 95, category: "Food", type: "expense" },
      { id: "5", title: "Transfer", amount: 90000, category: "Transfer", type: "transfer" },
      { id: "6", title: "Luxury Purchase", amount: 8500, category: "Shopping", type: "expense" },
    ];

    const anomalies = detectStatisticalAnomalies(txs);
    expect(anomalies.map((a) => a.id)).toEqual(["6"]);
  });
});
