"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useCurrency } from "@/context/CurrencyContext";
import { useFinanceData } from "@/context/FinanceDataContext";

interface MonthData {
  month: string;
  income: number;
  expenses: number;
}

const BASELINE_MONTHS: MonthData[] = [
  { month: "Jan", income: 4.8, expenses: 3.9 },
  { month: "Feb", income: 6.2, expenses: 5.5 },
  { month: "Mar", income: 4.6, expenses: 3.7 },
  { month: "Apr", income: 5.5, expenses: 5.0 },
  { month: "May", income: 3.6, expenses: 2.5 },
  { month: "Jun", income: 5.9, expenses: 4.7 },
  { month: "Jul", income: 4.4, expenses: 3.5 },
  { month: "Aug", income: 5.8, expenses: 4.5 },
  { month: "Sep", income: 7.9, expenses: 6.8 },
  { month: "Oct", income: 3.6, expenses: 2.6 },
  { month: "Nov", income: 6.4, expenses: 4.9 },
  { month: "Dec", income: 7.1, expenses: 5.2 },
];

export default function IncomeVsExpenses() {
  const { currencySymbol } = useCurrency();
  const { walletTransactions } = useFinanceData();
  const [hovered, setHovered] = useState<MonthData | null>(null);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setMounted(true);
    }, 200);
    return () => clearTimeout(timer);
  }, []);

  const data: MonthData[] = useMemo(() => {
    const currentMonthIdx = new Date().getMonth();
    const monthlyTotals = BASELINE_MONTHS.map((m) => ({ ...m }));

    walletTransactions.forEach((tx) => {
      if (tx.txType === "transfer" || !Number.isFinite(tx.amount)) return;
      const parsed = new Date(tx.time);
      const monthIdx = isNaN(parsed.getTime()) ? currentMonthIdx : parsed.getMonth();
      const amountK = Math.round((tx.amount / 1000) * 10) / 10;
      if (tx.isExpense || tx.txType === "expense") {
        monthlyTotals[monthIdx].expenses = Math.round((monthlyTotals[monthIdx].expenses + amountK) * 10) / 10;
      } else {
        monthlyTotals[monthIdx].income = Math.round((monthlyTotals[monthIdx].income + amountK) * 10) / 10;
      }
    });

    return monthlyTotals;
  }, [walletTransactions]);

  const svgWidth = 520;
  const svgHeight = 220;
  const paddingLeft = 35;
  const paddingRight = 15;
  const paddingTop = 15;
  const paddingBottom = 30;

  const chartWidth = svgWidth - paddingLeft - paddingRight;
  const chartHeight = svgHeight - paddingTop - paddingBottom;
  const maxVal = Math.max(8, ...data.map((d) => Math.max(d.income, d.expenses)));
  const maxY = Math.ceil(maxVal / 4) * 4;
  const yTicks = [maxY, Math.round(maxY * 0.75), Math.round(maxY * 0.5), Math.round(maxY * 0.25), 0];

  const barWidth = 7;
  const barGap = 3;
  const groupWidth = barWidth * 2 + barGap;

  return (
    <div className="bg-black border border-white/[0.08] rounded-3xl p-6 hover:border-white/20 transition-all h-full flex flex-col justify-between shadow-sm">
      <div className="flex items-center justify-between mb-2">
        <h2 className="text-sm font-semibold text-white">
          Income vs Expenses
        </h2>
        {hovered && (
          <div className="text-[11px] flex items-center gap-2 animate-in fade-in-0 duration-200">
            <span className="text-[#00c957] font-semibold">
              {hovered.month} Inc: {currencySymbol}{hovered.income}k
            </span>
            <span className="text-muted-foreground">|</span>
            <span className="text-[#a4b8ab] font-semibold">
              Exp: {currencySymbol}{hovered.expenses}k
            </span>
          </div>
        )}
      </div>

      <div className="relative w-full flex-1">
        <svg
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          className="w-full h-auto select-none overflow-visible"
        >
          {yTicks.map((tick) => {
            const y = paddingTop + chartHeight - (tick / maxY) * chartHeight;
            return (
              <g key={tick}>
                <text
                  x={paddingLeft - 8}
                  y={y + 3.5}
                  textAnchor="end"
                  className="fill-[#526658] text-[10px] font-medium"
                >
                  {tick}
                </text>
                <line
                  x1={paddingLeft}
                  y1={y}
                  x2={svgWidth - paddingRight}
                  y2={y}
                  stroke="#16271c"
                  strokeWidth="1"
                  strokeDasharray="4 4"
                />
              </g>
            );
          })}

          {data.map((item, idx) => {
            const groupX =
              paddingLeft +
              (idx / Math.max(1, data.length - 1)) * (chartWidth - groupWidth);

            const targetIncomeH = (item.income / maxY) * chartHeight;
            const targetIncomeY = paddingTop + chartHeight - targetIncomeH;

            const targetExpensesH = (item.expenses / maxY) * chartHeight;
            const targetExpensesY = paddingTop + chartHeight - targetExpensesH;

            const baseZeroY = paddingTop + chartHeight;
            const centerX = groupX + groupWidth / 2;
            const staggerDelay = idx * 45;

            return (
              <g
                key={idx}
                className="cursor-pointer"
                onMouseEnter={() => setHovered(item)}
                onMouseLeave={() => setHovered(null)}
              >
                <rect
                  x={groupX}
                  y={mounted ? targetIncomeY : baseZeroY}
                  width={barWidth}
                  height={mounted ? targetIncomeH : 0}
                  rx="2"
                  fill="#00c957"
                  className="hover:brightness-125 cursor-pointer"
                  style={{
                    transition: `y 1.2s cubic-bezier(0.25, 1, 0.5, 1) ${staggerDelay}ms, height 1.2s cubic-bezier(0.25, 1, 0.5, 1) ${staggerDelay}ms, filter 0.2s ease`,
                  }}
                />

                <rect
                  x={groupX + barWidth + barGap}
                  y={mounted ? targetExpensesY : baseZeroY}
                  width={barWidth}
                  height={mounted ? targetExpensesH : 0}
                  rx="2"
                  fill="#223629"
                  className="hover:fill-[#2d4737] cursor-pointer"
                  style={{
                    transition: `y 1.2s cubic-bezier(0.25, 1, 0.5, 1) ${staggerDelay + 30}ms, height 1.2s cubic-bezier(0.25, 1, 0.5, 1) ${staggerDelay + 30}ms, fill 0.2s ease`,
                  }}
                />

                <text
                  x={centerX}
                  y={svgHeight - 10}
                  textAnchor="middle"
                  className="fill-[#526658] text-[10px] font-medium"
                >
                  {item.month}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
