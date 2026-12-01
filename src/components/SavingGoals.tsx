"use client";

import React, { useState, useEffect } from "react";

interface GoalItem {
  id: string;
  name: string;
  percentage: number;
  strokeColor: string;
  trackColor: string;
}

const goals: GoalItem[] = [
  {
    id: "vacation",
    name: "Vacation",
    percentage: 80,
    strokeColor: "#f43f5e",
    trackColor: "#2a121a",
  },
  {
    id: "gift",
    name: "Gift",
    percentage: 90,
    strokeColor: "#00c957",
    trackColor: "#0d2214",
  },
  {
    id: "new-car",
    name: "New Car",
    percentage: 95,
    strokeColor: "#0ea5e9",
    trackColor: "#0c1f2e",
  },
  {
    id: "laptop",
    name: "Laptop",
    percentage: 99,
    strokeColor: "#facc15",
    trackColor: "#26200a",
  },
];

function CircularGauge({ goal }: { goal: GoalItem }) {
  const [animated, setAnimated] = useState(false);
  const [currentVal, setCurrentVal] = useState(0);

  const size = 96;
  const strokeWidth = 7;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const targetOffset = circumference - (goal.percentage / 100) * circumference;

  useEffect(() => {
    // Delay animation slightly for smooth page entrance
    const timer = setTimeout(() => {
      setAnimated(true);
    }, 150);

    // Smooth counter animation
    let start = 0;
    const duration = 1500;
    const stepTime = 25;
    const steps = duration / stepTime;
    const increment = goal.percentage / steps;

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
    <div className="flex flex-col items-center justify-center p-2 group cursor-pointer">
      <div className="relative w-24 h-24 flex items-center justify-center">
        <svg
          width={size}
          height={size}
          viewBox={`0 0 ${size} ${size}`}
          className="transform -rotate-90 select-none"
        >
          {/* Inner solid circular disc - contains White Color inside the bar in Light Mode */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius - strokeWidth / 2}
            className="fill-white dark:fill-transparent transition-colors"
          />

          {/* Background Track Ring */}
          <circle
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="transparent"
            stroke={goal.trackColor}
            className="saving-goal-track stroke-[#f1f5f9] dark:stroke-inherit transition-colors"
            strokeWidth={strokeWidth}
          />
          {/* Active Animated Progress Ring */}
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
              transition: "stroke-dashoffset 1.8s cubic-bezier(0.25, 1, 0.5, 1)",
            }}
          />
        </svg>

        {/* Center Animated Percentage */}
        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
          <span className="text-base sm:text-lg font-bold text-slate-900 dark:text-white tracking-tight">
            {currentVal}%
          </span>
        </div>
      </div>

      <span className="text-xs font-medium text-muted-foreground mt-2 group-hover:text-white transition-colors">
        {goal.name}
      </span>
    </div>
  );
}

export default function SavingGoals() {
  return (
    <div className="bg-black border border-white/[0.08] rounded-3xl p-6 hover:border-white/20 transition-all h-full flex flex-col justify-between shadow-sm">
      <h2 className="text-base font-bold text-white mb-3 tracking-tight">
        Saving Goals
      </h2>

      <div className="grid grid-cols-2 gap-4 py-2 my-auto">
        {goals.map((goal) => (
          <CircularGauge key={goal.id} goal={goal} />
        ))}
      </div>
    </div>
  );
}
