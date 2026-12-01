"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { ArrowUpRight, Receipt, CheckCircle2, AlertTriangle, AlertCircle, Clock } from "lucide-react";
import { useCurrency } from "@/context/CurrencyContext";
import {
  useFinanceData,
  getFinanceIcon,
  calculateBillDynamicStatus,
  BillItem,
} from "@/context/FinanceDataContext";

export default function DashboardBills() {
  const { currencySymbol } = useCurrency();
  const {
    bills,
    togglePayBill,
    totalUpcomingBills,
    overdueBillsCount,
    dueSoonBillsCount,
    periodicBillsTotal,
  } = useFinanceData();

  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setMounted(true), 150);
    return () => clearTimeout(timer);
  }, []);

  // Sort bills: unpaid first (overdue, then due soon, then upcoming), then paid
  const sortedBills = [...bills].sort((a, b) => {
    if (a.status === "paid" && b.status !== "paid") return 1;
    if (a.status !== "paid" && b.status === "paid") return -1;
    const statA = calculateBillDynamicStatus(a);
    const statB = calculateBillDynamicStatus(b);
    return statA.diffDays - statB.diffDays;
  });

  // Display top 4 bills on the Dashboard widget
  const displayBills = sortedBills.slice(0, 4);

  return (
    <div className="bg-black border border-white/[0.08] rounded-3xl p-6 hover:border-white/20 transition-all h-full flex flex-col justify-between shadow-sm">
      {/* Header */}
      <div className="flex items-start justify-between mb-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-sm font-semibold text-white">
              Upcoming Bills
            </h2>
            {overdueBillsCount > 0 && (
              <span className="bg-rose-500/15 text-rose-400 border border-rose-500/25 px-2 py-0.5 rounded-full text-[10px] font-bold animate-pulse">
                {overdueBillsCount} Overdue
              </span>
            )}
            {dueSoonBillsCount > 0 && (
              <span className="bg-amber-500/15 text-amber-400 border border-amber-500/25 px-2 py-0.5 rounded-full text-[10px] font-bold">
                {dueSoonBillsCount} Due Soon
              </span>
            )}
          </div>
          <p className="text-[11px] text-muted-foreground mt-0.5">
            Total upcoming commitments: <span className="font-semibold text-white">{currencySymbol}{totalUpcomingBills.toLocaleString()}</span>
          </p>
        </div>

        <Link
          href="/bills"
          className="text-xs text-[#00c957] hover:underline flex items-center gap-0.5 font-medium transition-colors shrink-0"
        >
          <span>View All</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* Bills List */}
      <div className="flex flex-col gap-3 my-auto">
        {displayBills.map((bill) => {
          const Icon = getFinanceIcon(bill.iconName);
          const dynamicStatus = calculateBillDynamicStatus(bill);
          const isOverdue = dynamicStatus.status === "overdue";
          const isDueSoon = dynamicStatus.status === "due_soon";
          const isPaid = bill.status === "paid";

          return (
            <div
              key={bill.id}
              className="flex items-center justify-between p-3 rounded-2xl bg-[#f7faf8] dark:bg-[#0a180e]/70 border border-black/[0.06] dark:border-white/[0.05] hover:border-black/15 dark:hover:border-white/15 transition-all group"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={`w-9 h-9 rounded-2xl flex items-center justify-center shrink-0 border border-black/5 dark:border-white/5 ${
                    isOverdue
                      ? "bg-rose-500/15 text-rose-400"
                      : isDueSoon
                      ? "bg-amber-500/15 text-amber-400"
                      : isPaid
                      ? "bg-[#00c957]/15 text-[#00c957]"
                      : "bg-[#00c957]/10 text-[#00c957]"
                  }`}
                >
                  <Icon className="w-4 h-4 stroke-[2]" />
                </div>
                <div className="min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="text-xs font-semibold text-white group-hover:text-[#00c957] transition-colors truncate">
                      {bill.name}
                    </span>
                  </div>
                  <div className="flex items-center gap-2 text-[11px] text-muted-foreground">
                    <span className="truncate">{bill.paymentMethod}</span>
                    <span>•</span>
                    <span
                      className={`font-medium ${
                        isOverdue
                          ? "text-rose-400 font-semibold"
                          : isDueSoon
                          ? "text-amber-400 font-semibold"
                          : isPaid
                          ? "text-[#00c957]"
                          : "text-muted-foreground"
                      }`}
                    >
                      {dynamicStatus.dynamicLabel}
                    </span>
                  </div>
                </div>
              </div>

              {/* Amount & Quick Pay Action */}
              <div className="flex items-center gap-3 shrink-0 ml-3">
                <div className="text-right">
                  <div className="text-xs font-bold text-white tracking-tight">
                    {currencySymbol}{bill.amount.toFixed(2)}
                  </div>
                  <div className="text-[10px] text-muted-foreground">
                    {bill.type === "periodic" ? `/${bill.period || "mo"}` : "One-time"}
                  </div>
                </div>

                <button
                  onClick={() => togglePayBill(bill.id)}
                  className={`px-3 py-1.5 rounded-xl text-[11px] font-bold transition-all cursor-pointer active:scale-95 ${
                    isPaid
                      ? "bg-[#00c957]/15 text-[#00c957] border border-[#00c957]/30 hover:bg-[#00c957]/25"
                      : isOverdue
                      ? "bg-rose-500 hover:bg-rose-600 text-white shadow-md shadow-rose-500/20"
                      : isDueSoon
                      ? "bg-amber-500 hover:bg-amber-600 text-black shadow-md shadow-amber-500/20"
                      : "bg-[#00c957] hover:bg-[#00b04c] text-black shadow-md shadow-[#00c957]/20"
                  }`}
                  title={isPaid ? "Mark as Unpaid" : "Mark as Paid"}
                >
                  {isPaid ? "Paid ✓" : "Pay"}
                </button>
              </div>
            </div>
          );
        })}
      </div>

      {/* Footer Info */}
      <div className="pt-3 mt-3 border-t border-white/[0.05] flex items-center justify-between text-[11px] text-muted-foreground">
        <span>Recurring Subscriptions:</span>
        <span className="font-semibold text-white">
          {currencySymbol}{periodicBillsTotal.toFixed(2)} / month
        </span>
      </div>
    </div>
  );
}