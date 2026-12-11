"use client";

import React, { useState, useEffect } from "react";
import { useCurrency } from "@/context/CurrencyContext";
import { useFinanceData } from "@/context/FinanceDataContext";

export default function MonthlyExpenses() {
  const { currencySymbol } = useCurrency();
  const { budgets, totalBudgetSpent } = useFinanceData();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setMounted(true);
    }, 250);
    return () => clearTimeout(timer);
  }, []);

  const totalSpent = totalBudgetSpent > 0 ? totalBudgetSpent : 1;
  const categories = budgets.slice(0, 7).map((b) => ({
    id: b.id,
    name: b.name.split("&")[0].trim(),
    amount: b.spent,
    percentage: totalBudgetSpent > 0 ? Math.max(1, Math.round((b.spent / totalSpent) * 100)) : 0,
    color: b.color || "#00c957",
  }));

  return (
    <div className="bg-black border border-white/[0.08] rounded-3xl p-6 hover:border-white/20 transition-all h-full flex flex-col justify-between shadow-sm">
      <h2 className="text-sm font-semibold text-white mb-3">
        Monthly Expenses
      </h2>

      {/* Multi-segment animated horizontal progress bar */}
      <div className="w-full h-2 rounded-full overflow-hidden flex gap-0.5 bg-[#142319] mb-4">
        {categories.map((cat, idx) => (
          <div
            key={cat.id}
            style={{
              width: mounted ? `${cat.percentage}%` : "0%",
              backgroundColor: cat.color,
              transition: `width 1.2s cubic-bezier(0.25, 1, 0.5, 1) ${idx * 80}ms`,
            }}
            className="h-full first:rounded-l-full last:rounded-r-full transition-all hover:opacity-90"
            title={`${cat.name}: ${cat.percentage}%`}
          />
        ))}
      </div>

      {/* List Breakdown */}
      <div className="flex flex-col gap-2.5">
        {categories.map((cat) => (
          <div key={cat.id} className="flex items-center justify-between text-xs hover:bg-white/[0.03] p-1 rounded-lg transition-colors">
            <div className="flex items-center gap-2 min-w-0">
              <span
                className="w-2 h-2 rounded-full shrink-0"
                style={{ backgroundColor: cat.color }}
              />
              <span className="text-[#a4b8ab] font-medium truncate">{cat.name}</span>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <span className="font-semibold text-white">{currencySymbol}{cat.amount.toLocaleString()}</span>
              <span className="text-[#627768] w-7 text-right">{cat.percentage}%</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
