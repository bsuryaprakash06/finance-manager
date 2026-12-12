"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import { ArrowUp, ArrowDown } from "lucide-react";
import { useCurrency } from "@/context/CurrencyContext";
import { useFinanceData } from "@/context/FinanceDataContext";

interface DataPoint {
  date: string;
  value: number;
}

const FALLBACK_WEIGHTS = [0.62, 0.71, 0.68, 0.78, 0.75, 0.86, 0.79, 0.88, 0.84, 0.93, 1.0];

export default function BalanceTrendsChart() {
  const { currencySymbol } = useCurrency();
  const { totalWalletsBalance, walletTransactions } = useFinanceData();
  const [hoveredPoint, setHoveredPoint] = useState<DataPoint | null>(null);
  const [hoverX, setHoverX] = useState<number | null>(null);
  const [hoverY, setHoverY] = useState<number | null>(null);
  const [mounted, setMounted] = useState(false);
  const pathRef = useRef<SVGPathElement>(null);
  const [pathLength, setPathLength] = useState(1200);

  const dataPoints: DataPoint[] = useMemo(() => {
    const currentK = Math.max(1, Math.round(totalWalletsBalance / 1000));
    const nonTransfer = walletTransactions
      .filter((tx) => tx.txType !== "transfer" && Number.isFinite(tx.amount))
      .slice(0, 10);

    if (nonTransfer.length >= 3) {
      let running = totalWalletsBalance;
      const reversed: DataPoint[] = [{ date: "Now", value: Math.max(0, Math.round(running / 1000)) }];
      for (let i = 0; i < nonTransfer.length; i++) {
        const tx = nonTransfer[i];
        const signed = tx.isExpense || tx.txType === "expense" ? -tx.amount : tx.amount;
        running = Math.max(0, running - signed);
        reversed.push({
          date: tx.time && tx.time !== "Just now" ? tx.time.split(",")[0] : `T-${i + 1}`,
          value: Math.round(running / 1000),
        });
      }
      return reversed.reverse();
    }

    const labels = ["D-10", "D-9", "D-8", "D-7", "D-6", "D-5", "D-4", "D-3", "D-2", "D-1", "Now"];
    return labels.map((label, idx) => ({
      date: label,
      value: Math.max(1, Math.round(currentK * FALLBACK_WEIGHTS[idx])),
    }));
  }, [totalWalletsBalance, walletTransactions]);

  const firstVal = dataPoints[0]?.value || 1;
  const lastVal = dataPoints[dataPoints.length - 1]?.value || 0;
  const pctChange = firstVal > 0 ? ((lastVal - firstVal) / firstVal) * 100 : 0;
  const isUp = pctChange >= 0;

  const svgWidth = 600;
  const svgHeight = 260;
  const paddingLeft = 45;
  const paddingRight = 20;
  const paddingTop = 25;
  const paddingBottom = 40;

  const chartWidth = svgWidth - paddingLeft - paddingRight;
  const chartHeight = svgHeight - paddingTop - paddingBottom;
  const rawMax = Math.max(80, ...dataPoints.map((p) => p.value));
  const maxY = Math.ceil((rawMax * 1.15) / 40) * 40;
  const yTicks = [maxY, Math.round(maxY * 0.75), Math.round(maxY * 0.5), Math.round(maxY * 0.25), 0];

  const coordinates = dataPoints.map((pt, index) => {
    const x = paddingLeft + (index / Math.max(1, dataPoints.length - 1)) * chartWidth;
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
  const areaPath =
    coordinates.length > 0
      ? `${linePath} L ${coordinates[coordinates.length - 1].x} ${paddingTop + chartHeight} L ${coordinates[0].x} ${paddingTop + chartHeight} Z`
      : "";

  useEffect(() => {
    if (pathRef.current) {
      const len = pathRef.current.getTotalLength();
      setPathLength(len);
    }
    const timer = setTimeout(() => {
      setMounted(true);
    }, 100);
    return () => clearTimeout(timer);
  }, [linePath]);

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const svgRelativeX = ((e.clientX - rect.left) / rect.width) * svgWidth;

    let closest = coordinates[0];
    let minDiff = Infinity;
    for (const coord of coordinates) {
      const diff = Math.abs(coord.x - svgRelativeX);
      if (diff < minDiff) {
        minDiff = diff;
        closest = coord;
      }
    }

    if (closest && minDiff < 45) {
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
            {currencySymbol}{Math.round(totalWalletsBalance).toLocaleString()}
          </div>
        </div>
        <div
          className={`flex items-center gap-1 text-xs font-semibold px-3 py-1 rounded-full border ${
            isUp
              ? "text-[#00c957] bg-[#00c957]/10 border-[#00c957]/20"
              : "text-rose-400 bg-rose-500/10 border-rose-500/20"
          }`}
        >
          <span className="text-muted-foreground font-normal mr-1">Trend</span>
          {isUp ? <ArrowUp className="w-3.5 h-3.5 stroke-[2.5]" /> : <ArrowDown className="w-3.5 h-3.5 stroke-[2.5]" />}
          <span>{Math.abs(pctChange).toFixed(1)}%</span>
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
                  {tick}k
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

          <path
            d={areaPath}
            fill="url(#balanceGradient)"
            style={{
              opacity: mounted ? 1 : 0,
              transition: "opacity 1.4s ease-in-out 0.6s",
            }}
          />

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

          {hoverX !== null && hoverY !== null && (
            <g className="transition-all duration-150 ease-out">
              <circle
                cx={hoverX}
                cy={hoverY}
                r="9"
                fill="#00c957"
                opacity="0.25"
                className="animate-ping"
              />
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

          {coordinates.map(({ x, y }, index) => (
            <circle key={index} cx={x} cy={y} r="14" fill="transparent" className="cursor-pointer" />
          ))}

          {coordinates.map(({ x, pt }, index) => (
            <text
              key={index}
              x={x}
              y={svgHeight - 12}
              textAnchor="middle"
              className={`text-[10px] font-medium transition-colors duration-200 ${
                hoveredPoint?.date === pt.date ? "fill-[#00c957] font-bold" : "fill-[#526658]"
              }`}
            >
              {pt.date}
            </text>
          ))}
        </svg>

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
