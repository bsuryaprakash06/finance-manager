"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import {
  ArrowUpRight,
  Landmark,
  Handshake,
  Coins,
  TrendingDown,
  TrendingUp,
  Percent,
} from "lucide-react";
import { useCurrency } from "@/context/CurrencyContext";
import { useFinanceData, LoanRecord } from "@/context/FinanceDataContext";

export default function DashboardLoans() {
  const { currencySymbol } = useCurrency();
  const {
    loans,
    totalLiabilities,
    totalLiabilitiesRemaining,
    totalLiabilitiesPaid,
    totalBorrowing,
    totalLending,
  } = useFinanceData();

  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setMounted(true), 150);
    return () => clearTimeout(timer);
  }, []);

  // Display top 3 representative records: 1 bank loan, 1 private borrowing, 1 capital lending
  const displayRecords = loans.slice(0, 3);

  return (
    <div className="bg-black border border-white/[0.08] rounded-3xl p-6 hover:border-white/20 transition-all h-full flex flex-col justify-between shadow-sm">
      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold text-white">
              Loans &amp; Lending Overview
            </h2>
            <span className="bg-purple-500/15 text-purple-400 border border-purple-500/25 px-2 py-0.5 rounded-full text-[10px] font-bold">
              {loans.length} Accounts
            </span>
          </div>
          <p className="text-[11px] text-muted-foreground mt-0.5">
            Total liabilities: <span className="font-semibold text-rose-400">{currencySymbol}{totalLiabilitiesRemaining.toLocaleString()}</span> remaining
          </p>
        </div>

        <Link
          href="/loans"
          className="text-xs text-[#00c957] hover:underline flex items-center gap-0.5 font-medium transition-colors shrink-0"
        >
          <span>View All</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* 3 Metric Mini Pills */}
      <div className="grid grid-cols-3 gap-2.5 mb-4">
        <div className="p-2.5 rounded-2xl bg-[#f7faf8] dark:bg-[#0a180e] border border-black/[0.06] dark:border-white/[0.05]">
          <span className="text-[10px] text-muted-foreground block truncate">Total Debt</span>
          <span className="text-xs font-bold text-slate-900 dark:text-white block mt-0.5 truncate">
            {currencySymbol}{totalLiabilities.toLocaleString()}
          </span>
        </div>
        <div className="p-2.5 rounded-2xl bg-[#f7faf8] dark:bg-[#0a180e] border border-black/[0.06] dark:border-white/[0.05]">
          <span className="text-[10px] text-purple-700 dark:text-purple-300 font-medium block truncate">Private Debt</span>
          <span className="text-xs font-bold text-purple-700 dark:text-purple-400 block mt-0.5 truncate">
            {currencySymbol}{totalBorrowing.toLocaleString()}
          </span>
        </div>
        <div className="p-2.5 rounded-2xl bg-[#f7faf8] dark:bg-[#0a180e] border border-black/[0.06] dark:border-white/[0.05]">
          <span className="text-[10px] text-emerald-700 dark:text-[#00c957] font-medium block truncate">Capital Lending</span>
          <span className="text-xs font-bold text-emerald-700 dark:text-[#00c957] block mt-0.5 truncate">
            {currencySymbol}{totalLending.toLocaleString()}
          </span>
        </div>
      </div>

      {/* Active Records List */}
      <div className="flex flex-col gap-3 my-auto">
        {displayRecords.map((rec) => {
          const isLending = rec.type === "lending";
          const isBorrowing = rec.type === "borrowing";
          const displayName = rec.loanType || rec.lenderName || "Loan Account";
          const remaining = Math.max(0, rec.totalAmount - rec.alreadyPaidAmount);
          const pct =
            rec.totalAmount > 0
              ? Math.min(100, Math.round((rec.alreadyPaidAmount / rec.totalAmount) * 100))
              : 0;

          return (
            <Link
              key={rec.id}
              href="/loans"
              className="p-3 rounded-2xl bg-[#f7faf8] dark:bg-[#0a180e]/70 border border-black/[0.06] dark:border-white/[0.05] hover:border-black/15 dark:hover:border-white/15 transition-all block group cursor-pointer"
            >
              <div className="flex items-center justify-between mb-2">
                <div className="flex items-center gap-2.5 min-w-0">
                  <div
                    className={`w-7 h-7 rounded-xl flex items-center justify-center shrink-0 border border-black/5 dark:border-white/5 ${
                      isLending
                        ? "bg-[#00c957]/15 text-[#00c957]"
                        : isBorrowing
                        ? "bg-purple-500/15 text-purple-400"
                        : "bg-blue-500/15 text-blue-400"
                    }`}
                  >
                    {isLending ? (
                      <Coins className="w-3.5 h-3.5" />
                    ) : isBorrowing ? (
                      <Handshake className="w-3.5 h-3.5" />
                    ) : (
                      <Landmark className="w-3.5 h-3.5" />
                    )}
                  </div>
                  <div className="min-w-0">
                    <span className="text-xs font-semibold text-white group-hover:text-[#00c957] transition-colors truncate block">
                      {displayName}
                    </span>
                    <span className="text-[10px] text-muted-foreground">
                      {isLending ? "Lending Receivable" : isBorrowing ? "Personal Borrowing" : "Bank Loan"} • {rec.interestPercentage}% APR
                    </span>
                  </div>
                </div>

                <div className="text-right shrink-0 ml-2">
                  <div className="text-xs font-bold text-white tracking-tight">
                    {currencySymbol}{remaining.toLocaleString()}
                  </div>
                  <div className="text-[10px] text-muted-foreground">
                    {pct}% {isLending ? "collected" : "paid"}
                  </div>
                </div>
              </div>

              {/* Progress bar */}
              <div className="w-full bg-[#16271c] h-1.5 rounded-full overflow-hidden">
                <div
                  className={`h-full rounded-full transition-all duration-1000 ease-out ${
                    isLending ? "bg-[#00c957]" : isBorrowing ? "bg-purple-400" : "bg-blue-400"
                  }`}
                  style={{
                    width: mounted ? `${pct}%` : "0%",
                  }}
                />
              </div>
            </Link>
          );
        })}
      </div>

      {/* Footer Info */}
      <div className="pt-3 mt-3 border-t border-white/[0.05] flex items-center justify-between text-[11px] text-muted-foreground">
        <span>Total Paid Off Across Liabilities:</span>
        <span className="font-semibold text-[#00c957]">
          {currencySymbol}{totalLiabilitiesPaid.toLocaleString()}
        </span>
      </div>
    </div>
  );
}
