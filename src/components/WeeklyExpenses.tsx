"use client";

import React, { useState, useEffect, useMemo } from "react";
import { useCurrency } from "@/context/CurrencyContext";
import { useFinanceData } from "@/context/FinanceDataContext";

interface ExpenseColumn {
  label: string;
  cat1: number;
  cat2: number;
  cat3: number;
}

const BASELINE_WEEKLY: ExpenseColumn[] = [
  { label: "Mon", cat1: 14, cat2: 12, cat3: 10 },
  { label: "Tue", cat1: 18, cat2: 14, cat3: 15 },
  { label: "Wed", cat1: 22, cat2: 18, cat3: 16 },
  { label: "Thu", cat1: 16, cat2: 15, cat3: 18 },
  { label: "Fri", cat1: 25, cat2: 20, cat3: 22 },
  { label: "Sat", cat1: 28, cat2: 22, cat3: 20 },
  { label: "Sun", cat1: 15, cat2: 14, cat3: 12 },
];

const BASELINE_MONTHLY: ExpenseColumn[] = [
  { label: "Jan", cat1: 15, cat2: 15, cat3: 18 },
  { label: "Feb", cat1: 20, cat2: 15, cat3: 15 },
  { label: "Mar", cat1: 25, cat2: 25, cat3: 25 },
  { label: "Apr", cat1: 20, cat2: 20, cat3: 25 },
  { label: "May", cat1: 25, cat2: 20, cat3: 27 },
  { label: "Jun", cat1: 15, cat2: 10, cat3: 13 },
  { label: "Jul", cat1: 15, cat2: 15, cat3: 15 },
  { label: "Aug", cat1: 20, cat2: 20, cat3: 22 },
  { label: "Sep", cat1: 15, cat2: 20, cat3: 25 },
  { label: "Oct", cat1: 15, cat2: 15, cat3: 15 },
  { label: "Nov", cat1: 25, cat2: 20, cat3: 23 },
  { label: "Dec", cat1: 20, cat2: 20, cat3: 25 },
];

export default function WeeklyExpenses() {
  const { currencySymbol } = useCurrency();
  const { walletTransactions, budgets } = useFinanceData();
  const [viewMode, setViewMode] = useState<"weekly" | "monthly">("weekly");
  const [mounted, setMounted] = useState(false);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setMounted(true);
    }, 150);
    return () => clearTimeout(timer);
  }, []);

  const catLabels = useMemo(() => {
    const names = budgets.slice(0, 3).map((b) => b.name.split("&")[0].trim());
    return [names[0] || "Housing", names[1] || "Food", names[2] || "Other"];
  }, [budgets]);

  const data: ExpenseColumn[] = useMemo(() => {
    const expenseTxs = walletTransactions.filter(
      (tx) => (tx.isExpense || tx.txType === "expense") && Number.isFinite(tx.amount)
    );

    if (viewMode === "weekly") {
      const cols = BASELINE_WEEKLY.map((c) => ({ ...c }));
      const todayJsDay = new Date().getDay(); // 0=Sun..6=Sat
      const todayColIdx = todayJsDay === 0 ? 6 : todayJsDay - 1;

      expenseTxs.forEach((tx) => {
        const parsed = new Date(tx.time);
        const jsDay = isNaN(parsed.getTime()) ? todayJsDay : parsed.getDay();
        const colIdx = isNaN(parsed.getTime()) ? todayColIdx : jsDay === 0 ? 6 : jsDay - 1;
        const val = Math.max(1, Math.round(tx.amount / 250));
        const cat = (tx.category || "").toLowerCase();
        if (cat.includes(catLabels[0].toLowerCase())) cols[colIdx].cat1 += val;
        else if (cat.includes(catLabels[1].toLowerCase())) cols[colIdx].cat2 += val;
        else cols[colIdx].cat3 += val;
      });
      return cols;
    }

    const cols = BASELINE_MONTHLY.map((c) => ({ ...c }));
    const currentMonth = new Date().getMonth();
    expenseTxs.forEach((tx) => {
      const parsed = new Date(tx.time);
      const monthIdx = isNaN(parsed.getTime()) ? currentMonth : parsed.getMonth();
      const val = Math.max(1, Math.round(tx.amount / 500));
      const cat = (tx.category || "").toLowerCase();
      if (cat.includes(catLabels[0].toLowerCase())) cols[monthIdx].cat1 += val;
      else if (cat.includes(catLabels[1].toLowerCase())) cols[monthIdx].cat2 += val;
      else cols[monthIdx].cat3 += val;
    });
    return cols;
  }, [viewMode, walletTransactions, catLabels]);

  const svgWidth = 680;
  const svgHeight = 240;
  const paddingLeft = 35;
  const paddingRight = 15;
  const paddingTop = 15;
  const paddingBottom = 30;

  const chartWidth = svgWidth - paddingLeft - paddingRight;
  const chartHeight = svgHeight - paddingTop - paddingBottom;
  const rawMax = Math.max(80, ...data.map((d) => d.cat1 + d.cat2 + d.cat3));
  const maxY = Math.ceil(rawMax / 20) * 20;
  const yTicks = [maxY, Math.round(maxY * 0.75), Math.round(maxY * 0.5), Math.round(maxY * 0.25), 0];

  const colWidth = chartWidth / data.length;
  const barWidth = viewMode === "weekly" ? 22 : 14;
  const baselineY = paddingTop + chartHeight;

  return (
    <div className="bg-black border border-white/[0.08] rounded-3xl p-6 hover:border-white/20 transition-all h-full flex flex-col justify-between shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
        <div className="flex items-center gap-3">
          <h2 className="text-sm font-semibold text-white">
            {viewMode === "weekly" ? "Weekly Expenses" : "Monthly Expenses Trend"}
          </h2>
          <div className="inline-flex rounded-full bg-[#0a180e] border border-white/[0.08] p-0.5 text-[10px]">
            <button
              type="button"
              onClick={() => {
                setHoveredIdx(null);
                setViewMode("weekly");
              }}
              className={`px-2.5 py-1 rounded-full font-semibold transition-colors cursor-pointer ${
                viewMode === "weekly" ? "bg-[#00c957] text-black" : "text-muted-foreground hover:text-white"
              }`}
            >
              Weekly
            </button>
            <button
              type="button"
              onClick={() => {
                setHoveredIdx(null);
                setViewMode("monthly");
              }}
              className={`px-2.5 py-1 rounded-full font-semibold transition-colors cursor-pointer ${
                viewMode === "monthly" ? "bg-[#00c957] text-black" : "text-muted-foreground hover:text-white"
              }`}
            >
              Monthly
            </button>
          </div>
        </div>

        {hoveredIdx !== null && data[hoveredIdx] ? (
          <div className="text-xs text-[#00c957] font-semibold bg-[#00c957]/10 px-3 py-1 rounded-full border border-[#00c957]/20 animate-in fade-in-0 duration-150 flex items-center gap-2">
            <span>{data[hoveredIdx].label}:</span>
            <span className="text-white">
              {currencySymbol}{data[hoveredIdx].cat1 + data[hoveredIdx].cat2 + data[hoveredIdx].cat3}k Total
            </span>
            <span className="text-muted-foreground text-[10px]">
              ({currencySymbol}{data[hoveredIdx].cat1} / {currencySymbol}{data[hoveredIdx].cat2} / {currencySymbol}{data[hoveredIdx].cat3})
            </span>
          </div>
        ) : (
          <div className="flex items-center gap-3 text-[11px] text-muted-foreground">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#16A249]" />
              {catLabels[0]}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#2DCE5E]" />
              {catLabels[1]}
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#0B7A33]" />
              {catLabels[2]}
            </span>
          </div>
        )}
      </div>

      <div className="relative w-full flex-1 min-h-[220px]">
        <svg
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          className="w-full h-auto overflow-visible select-none"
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
                  stroke={tick === 0 ? "#263f2e" : "#16271c"}
                  strokeWidth={tick === 0 ? "1.5" : "1"}
                  strokeDasharray={tick === 0 ? "none" : "4 4"}
                />
              </g>
            );
          })}

          {data.map((col, idx) => {
            const isHovered = hoveredIdx === idx;
            const centerX = paddingLeft + idx * colWidth + colWidth / 2;
            const barX = centerX - barWidth / 2;

            const h1 = (col.cat1 / maxY) * chartHeight;
            const h2 = (col.cat2 / maxY) * chartHeight;
            const h3 = (col.cat3 / maxY) * chartHeight;
            const gap = 2;

            const seg1H = mounted ? Math.max(h1 - gap, 2) : 0;
            const seg1Y = baselineY - seg1H;

            const seg2H = mounted ? Math.max(h2 - gap, 2) : 0;
            const seg2Y = seg1Y - gap - seg2H;

            const seg3H = mounted ? Math.max(h3 - gap, 2) : 0;
            const seg3Y = seg2Y - gap - seg3H;

            const transitionStyle = {
              transition: "height 0.7s cubic-bezier(0.34, 1.56, 0.64, 1), y 0.7s cubic-bezier(0.34, 1.56, 0.64, 1)",
              transitionDelay: `${idx * 25}ms`,
            };

            return (
              <g
                key={`${viewMode}-${col.label}`}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                className="cursor-pointer"
              >
                {isHovered && (
                  <rect
                    x={paddingLeft + idx * colWidth + 2}
                    y={paddingTop}
                    width={colWidth - 4}
                    height={chartHeight}
                    fill="#00c957"
                    opacity="0.08"
                    rx="8"
                    className="transition-all duration-150"
                  />
                )}

                <rect
                  x={barX}
                  y={mounted ? seg1Y : baselineY}
                  width={barWidth}
                  height={seg1H}
                  rx="6"
                  ry="6"
                  fill="#16A249"
                  style={transitionStyle}
                  className={`transition-all duration-200 ${isHovered ? "brightness-125" : ""}`}
                />

                <rect
                  x={barX}
                  y={mounted ? seg2Y : baselineY}
                  width={barWidth}
                  height={seg2H}
                  rx="6"
                  ry="6"
                  fill="#2DCE5E"
                  style={transitionStyle}
                  className={`transition-all duration-200 ${isHovered ? "brightness-125" : ""}`}
                />

                <rect
                  x={barX}
                  y={mounted ? seg3Y : baselineY}
                  width={barWidth}
                  height={seg3H}
                  rx="6"
                  ry="6"
                  fill="#0B7A33"
                  style={transitionStyle}
                  className={`transition-all duration-200 ${isHovered ? "brightness-125" : ""}`}
                />

                <rect
                  x={paddingLeft + idx * colWidth}
                  y={paddingTop}
                  width={colWidth}
                  height={chartHeight}
                  fill="transparent"
                />

                <text
                  x={centerX}
                  y={svgHeight - 12}
                  textAnchor="middle"
                  className={`text-[10px] font-medium transition-colors duration-150 ${
                    isHovered ? "fill-[#00c957] font-bold" : "fill-[#526658]"
                  }`}
                >
                  {col.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
