"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import { useFinanceData } from "@/context/FinanceDataContext";

interface DisplayGoal {
  id: string;
  name: string;
  percentage: number;
  strokeColor: string;
  trackColor: string;
}

function CircularGauge({ goal }: { goal: DisplayGoal }) {
  const [animated, setAnimated] = useState(false);
  const [currentVal, setCurrentVal] = useState(0);

  const size = 96;
  const strokeWidth = 7;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const targetOffset = circumference - (goal.percentage / 100) * circumference;

  useEffect(() => {
    const timer = setTimeout(() => {
      setAnimated(true);
    }, 150);

    let start = 0;
    const duration = 900;
    const stepTime = 25;
    const steps = duration / stepTime;
    const increment = goal.percentage / steps;

    if (goal.percentage === 0) {
      setCurrentVal(0);
      return () => clearTimeout(timer);
    }

    const counterInterval = setInterval(() => {
      start += increment;
      if (start >= goal.percentage) {
        setCurrentVal(goal.percentage);
        clearInterval(counterInterval);
      } else {
        setCurrentVal(Math.floor(start));
      }
    }, stepTime);

    return () => {
      clearTimeout(timer);
      clearInterval(counterInterval);
    };
  }, [goal.percentage]);

  return (
    <Link href="/goals" className="flex flex-col items-center justify-center p-2 group cursor-pointer">
      <div className="relative w-24 h-24 flex items-center justify-center">
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="transform -rotate-90 select-none"
        >
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius - strokeWidth / 2}
            className="fill-white dark:fill-transparent transition-colors"
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="transparent"
            stroke={goal.trackColor}
            className="saving-goal-track stroke-[#f1f5f9] dark:stroke-inherit transition-colors"
            strokeWidth={strokeWidth}
          />
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="transparent"
            stroke={goal.strokeColor}
            strokeWidth={strokeWidth}
            strokeDasharray={circumference}
            strokeDashoffset={animated ? targetOffset : circumference}
            strokeLinecap="round"
            style={{
              transition: "stroke-dashoffset 1.4s cubic-bezier(0.25, 1, 0.5, 1)",
            }}
          />
        </svg>

        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <span className="text-base sm:text-lg font-bold text-slate-900 dark:text-white tracking-tight">
            {currentVal}%
          </span>
        </div>
      </div>

      <span className="text-xs font-medium text-muted-foreground mt-2 group-hover:text-white transition-colors truncate max-w-[110px]">
        {goal.name}
      </span>
    </Link>
  );
}

export default function SavingGoals() {
  const { goals } = useFinanceData();

  const displayGoals: DisplayGoal[] = goals.slice(0, 4).map((g) => {
    const pct = g.target > 0 ? Math.min(100, Math.round((g.current / g.target) * 100)) : 0;
    return {
      id: g.id,
      name: g.name,
      percentage: pct,
      strokeColor: g.color || "#00c957",
      trackColor: "#0d2214",
    };
  });

  return (
    <div className="bg-black border border-white/[0.08] rounded-3xl p-6 hover:border-white/20 transition-all h-full flex flex-col justify-between shadow-sm">
      <div className="flex items-center justify-between mb-3">
        <h2 className="text-base font-bold text-white tracking-tight">
          Saving Goals
        </h2>
        <Link
          href="/goals"
          className="text-xs text-[#00c957] hover:underline flex items-center gap-0.5 font-medium transition-colors"
        >
          <span>Manage</span>
          <ArrowUpRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      <div className="grid grid-cols-2 gap-4 py-2 my-auto">
        {displayGoals.map((goal) => (
          <CircularGauge key={goal.id} goal={goal} />
        ))}
      </div>
    </div>
  );
}
