"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import Sidebar from "@/components/Sidebar";
import Header from "@/components/Header";
import { useCurrency } from "@/context/CurrencyContext";
import { useAuth } from "@/context/AuthContext";
import {
  useFinanceData,
  getFinanceIcon,
  WalletAccount,
  WalletTransaction,
} from "@/context/FinanceDataContext";
import {
  Hexagon,
  ArrowUpRight,
  Download,
  Building2,
  User,
  CreditCard,
  Settings,
  CheckCircle2,
  X,
  Shield,
  ExternalLink,
  ChevronRight,
  TrendingUp,
  Building,
  Landmark,
  Wallet,
  Coins,
} from "lucide-react";

interface ProfileAccountData {
  id: string;
  tabLabel: string;
  name: string;
  accountNumber: string;
  balanceAmount: number;
  badge: string;
  averageAmount: number;
  highestAmount: number;
  lowestAmount: number;
  dataPoints: { date: string; value: number }[];
}

// Sparkline data for Left Card Recent Spending (10 Mar - 16 Mar)
const recentSpendingDays = [
  { day: "10 Mar", val: 24 },
  { day: "11 Mar", val: 19 },
  { day: "12 Mar", val: 32 },
  { day: "13 Mar", val: 29 },
  { day: "14 Mar", val: 42 },
  { day: "15 Mar", val: 39 },
  { day: "16 Mar", val: 49 },
];

// Generate mock analytics data for a wallet based on its transactions
function generateAccountAnalytics(wallet: WalletAccount, transactions: WalletTransaction[]): ProfileAccountData {
  const walletTxs = transactions.filter(t => t.walletId === wallet.id);
  const values = walletTxs.map(t => t.amount).filter(v => v > 0);

  const averageAmount = values.length > 0
    ? values.reduce((a, b) => a + b, 0) / values.length
    : wallet.balance * 0.05;
  const highestAmount = values.length > 0 ? Math.max(...values) : wallet.balance * 0.2;
  const lowestAmount = values.length > 0 ? Math.min(...values) : wallet.balance * 0.01;

  // Generate deterministic 12-point analytics series from wallet transactions
  const dates = ["4 Jan", "5 Jan", "6 Jan", "7 Jan", "8 Jan", "9 Jan", "10 Jan", "11 Jan", "12 Jan", "13 Jan", "14 Jan", "15 Jan"];
  const weights = [0.65, 0.9, 0.78, 1.12, 0.95, 1.25, 0.85, 1.05, 0.92, 1.18, 1.08, 1.32];
  const dataPoints = dates.map((date, i) => {
    const tx = walletTxs[i];
    const value = tx ? Math.round(tx.amount) : Math.max(0, Math.round(averageAmount * weights[i % weights.length]));
    return { date, value };
  });

  // Determine badge based on wallet type and balance
  let badge = "Standard";
  if (wallet.isDefault) badge = "Primary";
  else if (wallet.type === "card") badge = wallet.name.includes("Visa") ? "Travel" : "Daily";
  else if (wallet.type === "investment") badge = "Growth";
  else if (wallet.type === "wallet") badge = "Cash";

  // Short account number (last 4 digits of wallet ID or generated)
  const accountNumber = `•••• ${wallet.id.slice(-4).toUpperCase()}`;

  // Tab label based on wallet name
  const tabLabel = wallet.name.length > 10
    ? wallet.name.split(" ")[0]
    : wallet.name;

  return {
    id: wallet.id,
    tabLabel,
    name: wallet.name,
    accountNumber,
    balanceAmount: wallet.balance,
    badge,
    averageAmount,
    highestAmount,
    lowestAmount,
    dataPoints,
  };
}

export default function ProfilePage() {
  const { currencySymbol } = useCurrency();
  const { user, accountType } = useAuth();
  const {
    wallets,
    activeWalletId,
    setActiveWalletId,
    walletTransactions,
    toggleFreezeWallet,
    totalBudgetAllocated,
    totalBudgetSpent,
  } = useFinanceData();

  const [activeAccountTab, setActiveAccountTab] = useState<string>("");
  const [activeNavTab, setActiveNavTab] = useState<"profile" | "accounts" | "settings">("profile");
  const [showManageModal, setShowManageModal] = useState(false);
  const [exportNotice, setExportNotice] = useState<string | null>(null);

  const profileName = user?.displayName || "Workspace Owner";
  const profileEmail = user?.email || "owner@finance.local";
  const profileInitials = profileName
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || "")
    .join("") || "FM";
  const budgetPct =
    totalBudgetAllocated > 0
      ? Math.min(100, Math.round((totalBudgetSpent / totalBudgetAllocated) * 100))
      : 0;
  const budgetRemaining = Math.max(0, totalBudgetAllocated - totalBudgetSpent);

  // Initialize active tab from activeWalletId or first wallet
  useEffect(() => {
    if (wallets.length > 0 && !activeAccountTab) {
      setActiveAccountTab(activeWalletId || wallets[0].id);
    }
  }, [wallets, activeWalletId, activeAccountTab]);

  // Sync activeWalletId when tab changes
  useEffect(() => {
    if (activeAccountTab) {
      setActiveWalletId(activeAccountTab);
    }
  }, [activeAccountTab, setActiveWalletId]);

  // Generate analytics for each wallet
  const accountsList = useMemo(() =>
    wallets.map(w => generateAccountAnalytics(w, walletTransactions)),
    [wallets, walletTransactions]
  );

  const activeAccount = accountsList.find((a) => a.id === activeAccountTab) || accountsList[0];

  const handleExport = () => {
    if (!activeAccount) return;
    const rows = [
      "Date,Amount",
      ...activeAccount.dataPoints.map((pt) => `${pt.date},${pt.value}`),
    ];
    const blob = new Blob([rows.join("\n")], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${activeAccount.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-statement.csv`;
    a.click();
    URL.revokeObjectURL(url);

    setExportNotice(`Exported ${activeAccount.name} statement (CSV).`);
    setTimeout(() => setExportNotice(null), 3500);
  };

  return (
    <div className="flex min-h-screen bg-background text-foreground font-sans antialiased">
      <Sidebar />
      <div className="flex-1 pb-16 md:pl-[100px] flex flex-col min-w-0">
        <Header />

        <main className="flex-1 p-4 md:p-8 max-w-[1600px] mx-auto w-full space-y-6 animate-in fade-in-50 duration-500">
          {/* Header Row: Title & Breadcrumb matching exact Template */}
          <div className="flex items-center justify-between">
            <h1 className="text-2xl sm:text-3xl font-extrabold tracking-tight text-slate-900 dark:text-white">
              Profile
            </h1>
            <nav className="text-xs font-medium text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
              <span>Home</span>
              <span className="text-slate-400 dark:text-slate-600">{'>'}</span>
              <span className="text-slate-800 dark:text-white font-bold">Profile</span>
            </nav>
          </div>

          {/* Export Toast Notification */}
          {exportNotice && (
            <div className="flex items-center gap-2.5 px-4 py-2.5 rounded-2xl bg-[#00c957]/15 border border-[#00c957]/30 text-[#00c957] text-xs font-semibold animate-in slide-in-from-top duration-300">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{exportNotice}</span>
            </div>
          )}

          {/* 2-Column Responsive Grid matching Template */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            {/* ======================================================== */}
            {/* LEFT COLUMN: Profile Overview Container                   */}
            {/* ======================================================== */}
            <div className="lg:col-span-4 bg-[#dff3e7] dark:bg-[#0a180e] border border-[#cbe8d5] dark:border-white/[0.08] rounded-[28px] p-3.5 sm:p-4.5 shadow-sm">
              {/* Outer Header: Profile Overview ⬡ */}
              <div className="flex items-center gap-2 px-2 pt-1 pb-3">
                <span className="text-sm font-bold text-slate-800 dark:text-white">
                  Profile Overview
                </span>
                <Hexagon className="w-3.5 h-3.5 text-[#00c957] stroke-[2.5]" />
              </div>

              {/* Main White Card inside Left Container */}
              <div className="bg-white dark:bg-black rounded-[24px] p-5 border border-[#cbe8d5]/60 dark:border-white/[0.08] shadow-xs">
                {/* User Avatar, Name, Email, Workspace Badge */}
                <div className="flex items-center gap-3.5">
                  <div className="w-12 h-12 rounded-full bg-[#00c957] flex items-center justify-center text-white font-bold text-sm tracking-wide shrink-0 shadow-md shadow-[#00c957]/20">
                    {profileInitials}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h2 className="text-base font-bold text-slate-900 dark:text-white truncate leading-tight">
                      {profileName}
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 truncate mt-0.5 leading-tight">
                      {profileEmail}
                    </p>
                    <span className="inline-block bg-[#eafaf0] dark:bg-[#00c957]/15 text-[#00c957] text-[10px] font-bold px-2.5 py-0.5 rounded-full mt-1.5 border border-[#00c957]/25">
                      {accountType === "demo"
                        ? "Live Demo"
                        : accountType === "group_family"
                        ? "Group · Family"
                        : "Individual"}
                    </span>
                  </div>
                </div>

                {/* Monthly Budget Section */}
                <div className="mt-5 bg-[#edf7ef] dark:bg-[#0e2114] rounded-2xl p-4 border border-[#d8ebe0] dark:border-white/[0.05]">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-semibold text-slate-700 dark:text-slate-300">
                      Monthly Budget
                    </span>
                    <span className="font-extrabold text-slate-900 dark:text-white">
                      {currencySymbol}{totalBudgetSpent.toLocaleString()} / {currencySymbol}{totalBudgetAllocated.toLocaleString()}
                    </span>
                  </div>

                  {/* Progress Bar */}
                  <div className="w-full h-2.5 bg-slate-200/90 dark:bg-white/10 rounded-full overflow-hidden my-3">
                    <div
                      className="h-full bg-[#00c957] rounded-full transition-all duration-1000 ease-out"
                      style={{ width: `${budgetPct}%` }}
                    />
                  </div>

                  <div className="flex items-center justify-between text-[11px]">
                    <span className="font-bold text-[#00c957]">{budgetPct}% spent</span>
                    <span className="font-medium text-slate-500 dark:text-slate-400">
                      {currencySymbol}{budgetRemaining.toLocaleString()} remaining
                    </span>
                  </div>
                </div>

                {/* Recent Spending Section */}
                <div className="mt-4 bg-[#edf7ef] dark:bg-[#0e2114] rounded-2xl p-4 border border-[#d8ebe0] dark:border-white/[0.05]">
                  <div className="flex items-center justify-between mb-2">
                    <span className="text-xs font-bold text-slate-900 dark:text-white">
                      Recent Spending
                    </span>
                    <button
                      onClick={() => accountsList.length > 0 && setActiveAccountTab(accountsList[0].id)}
                      className="text-xs font-semibold text-[#00c957] flex items-center gap-0.5 hover:underline transition-all cursor-pointer"
                    >
                      <span>{accountsList[0]?.tabLabel || "Primary Account"}</span>
                      <ArrowUpRight className="w-3.5 h-3.5 stroke-[2.5]" />
                    </button>
                  </div>

                  {/* Sparkline Curve */}
                  <RecentSpendingSparkline data={recentSpendingDays} />
                </div>
              </div>

              {/* Bottom 3 Navigation Action Buttons */}
              <div className="grid grid-cols-3 gap-2.5 mt-3.5">
                <button
                  onClick={() => setActiveNavTab("profile")}
                  className={`flex flex-col items-center justify-center py-3 px-2 rounded-2xl border transition-all text-center cursor-pointer ${
                    activeNavTab === "profile"
                      ? "bg-white dark:bg-[#0a180e] border-[#00c957]/50 shadow-sm shadow-[#00c957]/15"
                      : "bg-white/70 dark:bg-white/[0.03] hover:bg-white dark:hover:bg-white/[0.06] border-[#cbe8d5]/80 dark:border-white/[0.05]"
                  }`}
                >
                  <User className="w-4 h-4 text-[#00c957] stroke-[2.5] mb-1" />
                  <span className="text-xs font-bold text-slate-800 dark:text-white">Profile</span>
                </button>

                <button
                  onClick={() => setActiveNavTab("accounts")}
                  className={`flex flex-col items-center justify-center py-3 px-2 rounded-2xl border transition-all text-center cursor-pointer ${
                    activeNavTab === "accounts"
                      ? "bg-white dark:bg-[#0a180e] border-[#00c957]/50 shadow-sm shadow-[#00c957]/15"
                      : "bg-white/70 dark:bg-white/[0.03] hover:bg-white dark:hover:bg-white/[0.06] border-[#cbe8d5]/80 dark:border-white/[0.05]"
                  }`}
                >
                  <CreditCard className="w-4 h-4 text-[#00c957] stroke-[2.5] mb-1" />
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Accounts
                  </span>
                </button>

                <button
                  onClick={() => setActiveNavTab("settings")}
                  className={`flex flex-col items-center justify-center py-3 px-2 rounded-2xl border transition-all text-center cursor-pointer ${
                    activeNavTab === "settings"
                      ? "bg-white dark:bg-[#0a180e] border-[#00c957]/50 shadow-sm shadow-[#00c957]/15"
                      : "bg-white/70 dark:bg-white/[0.03] hover:bg-white dark:hover:bg-white/[0.06] border-[#cbe8d5]/80 dark:border-white/[0.05]"
                  }`}
                >
                  <Settings className="w-4 h-4 text-[#00c957] stroke-[2.5] mb-1" />
                  <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                    Settings
                  </span>
                </button>
              </div>
            </div>

            {/* ======================================================== */}
            {/* RIGHT COLUMN: Connected Accounts & Analytics Chart       */}
            {/* ======================================================== */}
            <div className="lg:col-span-8 bg-white dark:bg-black rounded-[28px] sm:rounded-3xl p-6 sm:p-8 border border-[#cbe8d5]/60 dark:border-white/[0.08] shadow-sm">
              {/* Header Title */}
              <h2 className="text-lg font-bold text-slate-900 dark:text-white mb-5">
                Connected Accounts
              </h2>

              {/* Tabs Switcher - Dynamic from wallets */}
              <div className="bg-[#dff3e7] dark:bg-[#0e2114] p-1 rounded-full flex items-center justify-between gap-1 mb-6 border border-[#cbe8d5] dark:border-white/[0.05]">
                {accountsList.map((account) => {
                  const isActive = activeAccountTab === account.id;
                  return (
                    <button
                      key={account.id}
                      onClick={() => setActiveAccountTab(account.id)}
                      className={`flex-1 text-center py-2 px-3 sm:px-6 rounded-full text-xs font-bold transition-all cursor-pointer ${
                        isActive
                          ? "bg-[#00c957] text-white shadow-md shadow-[#00c957]/20"
                          : "text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                      }`}
                    >
                      {account.tabLabel}
                    </button>
                  );
                })}
              </div>

              {/* Active Account Info Row */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 pb-1">
                <div className="flex items-center gap-3.5">
                  <div className="w-10 h-10 rounded-full bg-[#00c957] text-white flex items-center justify-center shrink-0 shadow-md shadow-[#00c957]/20">
                    {(() => {
                      const wallet = wallets.find(w => w.id === activeAccount.id);
                      const Icon = wallet ? getFinanceIcon(wallet.iconName) : Building2;
                      return <Icon className="w-5 h-5 stroke-[2.2]" />;
                    })()}
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-900 dark:text-white leading-tight">
                      {activeAccount.name}
                    </h3>
                    <div className="flex items-center gap-2 text-xs mt-1">
                      <span className="text-slate-500 dark:text-slate-400 font-medium">
                        {activeAccount.accountNumber}
                      </span>
                      <span className="text-slate-400 dark:text-slate-600">•</span>
                      <span className="font-extrabold text-slate-900 dark:text-white">
                        {currencySymbol}{activeAccount.balanceAmount.toLocaleString("en-US", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                      </span>
                      <span className="text-slate-400 dark:text-slate-600">•</span>
                      <span className="font-bold text-[#00c957]">{activeAccount.badge}</span>
                    </div>
                  </div>
                </div>

                {/* Action Buttons: Export & Manage */}
                <div className="flex items-center gap-2.5">
                  <button
                    onClick={handleExport}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-full border border-slate-200 dark:border-white/10 hover:bg-slate-50 dark:hover:bg-white/5 text-xs font-semibold text-slate-700 dark:text-slate-200 transition-colors shadow-xs cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>Export</span>
                  </button>

                  <button
                    onClick={() => setShowManageModal(true)}
                    className="px-5 py-2 rounded-full bg-[#00c957] hover:bg-[#00b04c] text-white text-xs font-bold transition-all shadow-md shadow-[#00c957]/25 cursor-pointer"
                  >
                    Manage
                  </button>
                </div>
              </div>

              {/* Main Spline Analytics Chart */}
              <div className="w-full">
                <MainAccountAnalyticsChart data={activeAccount.dataPoints} currencySymbol={currencySymbol} />
              </div>

              {/* Bottom 3 Metric Cards: Average | Highest | Lowest */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mt-6">
                <div className="bg-[#dff3e7] dark:bg-[#0e2114] border border-[#cbe8d5]/80 dark:border-white/[0.05] rounded-2xl p-4 text-center">
                  <div className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                    Average
                  </div>
                  <div className="text-xl font-extrabold text-[#00c957] mt-1">
                    {currencySymbol}{activeAccount.averageAmount.toFixed(2)}
                  </div>
                </div>

                <div className="bg-[#dff3e7] dark:bg-[#0e2114] border border-[#cbe8d5]/80 dark:border-white/[0.05] rounded-2xl p-4 text-center">
                  <div className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                    Highest
                  </div>
                  <div className="text-xl font-extrabold text-slate-900 dark:text-white mt-1">
                    {currencySymbol}{activeAccount.highestAmount.toFixed(2)}
                  </div>
                </div>

                <div className="bg-[#dff3e7] dark:bg-[#0e2114] border border-[#cbe8d5]/80 dark:border-white/[0.05] rounded-2xl p-4 text-center">
                  <div className="text-xs font-semibold text-slate-600 dark:text-slate-400">
                    Lowest
                  </div>
                  <div className="text-xl font-extrabold text-slate-900 dark:text-white mt-1">
                    {currencySymbol}{activeAccount.lowestAmount.toFixed(2)}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>

      {/* Account Manage Modal */}
      {showManageModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white dark:bg-black border border-slate-200 dark:border-white/[0.08] rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl space-y-5 animate-in zoom-in-95 duration-200">
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 dark:border-white/[0.08]">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-full bg-[#00c957] text-white flex items-center justify-center">
                  {(() => {
                    const wallet = wallets.find(w => w.id === activeAccount.id);
                    const Icon = wallet ? getFinanceIcon(wallet.iconName) : Building2;
                    return <Icon className="w-4 h-4" />;
                  })()}
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900 dark:text-white">
                    Manage {activeAccount.name}
                  </h3>
                  <p className="text-[11px] text-slate-500">{activeAccount.accountNumber}</p>
                </div>
              </div>
              <button
                onClick={() => setShowManageModal(false)}
                className="p-1 rounded-full text-slate-400 hover:text-slate-700 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-white/10"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs">
              <div className="p-3 rounded-2xl bg-[#edf7ef] dark:bg-[#0e2114] border border-[#d8ebe0] dark:border-white/[0.05] flex items-center justify-between">
                <div>
                  <span className="font-bold text-slate-800 dark:text-white">Default Account</span>
                  <p className="text-[11px] text-slate-500">Use for recurring bills & settlements</p>
                </div>
                <input
                  type="checkbox"
                  defaultChecked={activeAccount.badge === "Primary"}
                  className="w-4 h-4 accent-[#00c957]"
                />
              </div>

              <div className="p-3 rounded-2xl bg-[#edf7ef] dark:bg-[#0e2114] border border-[#d8ebe0] dark:border-white/[0.05] flex items-center justify-between">
                <div>
                  <span className="font-bold text-slate-800 dark:text-white">Instant Spending Alert</span>
                  <p className="text-[11px] text-slate-500">Notify for transactions {'>'} {currencySymbol}100</p>
                </div>
                <input type="checkbox" defaultChecked className="w-4 h-4 accent-[#00c957]" />
              </div>

              <div className="p-3 rounded-2xl bg-[#edf7ef] dark:bg-[#0e2114] border border-[#d8ebe0] dark:border-white/[0.05] flex items-center justify-between">
                <div>
                  <span className="font-bold text-slate-800 dark:text-white">Account Nickname</span>
                  <p className="text-[11px] text-slate-500">Customize display label</p>
                </div>
                <input
                  type="text"
                  defaultValue={activeAccount.name}
                  className="bg-white dark:bg-black border border-slate-200 dark:border-white/10 rounded-xl px-2.5 py-1 text-xs text-slate-800 dark:text-white outline-none w-32"
                />
              </div>
            </div>

            <div className="pt-2 flex items-center justify-end gap-2.5">
              <button
                onClick={() => setShowManageModal(false)}
                className="px-4 py-2 rounded-full border border-slate-200 dark:border-white/10 text-xs font-semibold text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-white/5"
              >
                Cancel
              </button>
              <button
                onClick={() => setShowManageModal(false)}
                className="px-5 py-2 rounded-full bg-[#00c957] hover:bg-[#00b04c] text-white text-xs font-bold shadow-md shadow-[#00c957]/20"
              >
                Save Settings
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

// =========================================================================
// Sparkline Chart Component for Recent Spending (Left Card)
// =========================================================================
function RecentSpendingSparkline({ data }: { data: { day: string; val: number }[] }) {
  const width = 280;
  const height = 75;
  const paddingX = 12;
  const paddingTop = 10;
  const paddingBottom = 22;

  const chartW = width - paddingX * 2;
  const chartH = height - paddingTop - paddingBottom;
  const maxVal = 55;

  const points = data.map((d, i) => ({
    x: paddingX + (i / (data.length - 1)) * chartW,
    y: paddingTop + chartH - (d.val / maxVal) * chartH,
    ...d,
  }));

  // Smooth curve through points
  let path = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const curr = points[i];
    const next = points[i + 1];
    const cpX1 = curr.x + (next.x - curr.x) * 0.45;
    const cpY1 = curr.y;
    const cpX2 = curr.x + (next.x - curr.x) * 0.55;
    const cpY2 = next.y;
    path += ` C ${cpX1} ${cpY1}, ${cpX2} ${cpY2}, ${next.x} ${next.y}`;
  }

  const areaPath = `${path} L ${points[points.length - 1].x} ${
    paddingTop + chartH
  } L ${points[0].x} ${paddingTop + chartH} Z`;

  return (
    <div className="w-full">
      <svg viewBox={`0 0 ${width} ${height}`} className="w-full h-auto overflow-visible">
        <defs>
          <linearGradient id="sparklineGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#00c957" stopOpacity="0.28" />
            <stop offset="100%" stopColor="#00c957" stopOpacity="0.0" />
          </linearGradient>
        </defs>

        {/* Gradient fill */}
        <path d={areaPath} fill="url(#sparklineGrad)" />

        {/* Stroke line */}
        <path
          d={path}
          fill="none"
          stroke="#00c957"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />

        {/* Date Labels below chart */}
        {points.map((pt, i) => (
          <text
            key={i}
            x={pt.x}
            y={height - 4}
            textAnchor="middle"
            className="fill-slate-500 dark:fill-slate-400 font-medium"
            style={{ fontSize: "8px" }}
          >
            {pt.day}
          </text>
        ))}
      </svg>
    </div>
  );
}

// =========================================================================
// Main Account Analytics Chart Component (Right Card)
// Spline Bézier curve matching template: Y-axis [320, 240, 160, 80, 0]
// X-axis: 4 Jan, 5 Jan, 6 Jan, 7 Jan, 8 Jan, 9 Jan, 10 Jan, 11 Jan, 12 Jan, 13 Jan, 14 Jan, 15 Jan
// =========================================================================
function MainAccountAnalyticsChart({
  data,
  currencySymbol = "$",
}: {
  data: { date: string; value: number }[];
  currencySymbol?: string;
}) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const svgWidth = 720;
  const svgHeight = 280;
  const paddingLeft = 45;
  const paddingRight = 20;
  const paddingTop = 25;
  const paddingBottom = 40;

  const chartWidth = svgWidth - paddingLeft - paddingRight;
  const chartHeight = svgHeight - paddingTop - paddingBottom;
  const maxY = 320;

  const points = data.map((pt, i) => ({
    x: paddingLeft + (i / (data.length - 1)) * chartWidth,
    y: paddingTop + chartHeight - (pt.value / maxY) * chartHeight,
    ...pt,
  }));

  // Cubic Bézier spline string
  let linePath = `M ${points[0].x} ${points[0].y}`;
  for (let i = 0; i < points.length - 1; i++) {
    const current = points[i];
    const next = points[i + 1];
    const controlX1 = current.x + (next.x - current.x) * 0.45;
    const controlY1 = current.y;
    const controlX2 = current.x + (next.x - current.x) * 0.55;
    const controlY2 = next.y;
    linePath += ` C ${controlX1} ${controlY1}, ${controlX2} ${controlY2}, ${next.x} ${next.y}`;
  }

  const areaPath = `${linePath} L ${points[points.length - 1].x} ${
    paddingTop + chartHeight
  } L ${points[0].x} ${paddingTop + chartHeight} Z`;

  const yTicks = [320, 240, 160, 80, 0];

  return (
    <div className="relative w-full overflow-hidden select-none">
      <svg
        viewBox={`0 0 ${svgWidth} ${svgHeight}`}
        className="w-full h-auto overflow-visible"
        onMouseLeave={() => setHoveredIndex(null)}
      >
        <defs>
          <linearGradient id="mainAreaGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#00c957" stopOpacity="0.24" />
            <stop offset="85%" stopColor="#00c957" stopOpacity="0.04" />
            <stop offset="100%" stopColor="#00c957" stopOpacity="0.0" />
          </linearGradient>
        </defs>

        {/* Horizontal Grid lines and Y-axis labels */}
        {yTicks.map((tick) => {
          const y = paddingTop + chartHeight - (tick / maxY) * chartHeight;
          return (
            <g key={tick}>
              <line
                x1={paddingLeft}
                y1={y}
                x2={svgWidth - paddingRight}
                y2={y}
                className="stroke-slate-100 dark:stroke-white/[0.04]"
                strokeWidth="1"
              />
              <text
                x={paddingLeft - 10}
                y={y + 3.5}
                textAnchor="end"
                className="fill-slate-400 dark:fill-slate-500 font-medium"
                style={{ fontSize: "11px" }}
              >
                {tick}
              </text>
            </g>
          );
        })}

        {/* Gradient Area Fill */}
        <path d={areaPath} fill="url(#mainAreaGrad)" className="transition-all duration-500" />

        {/* Main Spline Curve */}
        <path
          d={linePath}
          fill="none"
          stroke="#00c957"
          strokeWidth="2.6"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="transition-all duration-500"
        />

        {/* X-axis date labels */}
        {points.map((pt, i) => (
          <text
            key={i}
            x={pt.x}
            y={svgHeight - 12}
            textAnchor="middle"
            className="fill-slate-500 dark:fill-slate-400 font-medium"
            style={{ fontSize: "10.5px" }}
          >
            {pt.date}
          </text>
        ))}

        {/* Interactive Hover Area overlay */}
        {points.map((pt, i) => {
          const isHovered = hoveredIndex === i;
          return (
            <g key={i}>
              <rect
                x={pt.x - 20}
                y={paddingTop}
                width={40}
                height={chartHeight}
                fill="transparent"
                className="cursor-pointer"
                onMouseEnter={() => setHoveredIndex(i)}
              />

              {isHovered && (
                <>
                  <line
                    x1={pt.x}
                    y1={paddingTop}
                    x2={pt.x}
                    y2={paddingTop + chartHeight}
                    stroke="#00c957"
                    strokeWidth="1.2"
                    strokeDasharray="3 3"
                    className="opacity-60"
                  />
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r="5"
                    className="fill-white dark:fill-black stroke-[#00c957]"
                    strokeWidth="2.5"
                  />
                </>
              )}
            </g>
          );
        })}
      </svg>

      {/* Floating Tooltip when hovering over a chart point */}
      {hoveredIndex !== null && (
        <div
          className="absolute z-20 pointer-events-none transform -translate-x-1/2 -translate-y-full bg-slate-900/90 dark:bg-black/95 text-white text-[11px] font-semibold py-1 px-2.5 rounded-lg border border-white/10 shadow-lg backdrop-blur-sm"
          style={{
            left: `${(points[hoveredIndex].x / svgWidth) * 100}%`,
            top: `${(points[hoveredIndex].y / svgHeight) * 100 - 4}%`,
          }}
        >
          <span>{points[hoveredIndex].date}: </span>
          <span className="text-[#00c957] font-bold">{currencySymbol}{points[hoveredIndex].value}.00</span>
        </div>
      )}
    </div>
  );
}