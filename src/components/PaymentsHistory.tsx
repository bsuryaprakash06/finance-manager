"use client";

import React from "react";

interface PaymentItem {
  id: string;
  title: string;
  date: string;
  amount: string;
  status?: "Paid" | "Due" | "Cancel";
}

const payments: PaymentItem[] = [
  {
    id: "p-1",
    title: "Electricity",
    date: "5 January 2024",
    amount: "+450.00",
    status: "Paid",
  },
  {
    id: "p-2",
    title: "Internet",
    date: "5 January 2024",
    amount: "+450.00",
    status: "Due",
  },
  {
    id: "p-3",
    title: "Apple Music",
    date: "5 January 2024",
    amount: "+450.00",
    status: "Cancel",
  },
  {
    id: "p-4",
    title: "Groceries",
    date: "5 January 2024",
    amount: "+450.00",
  },
  {
    id: "p-5",
    title: "Netflix",
    date: "5 January 2024",
    amount: "+199.00",
    status: "Paid",
  },
];

export default function PaymentsHistory() {
  const getBadgeStyle = (status?: "Paid" | "Due" | "Cancel") => {
    switch (status) {
      case "Paid":
        return "bg-[#00c957]/15 text-[#00c957] border-[#00c957]/30";
      case "Due":
        return "bg-[#f59e0b]/15 text-[#f59e0b] border-[#f59e0b]/30";
      case "Cancel":
        return "bg-[#ef4444]/15 text-[#ef4444] border-[#ef4444]/30";
      default:
        return "";
    }
  };

  return (
    <div className="bg-black border border-white/[0.08] rounded-3xl p-6 hover:border-white/20 transition-all h-full flex flex-col justify-between shadow-sm">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-sm font-semibold text-white">Payments History</h2>
        <button
          type="button"
          className="text-xs text-[#00c957] hover:underline font-medium cursor-pointer"
        >
          See more
        </button>
      </div>

      <div className="flex flex-col gap-3.5 my-auto">
        {payments.map((item) => (
          <div
            key={item.id}
            className="flex items-center justify-between py-1.5 border-b border-white/[0.05] last:border-0"
          >
            <div>
              <h4 className="text-xs sm:text-sm font-medium text-white">
                {item.title}
              </h4>
              <p className="text-[11px] text-muted-foreground mt-0.5">{item.date}</p>
            </div>

            <div className="flex flex-col items-end gap-1">
              <span className="text-xs sm:text-sm font-semibold text-white">
                {item.amount}
              </span>
              {item.status && (
                <span
                  className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${getBadgeStyle(
                    item.status
                  )}`}
                >
                  {item.status}
                </span>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
