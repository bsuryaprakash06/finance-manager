"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { useCurrency } from "@/context/CurrencyContext";
import { useFinanceData, getFinanceIcon } from "@/context/FinanceDataContext";

export default function MonthlyBudgets() {
  const { currencySymbol } = useCurrency();
  const { budgets, totalBudgetAllocated, totalBudgetSpent } = useFinanceData();
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setMounted(true);
    }, 200);
    return () => clearTimeout(timer);
  }, []);

  // Display top 4 budgets on the dashboard widget
  const displayBudgets = budgets.slice(0, 4);

  return (
    <div className="bg-black border border-white/[0.08] rounded-3xl p-6 hover:border-white/20 transition-all h-full flex flex-col justify-between shadow-sm">
      <div className="flex items-center justify-between mb-4">
        <div>
          <h2 className="text-sm font-semibold text-white">
            Monthly Budgets
          </h2>
          <p className="text-[11px] text-muted-foreground mt-0.5">
            {currencySymbol}{totalBudgetSpent.toLocaleString()} of {currencySymbol}{totalBudgetAllocated.toLocaleString()} allocated
          </p>
        </div>
        <Link
          href="/budgets"
          className="text-xs text-[#00c957] hover:underline flex items-center gap-0.5 font-medium transition-colors"
        >
          <span>Manage</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      <div className="flex flex-col gap-3.5 my-auto">
        {displayBudgets.map((item, idx) => {
          const Icon = getFinanceIcon(item.iconName);
          const percentage =
            item.allocated > 0 ? Math.min(100, Math.round((item.spent / item.allocated) * 100)) : 0;

          return (
            <Link
              key={item.id}
              href="/budgets"
              className="flex flex-col gap-1.5 group cursor-pointer"
            >
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2.5">
                  <div
                    className={`w-7 h-7 rounded-full flex items-center justify-center border border-white/5 shrink-0 transition-transform group-hover:scale-110 ${item.bgColor}`}
                  >
                    <Icon className="w-3.5 h-3.5" />
                  </div>
                  <span className="text-xs sm:text-sm font-medium text-white group-hover:text-[#00c957] transition-colors truncate max-w-[130px]">
                    {item.name}
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground font-medium">
                    {currencySymbol}{item.spent.toLocaleString()} / {currencySymbol}{item.allocated.toLocaleString()}
                  </span>
                  <span className="text-[10px] text-muted-foreground/80 font-semibold w-7 text-right">
                    {percentage}%
                  </span>
                </div>
              </div>

              {/* Animated Progress Bar */}
              <div className="w-full h-1.5 bg-[#142319] rounded-full overflow-hidden">
                <div
                  className="h-full rounded-full transition-all duration-1000 ease-out"
                  style={{
                    backgroundColor: item.color || "#00c957",
                    width: mounted ? `${percentage}%` : "0%",
                    transitionDelay: `${idx * 100}ms`,
                  }}
                />
              </div>
            </Link>
          );
        })}
      </div>
    </div>
  );
}
