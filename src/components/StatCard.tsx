"use client";

import React, { useState, useEffect } from "react";
import { ArrowUp, ArrowDown } from "lucide-react";

export interface StatCardProps {
  title: string;
  amount: string;
  percentage: string;
  isPositive: boolean;
  comparisonText: string;
  bars: number[];
  barColor?: "green" | "red";
}

export default function StatCard({
  title,
  amount,
  percentage,
  isPositive,
  comparisonText,
  bars,
  barColor = isPositive ? "green" : "red",
}: StatCardProps) {
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => {
      setMounted(true);
    }, 150);
    return () => clearTimeout(timer);
  }, []);

  const isGreen = barColor === "green";
  const trendColorClass = isGreen ? "text-[#00c957]" : "text-[#ff4d4d]";
  const barBgClass = isGreen ? "bg-[#00c957]" : "bg-[#ff4d4d]";

  return (
    <div className="bg-black border border-white/[0.08] rounded-3xl p-6 flex flex-col justify-between hover:border-white/20 transition-all shadow-sm group">
      <div>
        <p className="text-xs font-medium text-muted-foreground">{title}</p>
        <h3 className="text-2xl sm:text-3xl font-bold text-white tracking-tight mt-1.5">
          {amount}
        </h3>
        <div className="flex items-center gap-1.5 mt-2 flex-wrap">
          <span className={`flex items-center text-xs font-semibold ${trendColorClass}`}>
            {isPositive ? (
              <ArrowUp className="w-3 h-3 stroke-[2.5] mr-0.5" />
            ) : (
              <ArrowDown className="w-3 h-3 stroke-[2.5] mr-0.5" />
            )}
            {percentage}
          </span>
          <span className="text-xs text-muted-foreground">{comparisonText}</span>
        </div>
      </div>

      {/* Mini Bar Chart - Animated Height */}
      <div className="flex items-end gap-1 sm:gap-1.5 h-8 mt-6 w-full">
        {bars.map((height, index) => {
          const targetH = Math.max(12, Math.min(100, height));
          return (
            <div
              key={index}
              className={`flex-1 rounded-[2px] ${barBgClass} opacity-90 group-hover:opacity-100`}
              style={{
                height: mounted ? `${targetH}%` : "0%",
                transition: `height 0.9s cubic-bezier(0.25, 1, 0.5, 1) ${index * 35}ms, opacity 0.2s ease`,
              }}
            />
          );
        })}
      </div>
    </div>
  );
}
