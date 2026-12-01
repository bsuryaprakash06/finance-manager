"use client";

import React from "react";

/**
 * Minimal, zero-JS-loop, GPU-composited Finance Live Background.
 * Uses pure CSS transforms/opacity and a single lightweight SVG spline
 * matching the exact UI emerald (#00c957) & theme palette.
 */
export default function FinanceLiveBackground() {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 pointer-events-none overflow-hidden select-none z-0"
    >
      {/* 1. Soft UI-Matched Radial Glow (Zero blur-filter overhead) */}
      <div
        className="absolute inset-0 opacity-70 dark:opacity-100"
        style={{
          background:
            "radial-gradient(circle at 50% 35%, rgba(0, 201, 87, 0.10) 0%, rgba(0, 201, 87, 0.02) 45%, transparent 72%)",
        }}
      />

      {/* 2. Subtle Ledger Micro-Grid */}
      <div className="finance-live-grid absolute inset-0" />

      {/* 3. Single Minimal Live Finance Trendline Across Horizon */}
      <svg
        className="absolute inset-x-0 bottom-[10%] w-full h-44 opacity-[0.22] dark:opacity-[0.18]"
        viewBox="0 0 1200 200"
        fill="none"
        preserveAspectRatio="none"
      >
        <defs>
          <linearGradient id="finLiveGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#00c957" stopOpacity="0.18" />
            <stop offset="100%" stopColor="#00c957" stopOpacity="0" />
          </linearGradient>
        </defs>

        {/* Faint area wash under trendline */}
        <path
          d="M0 165 C150 155, 220 120, 360 130 C500 140, 580 75, 720 88 C860 100, 960 45, 1200 28 L1200 200 L0 200 Z"
          fill="url(#finLiveGrad)"
        />

        {/* Base steady spline */}
        <path
          d="M0 165 C150 155, 220 120, 360 130 C500 140, 580 75, 720 88 C860 100, 960 45, 1200 28"
          stroke="#00c957"
          strokeWidth="1.25"
          strokeOpacity="0.35"
        />

        {/* Subtle flowing dashed overlay */}
        <path
          d="M0 165 C150 155, 220 120, 360 130 C500 140, 580 75, 720 88 C860 100, 960 45, 1200 28"
          stroke="#00c957"
          strokeWidth="1.75"
          strokeLinecap="round"
          className="animate-fin-line"
        />

        {/* Minimal pulsing data vertices */}
        <circle cx="360" cy="130" r="3" fill="#00c957" className="animate-fin-node" />
        <circle
          cx="720"
          cy="88"
          r="3"
          fill="#00c957"
          className="animate-fin-node"
          style={{ animationDelay: "1.6s" }}
        />
        <circle
          cx="1040"
          cy="45"
          r="3"
          fill="#00c957"
          className="animate-fin-node"
          style={{ animationDelay: "3.1s" }}
        />
      </svg>

      {/* 4. Minimal Floating Financial Micro-Elements (Corner Accents Only) */}
      {/* Top-Left: Mini ascending 3-bar chart glyph */}
      <div className="hidden sm:flex items-center gap-2 absolute top-14 left-12 px-3 py-1.5 rounded-full border border-[#00c957]/15 bg-[#00c957]/[0.04] text-[#00c957]/60 text-[11px] font-medium animate-fin-float-1">
        <svg width="14" height="14" viewBox="0 0 16 16" fill="currentColor">
          <rect x="2" y="9" width="3" height="5" rx="1" opacity="0.5" />
          <rect x="6.5" y="6" width="3" height="8" rx="1" opacity="0.75" />
          <rect x="11" y="2.5" width="3" height="11.5" rx="1" />
        </svg>
        <span>+12.4%</span>
      </div>

      {/* Top-Right (below toggle): Mini yield / percentage tick */}
      <div className="hidden sm:flex items-center gap-1.5 absolute top-24 right-14 px-2.5 py-1 rounded-full border border-[#00c957]/15 bg-[#00c957]/[0.04] text-[#00c957]/60 text-[11px] font-mono animate-fin-float-2">
        <span>₹</span>
        <span className="h-1.5 w-1.5 rounded-full bg-[#00c957]/60" />
        <span>0.00% APR</span>
      </div>

      {/* Bottom-Left: Minimal sparkline pill */}
      <div className="hidden md:flex items-center gap-2 absolute bottom-20 left-16 px-3 py-1.5 rounded-full border border-[#00c957]/15 bg-[#00c957]/[0.03] text-[#00c957]/55 text-[10px] font-medium animate-fin-float-2">
        <svg width="20" height="10" viewBox="0 0 24 12" fill="none">
          <path
            d="M1 10L7 6L12 8L22 2"
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
        <span>NET +3.12%</span>
      </div>

      {/* Bottom-Right: Minimal ledger mark */}
      <div className="hidden md:flex items-center gap-1.5 absolute bottom-16 right-16 px-2.5 py-1 rounded-full border border-[#00c957]/15 bg-[#00c957]/[0.03] text-[#00c957]/55 text-[10px] font-mono animate-fin-float-1">
        <span>LEDGER</span>
        <span className="text-[#00c957]/75">●</span>
      </div>
    </div>
  );
}
