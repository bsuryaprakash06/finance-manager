"use client";

import React, { useState, useEffect } from "react";
import { useCurrency } from "@/context/CurrencyContext";

interface WeekColumn {
  month: string;
  cat1: number;
  cat2: number;
  cat3: number;
}

const data: WeekColumn[] = [
  { month: "Jan", cat1: 15, cat2: 15, cat3: 18 },
  { month: "Feb", cat1: 20, cat2: 15, cat3: 15 },
  { month: "Mar", cat1: 25, cat2: 25, cat3: 25 },
  { month: "Apr", cat1: 20, cat2: 20, cat3: 25 },
  { month: "May", cat1: 25, cat2: 20, cat3: 27 },
  { month: "Jun", cat1: 15, cat2: 10, cat3: 13 },
  { month: "Jul", cat1: 15, cat2: 15, cat3: 15 },
  { month: "Aug", cat1: 20, cat2: 20, cat3: 22 },
  { month: "Sep", cat1: 15, cat2: 20, cat3: 25 },
  { month: "Oct", cat1: 15, cat2: 15, cat3: 15 },
  { month: "Nov", cat1: 25, cat2: 20, cat3: 23 },
  { month: "Dec", cat1: 20, cat2: 20, cat3: 25 },
  { month: "Jan", cat1: 20, cat2: 20, cat3: 25 },
  { month: "Feb", cat1: 15, cat2: 15, cat3: 18 },
  { month: "Mar", cat1: 15, cat2: 10, cat3: 15 },
  { month: "Apr", cat1: 15, cat2: 15, cat3: 20 },
  { month: "May", cat1: 20, cat2: 15, cat3: 20 },
  { month: "Jun", cat1: 15, cat2: 15, cat3: 15 },
];

export default function WeeklyExpenses() {
  const { currencySymbol } = useCurrency();
  const [mounted, setMounted] = useState(false);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      setMounted(true);
    }, 150);
    return () => clearTimeout(timer);
  }, []);

  const svgWidth = 680;
  const svgHeight = 240;
  const paddingLeft = 35;
  const paddingRight = 15;
  const paddingTop = 15;
  const paddingBottom = 30;

  const chartWidth = svgWidth - paddingLeft - paddingRight;
  const chartHeight = svgHeight - paddingTop - paddingBottom;
  const maxY = 80;
  const yTicks = [80, 60, 40, 20, 0];

  const colWidth = chartWidth / data.length;
  const barWidth = 14;
  const baselineY = paddingTop + chartHeight; // Exact coordinate where Y = 0

  return (
    <div className="bg-black border border-white/[0.08] rounded-3xl p-6 hover:border-white/20 transition-all h-full flex flex-col justify-between shadow-sm">
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-sm font-semibold text-white">
          Weekly Expenses
        </h2>
        {hoveredIdx !== null ? (
          <div className="text-xs text-[#00c957] font-semibold bg-[#00c957]/10 px-3 py-1 rounded-full border border-[#00c957]/20 animate-in fade-in-0 duration-150 flex items-center gap-2">
            <span>{data[hoveredIdx].month}:</span>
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
              Cat 1
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#2DCE5E]" />
              Cat 2
            </span>
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-[#0B7A33]" />
              Cat 3
            </span>
          </div>
        )}
      </div>

      <div className="relative w-full flex-1 min-h-[220px]">
        <svg
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          className="w-full h-auto overflow-visible select-none"
        >
          {/* Y-axis Ticks & Horizontal Dashed Gridlines */}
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

          {/* Stacked Capsule Bars Starting Exactly at Y = 0 (baselineY) */}
          {data.map((col, idx) => {
            const isHovered = hoveredIdx === idx;
            const centerX = paddingLeft + idx * colWidth + colWidth / 2;
            const barX = centerX - barWidth / 2;

            // Heights proportional to chartHeight
            const h1 = (col.cat1 / maxY) * chartHeight;
            const h2 = (col.cat2 / maxY) * chartHeight;
            const h3 = (col.cat3 / maxY) * chartHeight;
            const gap = 2;

            // Y coordinates for each segment stacked on top of each other
            // Segment 1 (cat1, base) sits on baselineY (Y=0)
            const seg1H = mounted ? Math.max(h1 - gap, 2) : 0;
            const seg1Y = baselineY - seg1H;

            // Segment 2 (cat2, middle) sits on top of seg1
            const seg2H = mounted ? Math.max(h2 - gap, 2) : 0;
            const seg2Y = seg1Y - gap - seg2H;

            // Segment 3 (cat3, top) sits on top of seg2
            const seg3H = mounted ? Math.max(h3 - gap, 2) : 0;
            const seg3Y = seg2Y - gap - seg3H;

            const transitionStyle = {
              transition: "height 0.7s cubic-bezier(0.34, 1.56, 0.64, 1), y 0.7s cubic-bezier(0.34, 1.56, 0.64, 1)",
              transitionDelay: `${idx * 25}ms`,
            };

            return (
              <g
                key={idx}
                onMouseEnter={() => setHoveredIdx(idx)}
                onMouseLeave={() => setHoveredIdx(null)}
                className="cursor-pointer"
              >
                {/* Hover Background Highlight Column */}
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

                {/* Bottom Segment (cat1) - Starting EXACTLY from Y=0 */}
                <rect
                  x={barX}
                  y={mounted ? seg1Y : baselineY}
                  width={barWidth}
                  height={seg1H}
                  rx="6"
                  ry="6"
                  fill="#16A249"
                  style={transitionStyle}
                  className={`transition-all duration-200 ${
                    isHovered ? "brightness-125" : ""
                  }`}
                />

                {/* Middle Segment (cat2) */}
                <rect
                  x={barX}
                  y={mounted ? seg2Y : baselineY}
                  width={barWidth}
                  height={seg2H}
                  rx="6"
                  ry="6"
                  fill="#2DCE5E"
                  style={transitionStyle}
                  className={`transition-all duration-200 ${
                    isHovered ? "brightness-125" : ""
                  }`}
                />

                {/* Top Segment (cat3) */}
                <rect
                  x={barX}
                  y={mounted ? seg3Y : baselineY}
                  width={barWidth}
                  height={seg3H}
                  rx="6"
                  ry="6"
                  fill="#0B7A33"
                  style={transitionStyle}
                  className={`transition-all duration-200 ${
                    isHovered ? "brightness-125" : ""
                  }`}
                />

                {/* Invisible hit rect for easy mouse interaction */}
                <rect
                  x={paddingLeft + idx * colWidth}
                  y={paddingTop}
                  width={colWidth}
                  height={chartHeight}
                  fill="transparent"
                />

                {/* Month Label aligned directly below column */}
                <text
                  x={centerX}
                  y={svgHeight - 12}
                  textAnchor="middle"
                  className={`text-[10px] font-medium transition-colors duration-150 ${
                    isHovered ? "fill-[#00c957] font-bold" : "fill-[#526658]"
                  }`}
                >
                  {col.month}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
