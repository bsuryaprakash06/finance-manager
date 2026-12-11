"use client";

import React from "react";
import Link from "next/link";
import { useCurrency } from "@/context/CurrencyContext";
import { useFinanceData, calculateBillDynamicStatus } from "@/context/FinanceDataContext";

export default function PaymentsHistory() {
  const { currencySymbol } = useCurrency();
  const { bills } = useFinanceData();

  const items = bills.slice(0, 5).map((bill) => {
    const dyn = calculateBillDynamicStatus(bill);
    const badgeStatus: "Paid" | "Due" | "Overdue" =
      bill.status === "paid" ? "Paid" : dyn.status === "overdue" ? "Overdue" : "Due";
    return {
      id: bill.id,
      title: bill.name,
      date: bill.dueDate,
      amount: `${currencySymbol}${bill.amount.toLocaleString(undefined, {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
      })}`,
      status: badgeStatus,
    };
  });

  const getBadgeStyle = (status: "Paid" | "Due" | "Overdue") => {
    switch (status) {
      case "Paid":
        return "bg-[#00c957]/15 text-[#00c957] border-[#00c957]/30";
      case "Due":
        return "bg-[#f59e0b]/15 text-[#f59e0b] border-[#f59e0b]/30";
      case "Overdue":
        return "bg-[#ef4444]/15 text-[#ef4444] border-[#ef4444]/30";
    }
  };

  return (
    <div className="bg-black border border-white/[0.08] rounded-3xl p-6 hover:border-white/20 transition-all h-full flex flex-col justify-between shadow-sm">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-sm font-semibold text-white">Payments History</h2>
        <Link
          href="/bills"
          className="text-xs text-[#00c957] hover:underline font-medium cursor-pointer"
        >
          See more
        </Link>
      </div>

      <div className="flex flex-col gap-3.5 my-auto">
        {items.map((item) => (
          <div
            key={item.id}
            className="flex items-center justify-between py-1.5 border-b border-white/[0.05] last:border-0"
          >
            <div className="min-w-0 pr-2">
              <h4 className="text-xs sm:text-sm font-medium text-white truncate">
                {item.title}
              </h4>
              <p className="text-[11px] text-muted-foreground mt-0.5 truncate">{item.date}</p>
            </div>

            <div className="flex flex-col items-end gap-1 shrink-0">
              <span className="text-xs sm:text-sm font-semibold text-white">
                {item.amount}
              </span>
              <span
                className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${getBadgeStyle(
                  item.status
                )}`}
              >
                {item.status}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
