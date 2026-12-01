"use client";

import React from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { useCurrency } from "@/context/CurrencyContext";
import { useFinanceData, getFinanceIcon } from "@/context/FinanceDataContext";

export default function TransactionHistory() {
  const { currencySymbol, currency } = useCurrency();
  const { walletTransactions } = useFinanceData();

  const recentRows = walletTransactions.slice(0, 5);

  return (
    <div className="bg-black border border-white/[0.08] rounded-3xl p-6 hover:border-white/20 transition-all shadow-sm">
      <div className="flex items-center justify-between mb-5">
        <h2 className="text-base font-bold text-white tracking-tight">
          Transaction History
        </h2>
        <Link
          href="/wallets"
          className="text-xs text-[#00c957] hover:underline flex items-center gap-0.5 font-medium transition-colors"
        >
          <span>View Wallets</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* Table Headers */}
      <div className="grid grid-cols-12 gap-3 px-4 pb-3 text-xs font-medium text-muted-foreground border-b border-black/[0.08] dark:border-white/[0.06]">
        <div className="col-span-4 md:col-span-3">Category</div>
        <div className="col-span-2 hidden sm:block">Time</div>
        <div className="col-span-5 sm:col-span-3 md:col-span-4">Description</div>
        <div className="col-span-3 sm:col-span-3 md:col-span-2 text-right">Amount</div>
        <div className="col-span-1 hidden md:block text-right">Currency</div>
      </div>

      {/* Table Rows */}
      <div className="flex flex-col gap-2.5 mt-3">
        {recentRows.map((tx) => {
          const isTransfer = tx.txType === "transfer";
          const Icon = getFinanceIcon(
            tx.iconName || (isTransfer ? "sparkles" : tx.isExpense ? "shopping" : "bank")
          );
          const iconBg = isTransfer
            ? "bg-blue-500/15 border-blue-500/30 text-blue-600 dark:text-blue-400"
            : tx.isExpense
            ? "bg-rose-500/15 border-rose-500/30 text-rose-600 dark:text-rose-400"
            : "bg-[#00c957]/15 border-[#00c957]/30 text-emerald-700 dark:text-[#00c957]";

          const amountPrefix = isTransfer ? "" : tx.isExpense ? "-" : "+";

          return (
            <div
              key={tx.id}
              className="grid grid-cols-12 gap-3 items-center px-4 py-3 bg-[#f8faf9] dark:bg-[#080c09] hover:bg-[#edf3ef] dark:hover:bg-[#101712] border border-black/[0.06] dark:border-white/[0.05] hover:border-black/10 dark:hover:border-white/10 rounded-2xl transition-all"
            >
              {/* Category */}
              <div className="col-span-4 md:col-span-3 flex items-center gap-2.5 min-w-0">
                <div
                  className={`w-7 h-7 rounded-full flex items-center justify-center border shrink-0 ${iconBg}`}
                >
                  <Icon className="w-3.5 h-3.5" />
                </div>
                <span className="text-xs sm:text-sm font-medium text-slate-900 dark:text-white truncate">
                  {tx.category || tx.title}
                </span>
              </div>

              {/* Time */}
              <div className="col-span-2 hidden sm:block text-xs text-muted-foreground truncate">
                {tx.time}
              </div>

              {/* Description */}
              <div className="col-span-5 sm:col-span-3 md:col-span-4 text-xs sm:text-sm text-slate-600 dark:text-[#cbd5e1] truncate font-normal">
                {tx.title} — {tx.desc}
              </div>

              {/* Amount */}
              <div
                className={`col-span-3 sm:col-span-3 md:col-span-2 text-right whitespace-nowrap text-xs sm:text-sm font-semibold ${
                  isTransfer
                    ? "text-blue-600 dark:text-blue-400"
                    : tx.isExpense
                    ? "text-rose-600 dark:text-rose-400"
                    : "text-emerald-600 dark:text-[#00c957]"
                }`}
              >
                {amountPrefix}{currencySymbol}
                {tx.amount.toLocaleString(undefined, {
                  minimumFractionDigits: 2,
                  maximumFractionDigits: 2,
                })}
              </div>

              {/* Currency */}
              <div className="col-span-1 hidden md:block text-right text-xs text-muted-foreground font-semibold">
                {currency}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
