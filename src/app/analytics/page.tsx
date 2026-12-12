"use client";

import React, { useState, useEffect, useCallback } from "react";
import Sidebar from "@/components/Sidebar";
import Header from "@/components/Header";
import { useCurrency } from "@/context/CurrencyContext";
import { useFinanceData } from "@/context/FinanceDataContext";
import { useAuth } from "@/context/AuthContext";
import { detectStatisticalAnomalies, AnomalyItem } from "@/lib/finance/math";
import {
  BarChart3,
  TrendingUp,
  TrendingDown,
  ArrowUpRight,
  ArrowDownRight,
  Calendar,
  Filter,
  Download,
  DollarSign,
  Activity,
  Layers,
  RefreshCw,
  AlertCircle,
  ShieldAlert,
} from "lucide-react";

interface MonthlyData {
  month: string;
  revenue: number;
  expenses: number;
}

interface ForecastData {
  source: string;
  data: {
    results: {
      forecast: Array<{ day: number; predicted_balance: number }>;
      trend: string;
      projected_net_change: number;
      confidence?: number;
      method?: string;
    };
  };
}

interface AnalyticsStats {
  netProfit: number;
  operatingMargin: number;
  totalExpenditure: number;
  cashFlowRatio: number;
}

export default function AnalyticsPage() {
  const { currencySymbol, formatCurrency } = useCurrency();
  const { walletTransactions, totalWalletsBalance } = useFinanceData();
  const { user, accountType } = useAuth();
  const [mounted, setMounted] = useState(false);
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [monthlyData, setMonthlyData] = useState<MonthlyData[]>([]);
  const [forecastData, setForecastData] = useState<ForecastData | null>(null);
  const [stats, setStats] = useState<AnalyticsStats>({
    netProfit: 0,
    operatingMargin: 0,
    totalExpenditure: 0,
    cashFlowRatio: 0,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [forecastError, setForecastError] = useState<string | null>(null);
  const [anomalies, setAnomalies] = useState<AnomalyItem[]>([]);
  const [anomalySource, setAnomalySource] = useState<string>("statistical_fallback");

  useEffect(() => {
    const timer = setTimeout(() => setMounted(true), 150);
    return () => clearTimeout(timer);
  }, []);

  const buildLocalForecast = useCallback(
    (txs: any[], baseBalance: number): ForecastData => {
      const avgNet =
        txs.reduce((sum, tx) => {
          const amt = Number(tx.amount) || 0;
          if (tx.txType === "transfer") return sum;
          return tx.isExpense || tx.txType === "expense" ? sum - amt : sum + amt;
        }, 0) / Math.max(1, txs.length);
      const dailyStep = Math.round(avgNet / 5) || 450;
      const start = Math.round(baseBalance || 221478);

      return {
        source: "baseline_fallback",
        data: {
          results: {
            forecast: Array.from({ length: 30 }, (_, i) => ({
              day: i + 1,
              predicted_balance: Math.round(start + (i + 1) * dailyStep + Math.sin(i) * 320),
            })),
            trend: dailyStep >= 0 ? "increasing" : "decreasing",
            projected_net_change: dailyStep * 30,
            confidence: 0.65,
            method: "statistical_baseline",
          },
        },
      };
    },
    []
  );

  // Fetch analytics data (from backend when signed in as owner/family, or FinanceDataContext in demo/offline)
  const fetchAnalyticsAndForecast = useCallback(async () => {
    try {
      setLoading(true);
      setError(null);
      setForecastError(null);

      let activeTxs: any[] = walletTransactions;

      if (user?.isLoggedIn && accountType !== "demo") {
        const walletsRes = await fetch("/api/wallets", { cache: "no-store" });
        if (walletsRes.ok) {
          const walletsData = await walletsRes.json();
          if (walletsData?.configured && Array.isArray(walletsData.transactions) && walletsData.transactions.length > 0) {
            activeTxs = walletsData.transactions;
          }
        }

        try {
          const forecastRes = await fetch("/api/analytics/forecast", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ days_ahead: 30 }),
          });
          if (forecastRes.ok) {
            const forecast = await forecastRes.json();
            setForecastData(forecast);
          } else {
            setForecastData(buildLocalForecast(activeTxs, totalWalletsBalance));
          }
        } catch {
          setForecastError("Forecast unavailable - using statistical projection");
          setForecastData(buildLocalForecast(activeTxs, totalWalletsBalance));
        }

        try {
          const anomRes = await fetch("/api/analytics/anomalies", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              transactions: activeTxs.map((t) => ({
                id: t.id,
                title: t.title,
                amount: Number(t.amount) || 0,
                type: t.txType || (t.isExpense ? "expense" : "income"),
                category: t.category || "General",
                date: t.transaction_date || new Date().toISOString().slice(0, 10),
              })),
            }),
          });
          if (anomRes.ok) {
            const anomData = await anomRes.json();
            setAnomalies(anomData?.data?.items || []);
            setAnomalySource(anomData?.source || "statistical_fallback");
          } else {
            setAnomalies(detectStatisticalAnomalies(activeTxs));
            setAnomalySource("statistical_fallback");
          }
        } catch {
          setAnomalies(detectStatisticalAnomalies(activeTxs));
          setAnomalySource("statistical_fallback");
        }
      } else {
        setForecastData(buildLocalForecast(activeTxs, totalWalletsBalance));
        setAnomalies(detectStatisticalAnomalies(activeTxs));
        setAnomalySource("statistical_fallback");
      }

      computeStatsFromTransactions(activeTxs);
      setMonthlyData(computeMonthlyData(activeTxs));
    } catch (err) {
      console.error("Failed to fetch analytics:", err);
      setError("Failed to load analytics data");
    } finally {
      setLoading(false);
    }
  }, [user?.isLoggedIn, accountType, walletTransactions, totalWalletsBalance, buildLocalForecast]);

  useEffect(() => {
    fetchAnalyticsAndForecast();
  }, [fetchAnalyticsAndForecast]);

  const computeStatsFromTransactions = (transactions: any[]) => {
    let income = 0;
    let expenses = 0;

    transactions.forEach((tx: any) => {
      const amount = Number(tx.amount) || 0;
      if (tx.isExpense || tx.txType === "expense") {
        expenses += amount;
      } else if (tx.txType === "income") {
        income += amount;
      }
    });

    const netProfit = income - expenses;
    const operatingMargin = income > 0 ? ((income - expenses) / income) * 100 : 0;
    const cashFlowRatio = expenses > 0 ? income / expenses : income > 0 ? 10 : 0;

    setStats({
      netProfit,
      operatingMargin: Math.round(operatingMargin * 10) / 10,
      totalExpenditure: expenses,
      cashFlowRatio: Math.round(cashFlowRatio * 100) / 100,
    });
  };

  const computeMonthlyData = (transactions: any[]): MonthlyData[] => {
    const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
    const monthlyMap = new Map<string, { revenue: number; expenses: number }>();

    // Initialize all months
    months.forEach((m) => monthlyMap.set(m, { revenue: 0, expenses: 0 }));

    transactions.forEach((tx: any) => {
      try {
        const date = new Date(tx.transaction_date || tx.time);
        if (isNaN(date.getTime())) return;

        const monthIdx = date.getMonth();
        const monthKey = months[monthIdx];
        const amount = Number(tx.amount) || 0;
        const entry = monthlyMap.get(monthKey);

        if (entry) {
          if (tx.isExpense || tx.txType === "expense") {
            entry.expenses += amount;
          } else if (tx.txType === "income") {
            entry.revenue += amount;
          }
        }
      } catch {
        // Skip invalid dates
      }
    });

    return Array.from(monthlyMap.entries()).map(([month, data]) => ({
      month,
      revenue: Math.round(data.revenue / 1000), // Convert to k
      expenses: Math.round(data.expenses / 1000),
    }));
  };

  const formatStat = (value: number) => formatCurrency(Math.round(value));

  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  // Use real data or fallback
  const revenueData = monthlyData.length === 12
    ? monthlyData.map((d) => d.revenue)
    : [45, 52, 48, 65, 59, 72, 80, 85, 92, 88, 96, 110];

  const expenseData = monthlyData.length === 12
    ? monthlyData.map((d) => d.expenses)
    : [28, 30, 27, 35, 33, 40, 42, 45, 48, 44, 50, 55];

  const svgWidth = 800;
  const svgHeight = 240;
  const paddingLeft = 40;
  const paddingRight = 20;
  const paddingTop = 20;
  const paddingBottom = 30;
  const chartW = svgWidth - paddingLeft - paddingRight;
  const chartH = svgHeight - paddingTop - paddingBottom;
  const maxY = Math.max(120, ...revenueData, ...expenseData) + 10;

  const revCoords = revenueData.map((val, i) => ({
    x: paddingLeft + (i / (revenueData.length - 1)) * chartW,
    y: paddingTop + chartH - (val / maxY) * chartH,
    val,
  }));

  const expCoords = expenseData.map((val, i) => ({
    x: paddingLeft + (i / (expenseData.length - 1)) * chartW,
    y: paddingTop + chartH - (val / maxY) * chartH,
    val,
  }));

  const generateSmoothPath = (pts: { x: number; y: number }[]) => {
    if (pts.length === 0) return "";
    let d = `M ${pts[0].x} ${pts[0].y}`;
    for (let i = 0; i < pts.length - 1; i++) {
      const cur = pts[i];
      const next = pts[i + 1];
      const cx1 = cur.x + (next.x - cur.x) * 0.45;
      const cy1 = cur.y;
      const cx2 = cur.x + (next.x - cur.x) * 0.55;
      const cy2 = next.y;
      d += ` C ${cx1} ${cy1}, ${cx2} ${cy2}, ${next.x} ${next.y}`;
    }
    return d;
  };

  const revPath = generateSmoothPath(revCoords);
  const expPath = generateSmoothPath(expCoords);

  // Format forecast data for display
  const forecastPoints = forecastData?.data?.results?.forecast || [];
  const forecastTrend = forecastData?.data?.results?.trend || "increasing";
  const forecastChange = forecastData?.data?.results?.projected_net_change || 0;
  const forecastConfidence = forecastData?.data?.results?.confidence || 0.65;
  const forecastSource = forecastData?.source || "baseline_fallback";

  const handleExportReport = () => {
    const headers = ["Month,Revenue(k),Expenses(k)"];
    const rows = months.map((m, i) => `${m},${revenueData[i] ?? 0},${expenseData[i] ?? 0}`);
    const csv = [...headers, ...rows].join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `finance-analytics-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="flex min-h-screen bg-background text-foreground font-sans antialiased">
      <Sidebar />
      <div className="flex-1 pb-16 md:pl-[100px] flex flex-col min-w-0">
        <Header />
        <main className="flex-1 p-4 md:p-8 max-w-[1600px] mx-auto w-full space-y-6 animate-in fade-in-50 duration-500">
          {/* Page Title & Controls */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-white">Financial Analytics</h1>
              <p className="text-xs text-muted-foreground mt-1">
                Home <span className="text-muted-foreground/40">{'>'}</span> Analytics
              </p>
            </div>
            <div className="flex items-center gap-3">
              <button
                className="flex items-center gap-2 bg-black border border-white/[0.08] hover:border-white/20 text-white font-medium text-xs px-3.5 py-2 rounded-full transition-colors cursor-pointer"
                onClick={fetchAnalyticsAndForecast}
                disabled={loading}
              >
                <RefreshCw className={`w-3.5 h-3.5 text-muted-foreground ${loading ? "animate-spin" : ""}`} />
                <span>Refresh</span>
              </button>
              <button
                type="button"
                onClick={handleExportReport}
                className="flex items-center gap-2 bg-[#00c957] hover:bg-[#00b04c] text-black font-semibold text-xs px-4 py-2 rounded-full transition-colors shadow-lg shadow-[#00c957]/20 cursor-pointer"
              >
                <Download className="w-3.5 h-3.5 stroke-[2.5]" />
                Export Report
              </button>
            </div>
          </div>

          {error && (
            <div className="bg-rose-500/10 border border-rose-500/30 text-rose-400 px-4 py-3 rounded-2xl text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {/* 4 Stat Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <div className="bg-black border border-white/[0.08] rounded-3xl p-6 flex flex-col justify-between hover:border-white/20 transition-all shadow-sm">
              <div className="flex items-center justify-between text-muted-foreground text-xs font-medium">
                <span>Annual Net Profit</span>
                <TrendingUp className="w-4 h-4 text-[#00c957]" />
              </div>
              <div className="my-3">
                <div className="text-2xl sm:text-3xl font-bold text-[#00c957] tracking-tight">
                  {formatStat(stats.netProfit)}
                </div>
                <div className="flex items-center gap-1.5 text-xs text-[#00c957] mt-1 font-semibold">
                  <ArrowUpRight className="w-3.5 h-3.5" />
                  <span>{stats.operatingMargin > 0 ? "+" : ""}{stats.operatingMargin.toFixed(1)}% margin</span>
                </div>
              </div>
              <div className="text-[11px] text-muted-foreground">Income minus expenses</div>
            </div>

            <div className="bg-black border border-white/[0.08] rounded-3xl p-6 flex flex-col justify-between hover:border-white/20 transition-all shadow-sm">
              <div className="flex items-center justify-between text-muted-foreground text-xs font-medium">
                <span>Operating Margin</span>
                <Activity className="w-4 h-4 text-[#06b6d4]" />
              </div>
              <div className="my-3">
                <div className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
                  {stats.operatingMargin.toFixed(1)}%
                </div>
                <div className="flex items-center gap-1.5 text-xs text-[#06b6d4] mt-1 font-semibold">
                  <ArrowUpRight className="w-3.5 h-3.5" />
                  <span>{stats.operatingMargin > 40 ? "Above 40% benchmark" : "Below 40% benchmark"}</span>
                </div>
              </div>
              <div className="text-[11px] text-muted-foreground">Profit / Revenue ratio</div>
            </div>

            <div className="bg-black border border-white/[0.08] rounded-3xl p-6 flex flex-col justify-between hover:border-white/20 transition-all shadow-sm">
              <div className="flex items-center justify-between text-muted-foreground text-xs font-medium">
                <span>Total Expenditure</span>
                <TrendingDown className="w-4 h-4 text-[#ec4899]" />
              </div>
              <div className="my-3">
                <div className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
                  {formatStat(stats.totalExpenditure)}
                </div>
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-1 font-semibold">
                  <span>Tracked from transactions</span>
                </div>
              </div>
              <div className="text-[11px] text-muted-foreground">All expense categories</div>
            </div>

            <div className="bg-black border border-white/[0.08] rounded-3xl p-6 flex flex-col justify-between hover:border-white/20 transition-all shadow-sm">
              <div className="flex items-center justify-between text-muted-foreground text-xs font-medium">
                <span>Cash Flow Ratio</span>
                <Layers className="w-4 h-4 text-[#8b5cf6]" />
              </div>
              <div className="my-3">
                <div className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
                  {stats.cashFlowRatio.toFixed(2)}
                </div>
                <div className="flex items-center gap-1.5 text-xs text-[#8b5cf6] mt-1 font-semibold">
                  <span>{stats.cashFlowRatio > 1.5 ? "Healthy liquidity" : "Monitor cash flow"}</span>
                </div>
              </div>
              <div className="text-[11px] text-muted-foreground">Income / Expenses ratio</div>
            </div>
          </div>

          {/* Large Cash Flow Spline Chart */}
          <div className="bg-black border border-white/[0.08] rounded-3xl p-6 hover:border-white/20 transition-all shadow-sm">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-4">
              <div>
                <h2 className="text-sm font-semibold text-white">Revenue vs Expenses Trajectory</h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  12-month performance comparison (values in {currencySymbol}k)
                </p>
              </div>
              <div className="flex items-center gap-4 text-xs font-medium">
                <div className="flex items-center gap-2">
                  <span className="w-3 h-1 rounded-full bg-[#00c957]" />
                  <span className="text-white">Revenue</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-3 h-1 rounded-full bg-[#06b6d4]" />
                  <span className="text-white">Expenses</span>
                </div>
              </div>
            </div>

            <div className="relative w-full overflow-hidden">
              <svg viewBox={`0 0 ${svgWidth} ${svgHeight}`} className="w-full h-auto overflow-visible select-none">
                <defs>
                  <linearGradient id="revGrad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#00c957" stopOpacity="0.25" />
                    <stop offset="100%" stopColor="#00c957" stopOpacity="0" />
                  </linearGradient>
                </defs>

                {/* Y grid lines */}
                {[maxY, maxY * 0.66, maxY * 0.33, 0].map((tick) => {
                  const y = paddingTop + chartH - (tick / maxY) * chartH;
                  return (
                    <g key={tick}>
                      <text x={paddingLeft - 10} y={y + 4} textAnchor="end" className="fill-[#526658] text-[10px]">
                        {currencySymbol}{Math.round(tick)}k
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

                {/* Revenue Curve */}
                <path
                  d={revPath}
                  fill="none"
                  stroke="#00c957"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  style={{
                    strokeDasharray: 2000,
                    strokeDashoffset: mounted ? 0 : 2000,
                    transition: "stroke-dashoffset 2s cubic-bezier(0.25, 1, 0.5, 1)",
                  }}
                />

                {/* Expenses Curve */}
                <path
                  d={expPath}
                  fill="none"
                  stroke="#06b6d4"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                  style={{
                    strokeDasharray: 2000,
                    strokeDashoffset: mounted ? 0 : 2000,
                    transition: "stroke-dashoffset 2s cubic-bezier(0.25, 1, 0.5, 1) 0.3s",
                  }}
                />

                {/* Interactive Points */}
                {revCoords.map((pt, i) => (
                  <g key={i} className="cursor-pointer group" onMouseEnter={() => setHoveredIdx(i)} onMouseLeave={() => setHoveredIdx(null)}>
                    <circle
                      cx={pt.x}
                      cy={pt.y}
                      r={hoveredIdx === i ? 6 : 4}
                      fill="#00c957"
                      stroke="#000000"
                      strokeWidth="2"
                      className="transition-all duration-150"
                    />
                    <text
                      x={pt.x}
                      y={svgHeight - 10}
                      textAnchor="middle"
                      className={`text-[10px] font-medium transition-colors ${
                        hoveredIdx === i ? "fill-[#00c957] font-bold" : "fill-[#526658]"
                      }`}
                    >
                      {months[i]}
                    </text>
                  </g>
                ))}
              </svg>
            </div>
          </div>

          {/* Forecast Panel */}
          {forecastData && (
            <div className="bg-black border border-white/[0.08] rounded-3xl p-6 hover:border-white/20 transition-all shadow-sm">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 mb-4">
                <div>
                  <h2 className="text-sm font-semibold text-white">30-Day Cash Flow Forecast</h2>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {forecastSource === "python_ml_service" ? "🤖 ML Model (Scikit-Learn)" : "📊 Statistical Projection"} • Confidence: {Math.round(forecastConfidence * 100)}%
                  </p>
                </div>
                <div className="flex items-center gap-4 text-xs font-medium">
                  <div className="flex items-center gap-2">
                    <span className="w-3 h-1 rounded-full bg-[#00c957]" />
                    <span className="text-white">Projected Balance</span>
                  </div>
                  <span className={`text-white ${forecastTrend === "increasing" ? "text-[#00c957]" : "text-rose-400"}`}>
                    {forecastTrend === "increasing" ? "▲" : "▼"} {formatCurrency(forecastChange)} net change
                  </span>
                </div>
              </div>

              {/* Mini forecast sparkline */}
              <div className="h-32 relative">
                <svg viewBox="0 0 800 128" className="w-full h-full">
                  {forecastPoints.length > 1 && (
                    <>
                      <defs>
                        <linearGradient id="fcGrad" x1="0" y1="0" x2="0" y2="1">
                          <stop offset="0%" stopColor="#00c957" stopOpacity="0.25" />
                          <stop offset="100%" stopColor="#00c957" stopOpacity="0" />
                        </linearGradient>
                      </defs>
                      {(() => {
                        const fcVals = forecastPoints.map(p => p.predicted_balance);
                        const fcMin = Math.min(...fcVals);
                        const fcMax = Math.max(...fcVals);
                        const fcChartW = 760;
                        const fcChartH = 80;
                        const fcPadL = 20;
                        const fcPadT = 20;

                        const coords = fcVals.map((val, i) => ({
                          x: fcPadL + (i / (fcVals.length - 1)) * fcChartW,
                          y: fcPadT + fcChartH - ((val - fcMin) / (fcMax - fcMin || 1)) * fcChartH,
                        }));

                        let path = `M ${coords[0].x} ${coords[0].y}`;
                        for (let i = 0; i < coords.length - 1; i++) {
                          const cur = coords[i];
                          const next = coords[i + 1];
                          const cx1 = cur.x + (next.x - cur.x) * 0.45;
                          const cy1 = cur.y;
                          const cx2 = cur.x + (next.x - cur.x) * 0.55;
                          const cy2 = next.y;
                          path += ` C ${cx1} ${cy1}, ${cx2} ${cy2}, ${next.x} ${next.y}`;
                        }

                        return (
                          <>
                            <path d={path} fill="none" stroke="#00c957" strokeWidth="2" strokeLinecap="round" />
                            <path d={`${path} L ${coords[coords.length - 1].x} ${fcPadT + fcChartH} L ${coords[0].x} ${fcPadT + fcChartH} Z`} fill="url(#fcGrad)" />
                          </>
                        );
                      })()}
                    </>
                  )}
                </svg>
              </div>
            </div>
          )}

          {forecastError && (
            <div className="bg-amber-500/10 border border-amber-500/30 text-amber-400 px-4 py-3 rounded-2xl text-xs flex items-center gap-2">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{forecastError}</span>
            </div>
          )}

          {/* Anomaly Detection Panel */}
          <div className="bg-black border border-white/[0.08] rounded-3xl p-6 hover:border-white/20 transition-all shadow-sm">
            <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-2.5">
                <div className="p-2 rounded-xl bg-amber-500/15 text-amber-400 border border-amber-500/25">
                  <ShieldAlert className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold text-white">Unusual Spending &amp; Anomaly Detection</h2>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    {anomalySource === "python_ml_service"
                      ? "IsolationForest ML Model"
                      : "Statistical IQR / Z-Score Outlier Detector"}
                  </p>
                </div>
              </div>
              <span className="text-[11px] font-semibold px-3 py-1 rounded-full bg-white/5 border border-white/10 text-muted-foreground">
                {anomalies.length} {anomalies.length === 1 ? "flag detected" : "flags detected"}
              </span>
            </div>

            {anomalies.length === 0 ? (
              <div className="p-4 rounded-2xl bg-[#0a180e] border border-white/[0.06] text-xs text-muted-foreground">
                No unusual transaction spikes detected across your active transaction history.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {anomalies.map((item, idx) => (
                  <div
                    key={item.id || idx}
                    className="p-4 rounded-2xl bg-amber-950/20 border border-amber-500/30 flex items-start justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="text-xs font-bold text-white truncate">{item.title}</div>
                      <div className="text-[11px] text-amber-300 mt-0.5">{item.category}</div>
                      <p className="text-[11px] text-muted-foreground mt-1 leading-relaxed">{item.reason}</p>
                    </div>
                    <div className="text-sm font-bold text-amber-400 shrink-0">
                      {formatCurrency(item.amount)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </main>
      </div>
    </div>
  );
}