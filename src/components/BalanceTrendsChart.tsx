"use client";

import React, { useState, useEffect, useRef } from "react";
import { ArrowUp } from "lucide-react";
import { useCurrency } from "@/context/CurrencyContext";

interface DataPoint {
  date: string;
  value: number;
}

const dataPoints: DataPoint[] = [
  { date: "4 Jan", value: 15 },
  { date: "5 Jan", value: 92 },
  { date: "6 Jan", value: 85 },
  { date: "7 Jan", value: 142 },
  { date: "8 Jan", value: 128 },
  { date: "9 Jan", value: 198 },
  { date: "10 Jan", value: 115 },
  { date: "11 Jan", value: 148 },
  { date: "12 Jan", value: 136 },
  { date: "13 Jan", value: 195 },
  { date: "15 Jan", value: 312 },
];

export default function BalanceTrendsChart() {
  const { currencySymbol } = useCurrency();
  const [hoveredPoint, setHoveredPoint] = useState<DataPoint | null>(null);
  const [hoverX, setHoverX] = useState<number | null>(null);
  const [hoverY, setHoverY] = useState<number | null>(null);
  const [mounted, setMounted] = useState(false);
  const pathRef = useRef<SVGPathElement>(null);
  const [pathLength, setPathLength] = useState(1200);

  const svgWidth = 600;
  const svgHeight = 260;
  const paddingLeft = 45;
  const paddingRight = 20;
  const paddingTop = 25;
  const paddingBottom = 40;

  const chartWidth = svgWidth - paddingLeft - paddingRight;
  const chartHeight = svgHeight - paddingTop - paddingBottom;
  const maxY = 320;

  const coordinates = dataPoints.map((pt, index) => {
    const x = paddingLeft + (index / (dataPoints.length - 1)) * chartWidth;
    const y = paddingTop + chartHeight - (pt.value / maxY) * chartHeight;
    return { x, y, pt };
  });

  const generateSmoothPath = (coords: { x: number; y: number }[]) => {
    if (coords.length === 0) return "";
    let d = `M ${coords[0].x} ${coords[0].y}`;

    for (let i = 0; i < coords.length - 1; i++) {
      const current = coords[i];
      const next = coords[i + 1];
      const controlX1 = current.x + (next.x - current.x) * 0.45;
      const controlY1 = current.y;
      const controlX2 = current.x + (next.x - current.x) * 0.55;
      const controlY2 = next.y;
      d += ` C ${controlX1} ${controlY1}, ${controlX2} ${controlY2}, ${next.x} ${next.y}`;
    }
    return d;
  };

  const linePath = generateSmoothPath(coordinates);
  const areaPath = `${linePath} L ${coordinates[coordinates.length - 1].x} ${
    paddingTop + chartHeight
  } L ${coordinates[0].x} ${paddingTop + chartHeight} Z`;

  const yTicks = [320, 240, 160, 80, 0];

  useEffect(() => {
    if (pathRef.current) {
      const len = pathRef.current.getTotalLength();
      setPathLength(len);
    }
    // Trigger smooth draw-in animation
    const timer = setTimeout(() => {
      setMounted(true);
    }, 100);
    return () => clearTimeout(timer);
  }, []);

  // Handle mouse movement over chart area to track curve
  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const svgRelativeX = ((e.clientX - rect.left) / rect.width) * svgWidth;

    // Find nearest point
    let closest = coordinates[0];
    let minDiff = Infinity;
    for (const coord of coordinates) {
      const diff = Math.abs(coord.x - svgRelativeX);
      if (diff < minDiff) {
        minDiff = diff;
        closest = coord;
      }
    }

    if (minDiff < 45) {
      setHoveredPoint(closest.pt);
      setHoverX(closest.x);
      setHoverY(closest.y);
    } else {
      setHoveredPoint(null);
      setHoverX(null);
      setHoverY(null);
    }
  };

  const handleMouseLeave = () => {
    setHoveredPoint(null);
    setHoverX(null);
    setHoverY(null);
  };

  return (
    <div className="bg-black border border-white/[0.08] rounded-3xl p-6 flex flex-col justify-between hover:border-white/20 transition-all h-full shadow-sm">
      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-sm font-semibold text-white">Balance Trends</h2>
          <div className="text-2xl sm:text-3xl font-bold text-[#00c957] tracking-tight mt-1">
            {currencySymbol}221,478
          </div>
        </div>
        <div className="flex items-center gap-1 text-xs font-semibold text-[#00c957] bg-[#00c957]/10 px-3 py-1 rounded-full border border-[#00c957]/20">
          <span className="text-muted-foreground font-normal mr-1">Last Month</span>
          <ArrowUp className="w-3.5 h-3.5 stroke-[2.5]" />
          <span>12.25%</span>
        </div>
      </div>

      {/* SVG Chart */}
      <div className="relative w-full mt-4 flex-1">
        <svg
          viewBox={`0 0 ${svgWidth} ${svgHeight}`}
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
          className="w-full h-auto overflow-visible select-none cursor-crosshair"
        >
          <defs>
            <linearGradient id="balanceGradient" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stopColor="#00c957" stopOpacity="0.32" />
              <stop offset="70%" stopColor="#00c957" stopOpacity="0.08" />
              <stop offset="100%" stopColor="#00c957" stopOpacity="0.0" />
            </linearGradient>
            <filter id="glow" x="-30%" y="-30%" width="160%" height="160%">
              <feGaussianBlur stdDeviation="4" result="blur" />
              <feMerge>
                <feMergeNode in="blur" />
                <feMergeNode in="SourceGraphic" />
              </feMerge>
            </filter>
          </defs>

          {/* Grid lines and Y-axis labels */}
          {yTicks.map((tick) => {
            const y = paddingTop + chartHeight - (tick / maxY) * chartHeight;
            return (
              <g key={tick}>
                <text
                  x={paddingLeft - 10}
                  y={y + 4}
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

          {/* Area fill - Fades in smoothly after line reaches path */}
          <path
            d={areaPath}
            fill="url(#balanceGradient)"
            style={{
              opacity: mounted ? 1 : 0,
              transition: "opacity 1.4s ease-in-out 0.6s",
            }}
          />

          {/* Trend line - Traces from Origin to End over 2 seconds */}
          <path
            ref={pathRef}
            d={linePath}
            fill="none"
            stroke="#00c957"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
            style={{
              strokeDasharray: pathLength,
              strokeDashoffset: mounted ? 0 : pathLength,
              transition: "stroke-dashoffset 2s cubic-bezier(0.25, 1, 0.5, 1)",
            }}
          />

          {/* Vertical Tracking Guide Line on Hover */}
          {hoverX !== null && (
            <line
              x1={hoverX}
              y1={paddingTop}
              x2={hoverX}
              y2={paddingTop + chartHeight}
              stroke="#00c957"
              strokeWidth="1.5"
              strokeDasharray="3 3"
              className="opacity-70 transition-all duration-150"
            />
          )}

          {/* Hover Pulsing Indicator Ring & Glow Dot */}
          {hoverX !== null && hoverY !== null && (
            <g className="transition-all duration-150 ease-out">
              {/* Outer pulsing ripple circle */}
              <circle
                cx={hoverX}
                cy={hoverY}
                r="9"
                fill="#00c957"
                opacity="0.25"
                className="animate-ping"
              />
              {/* Solid dot */}
              <circle
                cx={hoverX}
                cy={hoverY}
                r="6"
                fill="#00c957"
                stroke="#000000"
                strokeWidth="2.5"
                filter="url(#glow)"
              />
            </g>
          )}

          {/* Invisible interactive hit targets */}
          {coordinates.map(({ x, y, pt }, index) => (
            <circle
              key={index}
              cx={x}
              cy={y}
              r="14"
              fill="transparent"
              className="cursor-pointer"
            />
          ))}

          {/* X-axis labels */}
          {coordinates.map(({ x, pt }, index) => (
            <text
              key={index}
              x={x}
              y={svgHeight - 12}
              textAnchor="middle"
              className={`text-[10px] font-medium transition-colors duration-200 ${
                hoveredPoint?.date === pt.date
                  ? "fill-[#00c957] font-bold"
                  : "fill-[#526658]"
              }`}
            >
              {pt.date}
            </text>
          ))}
        </svg>

        {/* Floating Tooltip following Cursor */}
        {hoveredPoint && hoverX !== null && hoverY !== null && (
          <div
            className="absolute bg-[#0f1d14]/95 border border-[#00c957]/40 text-white text-xs px-3.5 py-2 rounded-2xl shadow-2xl backdrop-blur pointer-events-none transition-all duration-150 ease-out -translate-x-1/2 -translate-y-full mb-3"
            style={{
              left: `${(hoverX / svgWidth) * 100}%`,
              top: `${(hoverY / svgHeight) * 100}%`,
            }}
          >
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#00c957]" />
              <span className="text-muted-foreground">{hoveredPoint.date}</span>
              <span className="font-bold text-white">{currencySymbol}{hoveredPoint.value}k</span>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
