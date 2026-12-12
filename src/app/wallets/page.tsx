"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import Sidebar from "@/components/Sidebar";
import Header from "@/components/Header";
import { useCurrency } from "@/context/CurrencyContext";
import {
  useFinanceData,
  getFinanceIcon,
  calculateBillDynamicStatus,
} from "@/context/FinanceDataContext";
import {
  Calendar,
  Plus,
  CreditCard,
  Wallet,
  TrendingUp,
  TrendingDown,
  FileText,
  ArrowUpRight,
  ArrowDownRight,
  ArrowRightLeft,
  X,
  Check,
  AlertCircle,
  Snowflake,
  PieChart,
  ChevronDown,
  Database,
  Copy,
  Upload,
} from "lucide-react";

export default function WalletsPage() {
  const { currencySymbol } = useCurrency();
  const {
    backendConnected,
    wallets,
    activeWalletId,
    setActiveWalletId,
    addWallet,
    toggleFreezeWallet,
    depositToWallet,
    transferBetweenWallets,
    withdrawFromWallet,
    payBillFromWallet,
    walletTransactions,
    totalWalletsBalance,
    personalLiquidFunds,
    budgets,
    bills,
  } = useFinanceData();

  // Modals state
  const [isAddWalletOpen, setIsAddWalletOpen] = useState(false);
  const [isAddMoneyOpen, setIsAddMoneyOpen] = useState(false);
  const [isTransferOpen, setIsTransferOpen] = useState(false);
  const [isWithdrawOpen, setIsWithdrawOpen] = useState(false);
  const [isCardsOpen, setIsCardsOpen] = useState(false);
  const [isBillsOpen, setIsBillsOpen] = useState(false);
  const [isCsvOpen, setIsCsvOpen] = useState(false);
  const [csvText, setCsvText] = useState("Title,Amount,Type,Category\nSalary Bonus,1250,income,Salary\nCoffee Shop,18.50,expense,Food");
  const [csvWalletId, setCsvWalletId] = useState("");
  const [csvError, setCsvError] = useState("");
  const [toastMessage, setToastMessage] = useState("");

  const handleImportCsv = (e: React.FormEvent) => {
    e.preventDefault();
    setCsvError("");
    const targetId = csvWalletId || activeWalletId || wallets[0]?.id;
    if (!targetId) {
      setCsvError("Please select a target wallet.");
      return;
    }

    const lines = csvText
      .split(/\r?\n/)
      .map((l) => l.trim())
      .filter(Boolean);
    if (lines.length === 0) {
      setCsvError("Paste or upload at least one CSV row.");
      return;
    }

    const startIdx = lines[0].toLowerCase().includes("amount") ? 1 : 0;
    const seen = new Set(walletTransactions.map((t) => `${t.title.toLowerCase()}|${t.amount}`));
    let imported = 0;
    let skipped = 0;

    for (let i = startIdx; i < lines.length; i++) {
      const cols = lines[i].split(",").map((c) => c.trim());
      if (cols.length < 2) continue;
      // Support Title,Amount,Type,Category OR Date,Title,Amount,Type,Category
      const hasDatePrefix = !isNaN(Date.parse(cols[0])) && cols.length >= 3;
      const title = hasDatePrefix ? cols[1] : cols[0];
      const rawAmt = parseFloat(hasDatePrefix ? cols[2] : cols[1]);
      const rawType = (hasDatePrefix ? cols[3] : cols[2])?.toLowerCase() || (rawAmt < 0 ? "expense" : "income");
      const category = (hasDatePrefix ? cols[4] : cols[3]) || "Imported CSV";

      const amount = Math.abs(rawAmt);
      if (!title || !Number.isFinite(amount) || amount <= 0) continue;

      const sig = `${title.toLowerCase()}|${amount}`;
      if (seen.has(sig)) {
        skipped++;
        continue;
      }
      seen.add(sig);

      if (rawType === "expense" || rawAmt < 0) {
        const res = withdrawFromWallet(targetId, amount, title, `Imported (${category})`);
        if (res.ok) imported++;
        else skipped++;
      } else {
        depositToWallet(targetId, amount, `${title} (${category})`);
        imported++;
      }
    }

    setIsCsvOpen(false);
    setToastMessage(`CSV Import: ${imported} imported, ${skipped} skipped.`);
    setTimeout(() => setToastMessage(""), 3500);
  };

  // Period selector state
  const [selectedPeriod, setSelectedPeriod] = useState("November 2026");
  const [isPeriodOpen, setIsPeriodOpen] = useState(false);

  // Recent Transactions filter & expand state
  const [txFilter, setTxFilter] = useState<"all" | "expense" | "income" | "transfer">("all");
  const [showAllTx, setShowAllTx] = useState(false);

  // Add Wallet form state
  const [walletName, setWalletName] = useState("");
  const [walletType, setWalletType] = useState<"bank" | "card" | "wallet" | "investment">("bank");
  const [initialBalance, setInitialBalance] = useState("");
  const [walletColor, setWalletColor] = useState("#00c957");
  const [walletError, setWalletError] = useState("");

  // Add Money form state
  const [depositWalletId, setDepositWalletId] = useState("");
  const [depositAmount, setDepositAmount] = useState("");
  const [depositSource, setDepositSource] = useState("Direct Bank Deposit");
  const [depositError, setDepositError] = useState("");

  // Transfer Quick Action form state
  const [transferFromId, setTransferFromId] = useState("");
  const [transferToId, setTransferToId] = useState("");
  const [transferAmount, setTransferAmount] = useState("");
  const [transferNote, setTransferNote] = useState("");
  const [transferError, setTransferError] = useState("");

  // Withdraw / Expense (Connected to Budgets) form state
  const [withdrawWalletId, setWithdrawWalletId] = useState("");
  const [withdrawAmount, setWithdrawAmount] = useState("");
  const [withdrawTitle, setWithdrawTitle] = useState("");
  const [withdrawDesc, setWithdrawDesc] = useState("");
  const [withdrawBudgetId, setWithdrawBudgetId] = useState("");
  const [withdrawError, setWithdrawError] = useState("");

  // Bills Quick Action wallet selector
  const [billPayWalletId, setBillPayWalletId] = useState("");
  const [billPayError, setBillPayError] = useState("");

  const triggerToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(""), 3200);
  };

  // Modal Openers
  const handleOpenAddWallet = () => {
    setWalletName("");
    setWalletType("bank");
    setInitialBalance("");
    setWalletColor("#00c957");
    setWalletError("");
    setIsAddWalletOpen(true);
  };

  const handleOpenAddMoney = () => {
    setDepositWalletId(activeWalletId || wallets[0]?.id || "");
    setDepositAmount("");
    setDepositSource("Direct Bank Deposit");
    setDepositError("");
    setIsAddMoneyOpen(true);
  };

  const handleOpenTransfer = () => {
    const firstId = activeWalletId || wallets[0]?.id || "";
    const secondId = wallets.find((w) => w.id !== firstId)?.id || wallets[0]?.id || "";
    setTransferFromId(firstId);
    setTransferToId(secondId);
    setTransferAmount("");
    setTransferNote("");
    setTransferError("");
    setIsTransferOpen(true);
  };

  const handleOpenWithdraw = () => {
    setWithdrawWalletId(activeWalletId || wallets[0]?.id || "");
    setWithdrawAmount("");
    setWithdrawTitle("");
    setWithdrawDesc("");
    setWithdrawBudgetId(budgets[0]?.id || "");
    setWithdrawError("");
    setIsWithdrawOpen(true);
  };

  const handleOpenBillsQuickPay = () => {
    setBillPayWalletId(activeWalletId || wallets[0]?.id || "");
    setBillPayError("");
    setIsBillsOpen(true);
  };

  // Form Handlers
  const handleCreateWallet = (e: React.FormEvent) => {
    e.preventDefault();
    if (!walletName.trim()) {
      setWalletError("Please enter a wallet name.");
      return;
    }
    const balanceNum = parseFloat(initialBalance) || 0;
    if (balanceNum < 0) {
      setWalletError("Initial balance cannot be negative.");
      return;
    }

    addWallet({
      name: walletName.trim(),
      balance: balanceNum,
      type: walletType,
      iconName: walletType === "bank" ? "bank" : walletType === "card" ? "card" : "coins",
      color: walletColor,
    });

    setIsAddWalletOpen(false);
    triggerToast("New wallet created and synced!");
  };

  const handleDepositMoney = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(depositAmount);
    if (isNaN(amt) || amt <= 0) {
      setDepositError("Please enter a valid deposit amount greater than 0.");
      return;
    }

    const targetId = depositWalletId || wallets[0]?.id;
    if (!targetId) {
      setDepositError("Please select a target wallet.");
      return;
    }

    depositToWallet(targetId, amt, depositSource);
    setIsAddMoneyOpen(false);
    triggerToast(`Deposited ${currencySymbol}${amt.toFixed(2)} — reflected in Recent Transactions!`);
  };

  const handleTransferFunds = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(transferAmount);
    const res = transferBetweenWallets(transferFromId, transferToId, amt, transferNote);
    if (!res.ok) {
      setTransferError(res.error || "Transfer failed.");
      return;
    }
    setIsTransferOpen(false);
    triggerToast(`Transferred ${currencySymbol}${amt.toFixed(2)} successfully!`);
  };

  const handleWithdrawExpense = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(withdrawAmount);
    const res = withdrawFromWallet(
      withdrawWalletId,
      amt,
      withdrawTitle,
      withdrawDesc,
      withdrawBudgetId || undefined
    );
    if (!res.ok) {
      setWithdrawError(res.error || "Withdrawal failed.");
      return;
    }
    const matchedBudget = budgets.find((b) => b.id === withdrawBudgetId);
    setIsWithdrawOpen(false);
    triggerToast(
      matchedBudget
        ? `Logged ${currencySymbol}${amt.toFixed(2)} expense & updated "${matchedBudget.name}" budget!`
        : `Withdrew ${currencySymbol}${amt.toFixed(2)} & recorded transaction!`
    );
  };

  const handlePayBill = (billId: string, billName: string, amount: number) => {
    setBillPayError("");
    const res = payBillFromWallet(billId, billPayWalletId || wallets[0]?.id);
    if (!res.ok) {
      setBillPayError(res.error || "Unable to process bill payment.");
      return;
    }
    triggerToast(`Paid "${billName}" (${currencySymbol}${amount.toFixed(2)}) & updated Budget & Transactions!`);
  };

  // Dynamic Aggregations connected with real transactions
  const txIncomeSum = walletTransactions
    .filter((t) => !t.isExpense && t.txType !== "transfer")
    .reduce((sum, t) => sum + t.amount, 0);
  const txExpenseSum = walletTransactions
    .filter((t) => t.isExpense)
    .reduce((sum, t) => sum + t.amount, 0);

  const dynamicIncome = 5000 + txIncomeSum;
  const dynamicExpenses = 3189.3 + txExpenseSum;
  const dynamicSavings = Math.max(0, dynamicIncome - dynamicExpenses);

  // Active Card for VISA Card widget
  const cardWallets = wallets.filter((w) => w.type === "card");
  const activeWalletObj = wallets.find((w) => w.id === activeWalletId);
  const displayCard =
    activeWalletObj?.type === "card" ? activeWalletObj : cardWallets[0] || wallets[0];

  // Unpaid bills for Quick Action: Bills
  const unpaidBills = bills.filter((b) => b.status !== "paid");

  // Filtered Recent Transactions
  const filteredTransactions = walletTransactions.filter((tx) => {
    if (txFilter === "all") return true;
    if (txFilter === "expense") return tx.isExpense;
    if (txFilter === "transfer") return tx.txType === "transfer";
    return !tx.isExpense && tx.txType !== "transfer";
  });
  const visibleTransactions = showAllTx ? filteredTransactions : filteredTransactions.slice(0, 6);

  // Chart state & curves
  const [activeTab, setActiveTab] = useState<"balance" | "expenses">("balance");
  const [mounted, setMounted] = useState(false);
  const [chartKey, setChartKey] = useState(0);

  const [hoveredPoint, setHoveredPoint] = useState<{ month: string; val: number } | null>(null);
  const [hoverX, setHoverX] = useState<number | null>(null);
  const [hoverY, setHoverY] = useState<number | null>(null);

  const pathRef = useRef<SVGPathElement>(null);
  const [pathLength, setPathLength] = useState(1500);

  const months = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep"];
  const balanceValues = [28, 35, 39, 48, 46, 43, 58, 62, Math.max(65, Math.round(totalWalletsBalance / 4500))];
  const expenseValues = [18, 22, 25, 30, 28, 26, 32, 35, Math.max(38, Math.round(dynamicExpenses / 100))];

  const currentValues = activeTab === "balance" ? balanceValues : expenseValues;
  const maxY = Math.max(70, ...currentValues) + 5;
  const svgWidth = 880;
  const svgHeight = 250;
  const paddingLeft = 40;
  const paddingRight = 20;
  const paddingTop = 25;
  const paddingBottom = 35;

  const chartW = svgWidth - paddingLeft - paddingRight;
  const chartH = svgHeight - paddingTop - paddingBottom;

  const coords = currentValues.map((val, idx) => ({
    x: paddingLeft + (idx / (currentValues.length - 1)) * chartW,
    y: paddingTop + chartH - (val / maxY) * chartH,
    val,
    month: months[idx],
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

  const lineD = generateSmoothPath(coords);
  const areaD = `${lineD} L ${coords[coords.length - 1].x} ${
    paddingTop + chartH
  } L ${coords[0].x} ${paddingTop + chartH} Z`;

  useEffect(() => {
    if (pathRef.current) {
      const len = pathRef.current.getTotalLength();
      if (len > 0) setPathLength(len);
    }
    const timer = setTimeout(() => {
      setMounted(true);
    }, 120);
    return () => clearTimeout(timer);
  }, [activeTab, chartKey]);

  const handleMouseMove = (e: React.MouseEvent<SVGSVGElement>) => {
    const rect = e.currentTarget.getBoundingClientRect();
    const svgRelativeX = ((e.clientX - rect.left) / rect.width) * svgWidth;

    let closest = coords[0];
    let minDiff = Infinity;
    for (const c of coords) {
      const diff = Math.abs(c.x - svgRelativeX);
      if (diff < minDiff) {
        minDiff = diff;
        closest = c;
      }
    }

    if (minDiff < 55) {
      setHoveredPoint({ month: closest.month, val: closest.val });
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

  const incomeSparkline = [35, 42, 50, 48, 62, 58, 65, 72, 80, 88];
  const expenseSparkline = [55, 48, 42, 38, 45, 40, 36, 34, 30, 28];
  const savingsSparkline = [30, 36, 45, 52, 58, 64, 70, 75, 82, 90];

  const selectedBudgetPreview = budgets.find((b) => b.id === withdrawBudgetId);

  return (
    <div className="min-h-screen bg-background text-foreground flex font-sans antialiased">
      <Sidebar />

      <div className="flex-1 pb-20 md:pl-[100px] flex flex-col min-w-0">
        <Header />

        <main className="flex-1 p-4 md:p-8 max-w-[1600px] mx-auto w-full space-y-6 animate-in fade-in-50 duration-500">
          {/* Toast Notification */}
          {toastMessage && (
            <div className="fixed top-6 right-6 z-50 bg-[#00c957] text-black px-4 py-2.5 rounded-2xl font-bold text-xs shadow-2xl flex items-center gap-2 animate-in slide-in-from-top-4">
              <Check className="w-4 h-4 stroke-[3]" />
              <span>{toastMessage}</span>
            </div>
          )}

          {/* Page Top Heading & Controls */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h1 className="text-2xl font-bold tracking-tight text-white">
                  Wallets &amp; Financial Accounts
                </h1>
                <span
                  className={`inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-0.5 rounded-full border ${
                    backendConnected
                      ? "bg-[#00c957]/15 text-[#00c957] border-[#00c957]/30"
                      : "bg-cyan-500/15 text-cyan-600 dark:text-cyan-400 border-cyan-500/30"
                  }`}
                >
                  <Database className="w-3 h-3" />
                  <span>{backendConnected ? "PostgreSQL Synced" : "Backend API Ready"}</span>
                </span>
              </div>
              <p className="text-xs text-muted-foreground mt-1">
                Home <span className="text-muted-foreground/40">&gt;</span> Wallets
              </p>
            </div>

            <div className="flex items-center gap-3 relative">
              {/* Interactive Period Selector */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() => setIsPeriodOpen(!isPeriodOpen)}
                  className="flex items-center gap-2 bg-black border border-white/[0.08] hover:border-white/20 text-white font-medium text-xs px-3.5 py-2 rounded-full transition-colors cursor-pointer"
                >
                  <Calendar className="w-3.5 h-3.5 text-muted-foreground" />
                  <span>{selectedPeriod}</span>
                  <ChevronDown className="w-3 h-3 text-muted-foreground" />
                </button>
                {isPeriodOpen && (
                  <div className="absolute right-0 mt-2 w-44 rounded-2xl bg-card border border-border shadow-xl p-1.5 z-40">
                    {["November 2026", "October 2026", "September 2026", "All Periods"].map((p) => (
                      <button
                        key={p}
                        type="button"
                        onClick={() => {
                          setSelectedPeriod(p);
                          setIsPeriodOpen(false);
                          setChartKey((k) => k + 1);
                        }}
                        className={`w-full text-left px-3 py-1.5 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                          selectedPeriod === p
                            ? "bg-[#00c957]/15 text-[#00c957] font-bold"
                            : "text-foreground hover:bg-muted"
                        }`}
                      >
                        {p}
                      </button>
                    ))}
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={() => {
                  setCsvWalletId(activeWalletId || wallets[0]?.id || "");
                  setCsvError("");
                  setIsCsvOpen(true);
                }}
                className="flex items-center gap-2 bg-black border border-white/[0.08] hover:border-white/20 text-white font-semibold text-xs px-4 py-2 rounded-full transition-all cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5 text-[#00c957]" />
                <span>Import CSV</span>
              </button>

              <button
                type="button"
                onClick={handleOpenAddMoney}
                className="flex items-center gap-2 bg-[#00c957] hover:bg-[#00b04c] text-black font-semibold text-xs px-4 py-2 rounded-full transition-all shadow-lg shadow-[#00c957]/20 active:scale-95 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                <span>Add Money</span>
              </button>
            </div>
          </div>

          {/* Grid Layout: 3-col left sidebar, 9-col main panel */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
            {/* Left Column (3 cols): My Accounts & Quick Actions */}
            <div className="lg:col-span-4 xl:col-span-3 space-y-6">
              {/* My Accounts Card */}
              <div className="rounded-3xl border border-white/[0.08] bg-black p-6 shadow-sm overflow-hidden">
                <h3 className="text-sm font-semibold text-white mb-4">
                  My Accounts
                </h3>

                <div className="space-y-2.5">
                  {wallets.map((acc) => {
                    const Icon = getFinanceIcon(
                      acc.iconName || (acc.type === "bank" ? "bank" : acc.type === "card" ? "card" : "coins")
                    );
                    const isActive = (activeWalletId || wallets[0]?.id) === acc.id;
                    return (
                      <button
                        key={acc.id}
                        type="button"
                        onClick={() => setActiveWalletId(acc.id)}
                        className={`flex items-center gap-3.5 p-3.5 rounded-2xl w-full text-left transition-all cursor-pointer ${
                          isActive
                            ? "bg-[#00c957]/15 border border-[#00c957]/40 text-white shadow-sm"
                            : "bg-[#f7faf8] dark:bg-[#0a180e] hover:bg-black/[0.04] dark:hover:bg-white/[0.04] border border-black/[0.06] dark:border-white/[0.05] text-muted-foreground hover:text-white"
                        }`}
                      >
                        <div
                          className={`p-2.5 rounded-xl shrink-0 ${
                            isActive
                              ? "bg-[#00c957] text-black"
                              : "bg-black/[0.05] dark:bg-white/[0.05] text-muted-foreground"
                          }`}
                        >
                          <Icon className="h-4 w-4 stroke-[2]" />
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-1.5 text-[11px] text-muted-foreground">
                            <span className="truncate">{acc.name}</span>
                            {acc.isFrozen && (
                              <span className="px-1.5 py-0.2 rounded-full bg-cyan-500/15 text-cyan-500 text-[9px] font-bold">
                                Frozen
                              </span>
                            )}
                          </div>
                          <div className="text-sm font-bold text-white truncate">
                            {currencySymbol}
                            {acc.balance.toLocaleString(undefined, {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })}
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </div>

                <button
                  type="button"
                  onClick={handleOpenAddWallet}
                  className="mt-4 flex items-center justify-center gap-2 rounded-2xl text-xs font-semibold border border-black/[0.08] dark:border-white/[0.08] hover:border-[#00c957]/40 bg-[#f7faf8] dark:bg-[#0a180e] hover:bg-[#00c957]/10 text-slate-900 dark:text-white hover:text-[#00c957] h-10 w-full transition-all cursor-pointer active:scale-95"
                >
                  <Plus className="h-3.5 w-3.5 text-[#00c957]" />
                  <span>Add New Wallet</span>
                </button>
              </div>

              {/* Quick Actions Card (Fully Functional!) */}
              <div className="rounded-3xl border border-white/[0.08] bg-black p-6 shadow-sm">
                <h3 className="text-sm font-semibold text-white mb-4">
                  Quick Actions
                </h3>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={handleOpenTransfer}
                    className="flex flex-col items-center justify-center p-4 rounded-2xl border border-black/[0.06] dark:border-white/[0.05] bg-[#f7faf8] dark:bg-[#0a180e] hover:bg-[#00c957]/10 hover:border-[#00c957]/30 transition-all gap-2 group cursor-pointer active:scale-95"
                  >
                    <TrendingUp className="h-5 w-5 text-[#00c957] group-hover:scale-110 transition-transform" />
                    <span className="text-xs font-medium text-white">Transfer</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleOpenWithdraw}
                    className="flex flex-col items-center justify-center p-4 rounded-2xl border border-black/[0.06] dark:border-white/[0.05] bg-[#f7faf8] dark:bg-[#0a180e] hover:bg-rose-500/10 hover:border-rose-500/30 transition-all gap-2 group cursor-pointer active:scale-95"
                  >
                    <TrendingDown className="h-5 w-5 text-rose-500 group-hover:scale-110 transition-transform" />
                    <span className="text-xs font-medium text-white">Withdraw</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setIsCardsOpen(true)}
                    className="flex flex-col items-center justify-center p-4 rounded-2xl border border-black/[0.06] dark:border-white/[0.05] bg-[#f7faf8] dark:bg-[#0a180e] hover:bg-blue-500/10 hover:border-blue-500/30 transition-all gap-2 group cursor-pointer active:scale-95"
                  >
                    <CreditCard className="h-5 w-5 text-blue-400 group-hover:scale-110 transition-transform" />
                    <span className="text-xs font-medium text-white">Cards</span>
                  </button>

                  <button
                    type="button"
                    onClick={handleOpenBillsQuickPay}
                    className="flex flex-col items-center justify-center p-4 rounded-2xl border border-black/[0.06] dark:border-white/[0.05] bg-[#f7faf8] dark:bg-[#0a180e] hover:bg-purple-500/10 hover:border-purple-500/30 transition-all gap-2 group cursor-pointer active:scale-95 relative"
                  >
                    <FileText className="h-5 w-5 text-purple-500 dark:text-purple-400 group-hover:scale-110 transition-transform" />
                    <span className="text-xs font-medium text-white">Bills</span>
                    {unpaidBills.length > 0 && (
                      <span className="absolute top-2 right-2 px-1.5 py-0.5 rounded-full bg-rose-500 text-white text-[9px] font-bold">
                        {unpaidBills.length}
                      </span>
                    )}
                  </button>
                </div>
              </div>
            </div>

            {/* Right Column (8-9 cols) */}
            <div className="lg:col-span-8 xl:col-span-9 space-y-6">
              {/* Row 1: Total Balance Card + Green VISA Credit Card */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Total Balance Details */}
                <div className="rounded-3xl border border-white/[0.08] bg-black p-6 shadow-sm flex flex-col justify-between">
                  <div>
                    <h3 className="text-xs font-medium text-muted-foreground">
                      Total Balance Across All Accounts
                    </h3>
                    <div className="text-3xl sm:text-4xl font-bold tracking-tight text-white mt-1 mb-4">
                      {currencySymbol}
                      {totalWalletsBalance.toLocaleString(undefined, {
                        minimumFractionDigits: 2,
                        maximumFractionDigits: 2,
                      })}
                    </div>
                  </div>
                  <div className="space-y-3 pt-3 border-t border-white/[0.06] text-xs">
                    <div className="flex justify-between items-center">
                      <span className="text-muted-foreground">Personal Liquid Funds</span>
                      <span className="font-semibold text-white">
                        {currencySymbol}
                        {personalLiquidFunds.toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-muted-foreground">Active Account Selected</span>
                      <span className="font-semibold text-white">
                        {activeWalletObj?.name || wallets[0]?.name || "Primary"}
                      </span>
                    </div>
                    <div className="flex justify-between items-center">
                      <span className="text-muted-foreground">Connected Budgets</span>
                      <Link href="/budgets" className="font-semibold text-[#00c957] hover:underline">
                        {budgets.length} Categories Active
                      </Link>
                    </div>
                  </div>
                </div>

                {/* Animated Green VISA Credit Card */}
                <div
                  onClick={() => setIsCardsOpen(true)}
                  className="visa-card rounded-3xl border border-[#00c957]/40 bg-gradient-to-br from-[#00c957] via-[#009b43] to-[#044c20] text-white shadow-xl shadow-[#00c957]/15 p-6 flex flex-col justify-between relative min-h-[210px] hover:scale-[1.01] transition-all duration-300 group cursor-pointer overflow-hidden"
                >
                  <div className="absolute top-0 right-0 w-48 h-48 bg-white/10 rounded-full blur-2xl transform translate-x-12 -translate-y-12 pointer-events-none" />

                  <div className="flex justify-between items-start relative z-10">
                    <div>
                      <p className="text-[11px] font-semibold text-white/80 uppercase tracking-wider flex items-center gap-2">
                        <span>{displayCard?.name || "Current Card"} Balance</span>
                        {displayCard?.isFrozen && (
                          <span className="px-2 py-0.5 rounded-full bg-white/20 text-[9px] font-bold">
                            FROZEN
                          </span>
                        )}
                      </p>
                      <p className="text-2xl sm:text-3xl font-extrabold text-white mt-0.5 tracking-tight">
                        {currencySymbol}
                        {(displayCard?.balance ?? 32500).toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        })}
                      </p>
                    </div>
                    <div className="font-black text-2xl tracking-widest italic text-white/95">
                      VISA
                    </div>
                  </div>

                  <div className="my-4 relative z-10">
                    <div className="text-lg tracking-widest font-mono font-bold text-white/90">
                      •••• •••• •••• 4587
                    </div>
                  </div>

                  <div className="flex justify-between items-center pt-3 border-t border-white/20 text-xs relative z-10 font-medium">
                    <div>
                      <p className="text-[10px] text-white/70 uppercase">CARD HOLDER</p>
                      <p className="font-bold text-white">Shane Watson</p>
                    </div>
                    <div>
                      <p className="text-[10px] text-white/70 uppercase">EXPIRES</p>
                      <p className="font-bold text-white">09/28</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Row 2: 3 Dynamic Stat Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
                {/* Income Card */}
                <div className="rounded-3xl border border-white/[0.08] bg-black p-5 shadow-sm hover:border-white/20 transition-all flex flex-col justify-between group">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs text-muted-foreground font-medium">Income &amp; Deposits</p>
                      <p className="text-2xl font-bold mt-1 text-white">
                        {currencySymbol}
                        {dynamicIncome.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                      </p>
                    </div>
                    <div className="p-2.5 bg-[#00c957]/15 text-[#00c957] rounded-2xl border border-[#00c957]/20">
                      <TrendingUp className="h-4 w-4 stroke-[2.5]" />
                    </div>
                  </div>

                  <div className="flex items-end gap-1 h-8 mt-4 pt-1">
                    {incomeSparkline.map((val, idx) => (
                      <div
                        key={idx}
                        className="flex-1 bg-[#00c957] rounded-sm transition-all duration-700 ease-out group-hover:brightness-110"
                        style={{
                          height: mounted ? `${val}%` : "0%",
                          transitionDelay: `${idx * 40}ms`,
                        }}
                      />
                    ))}
                  </div>

                  <div className="flex items-center gap-1.5 mt-3 text-xs text-[#00c957] font-semibold">
                    <ArrowUpRight className="h-3.5 w-3.5 stroke-[2.5]" />
                    <span>+12.5% vs last month</span>
                  </div>
                </div>

                {/* Expenses Card */}
                <div className="rounded-3xl border border-white/[0.08] bg-black p-5 shadow-sm hover:border-white/20 transition-all flex flex-col justify-between group">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs text-muted-foreground font-medium">Expenses</p>
                      <p className="text-2xl font-bold mt-1 text-white">
                        {currencySymbol}
                        {dynamicExpenses.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                      </p>
                    </div>
                    <div className="p-2.5 bg-rose-500/15 text-rose-500 rounded-2xl border border-rose-500/20">
                      <TrendingDown className="h-4 w-4 stroke-[2.5]" />
                    </div>
                  </div>

                  <div className="flex items-end gap-1 h-8 mt-4 pt-1">
                    {expenseSparkline.map((val, idx) => (
                      <div
                        key={idx}
                        className="flex-1 bg-rose-500 rounded-sm transition-all duration-700 ease-out group-hover:brightness-110"
                        style={{
                          height: mounted ? `${val}%` : "0%",
                          transitionDelay: `${idx * 40}ms`,
                        }}
                      />
                    ))}
                  </div>

                  <div className="flex items-center gap-1.5 mt-3 text-xs text-rose-400 font-semibold">
                    <ArrowDownRight className="h-3.5 w-3.5 stroke-[2.5]" />
                    <span>Synced with Budgets</span>
                  </div>
                </div>

                {/* Savings Card */}
                <div className="rounded-3xl border border-white/[0.08] bg-black p-5 shadow-sm hover:border-white/20 transition-all flex flex-col justify-between group">
                  <div className="flex items-center justify-between">
                    <div>
                      <p className="text-xs text-muted-foreground font-medium">Net Savings</p>
                      <p className="text-2xl font-bold mt-1 text-[#00c957]">
                        {currencySymbol}
                        {dynamicSavings.toLocaleString(undefined, { maximumFractionDigits: 2 })}
                      </p>
                    </div>
                    <div className="p-2.5 bg-[#00c957]/15 text-[#00c957] rounded-2xl border border-[#00c957]/20">
                      <Wallet className="h-4 w-4 stroke-[2.5]" />
                    </div>
                  </div>

                  <div className="flex items-end gap-1 h-8 mt-4 pt-1">
                    {savingsSparkline.map((val, idx) => (
                      <div
                        key={idx}
                        className="flex-1 bg-[#00c957] rounded-sm transition-all duration-700 ease-out group-hover:brightness-110"
                        style={{
                          height: mounted ? `${val}%` : "0%",
                          transitionDelay: `${idx * 40}ms`,
                        }}
                      />
                    ))}
                  </div>

                  <div className="flex items-center gap-1.5 mt-3 text-xs text-[#00c957] font-semibold">
                    <ArrowUpRight className="h-3.5 w-3.5 stroke-[2.5]" />
                    <span>+18.3% vs target</span>
                  </div>
                </div>
              </div>

              {/* Row 3: Financial Overview Chart */}
              <div className="rounded-3xl border border-white/[0.08] bg-black p-6 shadow-sm hover:border-white/20 transition-all">
                <div className="flex items-center justify-between mb-4">
                  <div>
                    <h3 className="text-sm font-semibold text-white">
                      Financial Overview
                    </h3>
                    <div className="text-2xl font-bold text-[#00c957] tracking-tight mt-0.5">
                      {activeTab === "balance"
                        ? `${currencySymbol}${balanceValues[balanceValues.length - 1]}k`
                        : `${currencySymbol}${expenseValues[expenseValues.length - 1]}k`}
                      <span className="text-xs font-normal text-muted-foreground ml-2">
                        {activeTab === "balance" ? "Peak Monthly Balance" : "Peak Monthly Expenses"}
                      </span>
                    </div>
                  </div>

                  <div className="bg-[#f7faf8] dark:bg-[#0a180e] p-1 rounded-full border border-black/[0.08] dark:border-white/[0.08] flex items-center gap-1 text-xs">
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab("balance");
                        setChartKey((k) => k + 1);
                      }}
                      className={`px-4 py-1.5 rounded-full font-semibold transition-all cursor-pointer ${
                        activeTab === "balance"
                          ? "bg-[#00c957] text-black shadow-lg shadow-[#00c957]/20"
                          : "text-muted-foreground hover:text-white"
                      }`}
                    >
                      Balance
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setActiveTab("expenses");
                        setChartKey((k) => k + 1);
                      }}
                      className={`px-4 py-1.5 rounded-full font-semibold transition-all cursor-pointer ${
                        activeTab === "expenses"
                          ? "bg-rose-500 text-white shadow-lg shadow-rose-500/20"
                          : "text-muted-foreground hover:text-white"
                      }`}
                    >
                      Expenses
                    </button>
                  </div>
                </div>

                <div className="w-full relative mt-4">
                  <svg
                    viewBox={`0 0 ${svgWidth} ${svgHeight}`}
                    onMouseMove={handleMouseMove}
                    onMouseLeave={handleMouseLeave}
                    className="w-full h-auto overflow-visible select-none cursor-crosshair"
                  >
                    <defs>
                      <linearGradient id="walletGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop
                          offset="0%"
                          stopColor={activeTab === "balance" ? "#00c957" : "#ef4444"}
                          stopOpacity="0.35"
                        />
                        <stop
                          offset="80%"
                          stopColor={activeTab === "balance" ? "#00c957" : "#ef4444"}
                          stopOpacity="0.05"
                        />
                        <stop
                          offset="100%"
                          stopColor={activeTab === "balance" ? "#00c957" : "#ef4444"}
                          stopOpacity="0.0"
                        />
                      </linearGradient>
                      <filter id="walletGlow" x="-30%" y="-30%" width="160%" height="160%">
                        <feGaussianBlur stdDeviation="4" result="blur" />
                        <feMerge>
                          <feMergeNode in="blur" />
                          <feMergeNode in="SourceGraphic" />
                        </feMerge>
                      </filter>
                    </defs>

                    {[70, 50, 30, 10, 0].map((tick) => {
                      const y = paddingTop + chartH - (tick / maxY) * chartH;
                      return (
                        <g key={tick}>
                          <text
                            x={paddingLeft - 10}
                            y={y + 3.5}
                            textAnchor="end"
                            className="fill-[#526658] text-[10px] font-medium"
                          >
                            {currencySymbol}{tick}k
                          </text>
                          <line
                            x1={paddingLeft}
                            y1={y}
                            x2={svgWidth - paddingRight}
                            y2={y}
                            stroke={tick === 0 ? "#263f2e" : "#16271c"}
                            strokeWidth="1"
                            strokeDasharray={tick === 0 ? "none" : "4 4"}
                          />
                        </g>
                      );
                    })}

                    <path
                      d={areaD}
                      fill="url(#walletGradient)"
                      style={{
                        opacity: mounted ? 1 : 0,
                        transition: "opacity 1.4s ease-in-out 0.5s",
                      }}
                    />

                    <path
                      ref={pathRef}
                      d={lineD}
                      fill="none"
                      stroke={activeTab === "balance" ? "#00c957" : "#ef4444"}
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
                        y2={paddingTop + chartH}
                        stroke={activeTab === "balance" ? "#00c957" : "#ef4444"}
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
                          r="10"
                          fill={activeTab === "balance" ? "#00c957" : "#ef4444"}
                          opacity="0.25"
                          className="animate-ping"
                        />
                        <circle
                          cx={hoverX}
                          cy={hoverY}
                          r="6"
                          fill={activeTab === "balance" ? "#00c957" : "#ef4444"}
                          stroke="#000000"
                          strokeWidth="2.5"
                          filter="url(#walletGlow)"
                        />
                      </g>
                    )}

                    {coords.map((pt, idx) => (
                      <text
                        key={idx}
                        x={pt.x}
                        y={svgHeight - 12}
                        textAnchor="middle"
                        className={`text-[10px] font-medium transition-colors duration-150 ${
                          hoveredPoint?.month === pt.month
                            ? "fill-[#00c957] font-bold"
                            : "fill-[#526658]"
                        }`}
                      >
                        {pt.month}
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
                        <span
                          className={`w-2 h-2 rounded-full ${
                            activeTab === "balance" ? "bg-[#00c957]" : "bg-red-500"
                          }`}
                        />
                        <span className="text-muted-foreground">{hoveredPoint.month}</span>
                        <span className="font-bold text-white">
                          {currencySymbol}
                          {hoveredPoint.val}k
                        </span>
                      </div>
                    </div>
                  )}
                </div>
              </div>

              {/* Row 4: Recent Transactions Table (Connected to Quick Actions & Budgets!) */}
              <div className="rounded-3xl border border-white/[0.08] bg-black p-6 shadow-sm">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-4">
                  <div className="flex items-center gap-3 flex-wrap">
                    <h3 className="text-sm font-semibold text-white">
                      Recent Transactions
                    </h3>
                    <div className="flex items-center gap-1 bg-[#f7faf8] dark:bg-[#0a180e] p-1 rounded-full border border-black/[0.06] dark:border-white/[0.08]">
                      {(["all", "expense", "income", "transfer"] as const).map((f) => (
                        <button
                          key={f}
                          type="button"
                          onClick={() => setTxFilter(f)}
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold capitalize transition-colors cursor-pointer ${
                            txFilter === f
                              ? "bg-[#00c957] text-black"
                              : "text-muted-foreground hover:text-white"
                          }`}
                        >
                          {f === "all" ? "All" : f === "expense" ? "Expenses" : f === "income" ? "Deposits" : "Transfers"}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={handleOpenWithdraw}
                      className="text-xs font-semibold px-3 py-1 rounded-full bg-rose-500/15 text-rose-500 dark:text-rose-400 border border-rose-500/25 hover:bg-rose-500/25 transition-colors cursor-pointer"
                    >
                      + Log Expense
                    </button>
                    <button
                      type="button"
                      onClick={() => setShowAllTx(!showAllTx)}
                      className="text-xs text-[#00c957] hover:underline font-semibold cursor-pointer"
                    >
                      {showAllTx ? "Show Less" : `View All (${filteredTransactions.length})`}
                    </button>
                  </div>
                </div>

                <div className="space-y-3">
                  {visibleTransactions.length === 0 ? (
                    <div className="text-center py-8 text-xs text-muted-foreground">
                      No transactions match this filter.
                    </div>
                  ) : (
                    visibleTransactions.map((tx) => {
                      const isTransfer = tx.txType === "transfer";
                      const Icon = getFinanceIcon(
                        tx.iconName || (isTransfer ? "sparkles" : tx.isExpense ? "shopping" : "bank")
                      );
                      return (
                        <div
                          key={tx.id}
                          className="flex items-center justify-between p-3.5 rounded-2xl bg-[#f7faf8] dark:bg-[#0a180e] hover:bg-black/[0.03] dark:hover:bg-white/[0.03] transition-colors border border-black/[0.06] dark:border-white/[0.04]"
                        >
                          <div className="flex items-center gap-3.5 min-w-0">
                            <div
                              className={`p-2.5 rounded-xl shrink-0 ${
                                isTransfer
                                  ? "bg-blue-500/15 text-blue-500 dark:text-blue-400"
                                  : tx.isExpense
                                  ? "bg-rose-500/15 text-rose-500 dark:text-rose-400"
                                  : "bg-[#00c957]/15 text-[#00c957]"
                              }`}
                            >
                              <Icon className="h-4 w-4 stroke-[2]" />
                            </div>
                            <div className="min-w-0">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="text-xs font-semibold text-white truncate">
                                  {tx.title}
                                </span>
                                {tx.category && (
                                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-black/[0.05] dark:bg-white/[0.08] text-muted-foreground font-medium">
                                    {tx.category}
                                  </span>
                                )}
                              </div>
                              <div className="text-[11px] text-muted-foreground truncate">
                                {tx.desc}
                              </div>
                            </div>
                          </div>

                          <div className="text-right shrink-0 ml-3">
                            <div
                              className={`text-xs font-bold ${
                                isTransfer
                                  ? "text-blue-500 dark:text-blue-400"
                                  : tx.isExpense
                                  ? "text-rose-500 dark:text-rose-400"
                                  : "text-[#00c957]"
                              }`}
                            >
                              {isTransfer ? "" : tx.isExpense ? `-${currencySymbol}` : `+${currencySymbol}`}
                              {isTransfer ? `${currencySymbol}` : ""}
                              {tx.amount.toLocaleString(undefined, {
                                minimumFractionDigits: 2,
                                maximumFractionDigits: 2,
                              })}
                            </div>
                            <div className="text-[10px] text-muted-foreground">{tx.time}</div>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>

      {/* ================= MODALS ================= */}

      {/* 1. Add New Wallet Modal */}
      {isAddWalletOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-card border border-border rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl space-y-5 animate-in zoom-in-95 duration-200 text-foreground">
            <div className="flex items-center justify-between border-b border-border pb-4">
              <div>
                <h3 className="text-lg font-bold flex items-center gap-2">
                  <Wallet className="w-5 h-5 text-[#00c957]" />
                  Add New Wallet
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Connect a new bank account, card, or liquid wallet
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsAddWalletOpen(false)}
                className="p-1.5 rounded-full hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {walletError && (
              <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-500 dark:text-rose-400 text-xs font-medium flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{walletError}</span>
              </div>
            )}

            <form onSubmit={handleCreateWallet} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-1.5">
                  Wallet / Account Name <span className="text-rose-400">*</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. Standard Chartered, Crypto Reserve, Amex"
                  value={walletName}
                  onChange={(e) => setWalletName(e.target.value)}
                  className="w-full bg-muted/40 border border-border focus:border-[#00c957] rounded-2xl px-4 py-3 text-xs text-foreground outline-none transition-colors"
                  required
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-1.5">
                  Account Type
                </label>
                <select
                  value={walletType}
                  onChange={(e) => setWalletType(e.target.value as any)}
                  className="w-full bg-muted/40 border border-border focus:border-[#00c957] rounded-2xl px-4 py-3 text-xs text-foreground outline-none transition-colors"
                >
                  <option value="bank">Bank Checking / Savings</option>
                  <option value="card">Debit or Credit Card</option>
                  <option value="wallet">Cash &amp; Liquid Reserve</option>
                  <option value="investment">Investment Portfolio</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-1.5">
                  Initial Starting Balance ({currencySymbol})
                </label>
                <div className="relative">
                  <span className="absolute left-4 top-3 text-xs font-bold text-[#00c957]">
                    {currencySymbol}
                  </span>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    placeholder="0.00"
                    value={initialBalance}
                    onChange={(e) => setInitialBalance(e.target.value)}
                    className="w-full pl-8 pr-4 py-3 bg-muted/40 border border-border focus:border-[#00c957] rounded-2xl text-xs text-foreground outline-none transition-colors font-semibold"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-2">
                  Highlight Accent
                </label>
                <div className="flex items-center gap-2.5">
                  {[
                    { color: "#00c957", name: "Emerald" },
                    { color: "#06b6d4", name: "Cyan" },
                    { color: "#3b82f6", name: "Blue" },
                    { color: "#8b5cf6", name: "Purple" },
                    { color: "#f59e0b", name: "Amber" },
                    { color: "#ec4899", name: "Pink" },
                  ].map((c) => (
                    <button
                      key={c.color}
                      type="button"
                      onClick={() => setWalletColor(c.color)}
                      className={`w-7 h-7 rounded-full transition-all flex items-center justify-center ${
                        walletColor === c.color ? "ring-2 ring-foreground scale-110" : "opacity-80 hover:opacity-100"
                      }`}
                      style={{ backgroundColor: c.color }}
                      title={c.name}
                    >
                      {walletColor === c.color && <Check className="w-3.5 h-3.5 text-black stroke-[3]" />}
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-border flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsAddWalletOpen(false)}
                  className="px-5 py-2.5 rounded-full border border-border hover:bg-muted text-xs text-muted-foreground font-medium transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-full bg-[#00c957] hover:bg-[#00b04c] text-black font-bold text-xs transition-all shadow-lg shadow-[#00c957]/20 active:scale-95 cursor-pointer"
                >
                  Confirm &amp; Add Wallet
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 2. Add Money / Deposit Modal */}
      {isAddMoneyOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-card border border-border rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl space-y-5 animate-in zoom-in-95 duration-200 text-foreground">
            <div className="flex items-center justify-between border-b border-border pb-4">
              <div>
                <h3 className="text-lg font-bold flex items-center gap-2">
                  <TrendingUp className="w-5 h-5 text-[#00c957]" />
                  Add Money / Deposit
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Deposit funds directly into your wallet or account
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsAddMoneyOpen(false)}
                className="p-1.5 rounded-full hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {depositError && (
              <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-500 dark:text-rose-400 text-xs font-medium flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{depositError}</span>
              </div>
            )}

            <form onSubmit={handleDepositMoney} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-1.5">
                  Select Destination Wallet <span className="text-rose-400">*</span>
                </label>
                <select
                  value={depositWalletId || wallets[0]?.id}
                  onChange={(e) => setDepositWalletId(e.target.value)}
                  className="w-full bg-muted/40 border border-border focus:border-[#00c957] rounded-2xl px-4 py-3 text-xs text-foreground outline-none transition-colors"
                >
                  {wallets.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name} ({currencySymbol}
                      {w.balance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-1.5">
                  Deposit Amount ({currencySymbol}) <span className="text-rose-400">*</span>
                </label>
                <div className="relative">
                  <span className="absolute left-4 top-3 text-xs font-bold text-[#00c957]">
                    {currencySymbol}
                  </span>
                  <input
                    type="number"
                    step="0.01"
                    min="1"
                    placeholder="e.g. 500.00"
                    value={depositAmount}
                    onChange={(e) => setDepositAmount(e.target.value)}
                    className="w-full pl-8 pr-4 py-3 bg-muted/40 border border-border focus:border-[#00c957] rounded-2xl text-xs text-foreground outline-none transition-colors font-semibold"
                    required
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-1.5">
                  Deposit Description / Source
                </label>
                <input
                  type="text"
                  placeholder="e.g. Salary Deposit, Client Payment, Bank Wire"
                  value={depositSource}
                  onChange={(e) => setDepositSource(e.target.value)}
                  className="w-full bg-muted/40 border border-border focus:border-[#00c957] rounded-2xl px-4 py-3 text-xs text-foreground outline-none transition-colors"
                />
              </div>

              <div className="pt-4 border-t border-border flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsAddMoneyOpen(false)}
                  className="px-5 py-2.5 rounded-full border border-border hover:bg-muted text-xs text-muted-foreground font-medium transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-full bg-[#00c957] hover:bg-[#00b04c] text-black font-bold text-xs transition-all shadow-lg shadow-[#00c957]/20 active:scale-95 cursor-pointer"
                >
                  Confirm &amp; Deposit Funds
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 3. Quick Action: Transfer Modal */}
      {isTransferOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-card border border-border rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl space-y-5 animate-in zoom-in-95 duration-200 text-foreground">
            <div className="flex items-center justify-between border-b border-border pb-4">
              <div>
                <h3 className="text-lg font-bold flex items-center gap-2">
                  <ArrowRightLeft className="w-5 h-5 text-[#00c957]" />
                  Transfer Funds
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Move liquidity between your connected accounts
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsTransferOpen(false)}
                className="p-1.5 rounded-full hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {transferError && (
              <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-500 dark:text-rose-400 text-xs font-medium flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{transferError}</span>
              </div>
            )}

            <form onSubmit={handleTransferFunds} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-1.5">
                  From Account
                </label>
                <select
                  value={transferFromId}
                  onChange={(e) => setTransferFromId(e.target.value)}
                  className="w-full bg-muted/40 border border-border focus:border-[#00c957] rounded-2xl px-4 py-3 text-xs text-foreground outline-none"
                >
                  {wallets.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name} ({currencySymbol}
                      {w.balance.toLocaleString()})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-1.5">
                  To Account
                </label>
                <select
                  value={transferToId}
                  onChange={(e) => setTransferToId(e.target.value)}
                  className="w-full bg-muted/40 border border-border focus:border-[#00c957] rounded-2xl px-4 py-3 text-xs text-foreground outline-none"
                >
                  {wallets.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name} ({currencySymbol}
                      {w.balance.toLocaleString()})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-1.5">
                  Transfer Amount ({currencySymbol})
                </label>
                <input
                  type="number"
                  step="0.01"
                  min="0.01"
                  placeholder="0.00"
                  required
                  value={transferAmount}
                  onChange={(e) => setTransferAmount(e.target.value)}
                  className="w-full bg-muted/40 border border-border focus:border-[#00c957] rounded-2xl px-4 py-3 text-xs text-foreground outline-none font-semibold"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-1.5">
                  Memo / Note (Optional)
                </label>
                <input
                  type="text"
                  placeholder="e.g. Monthly card top-up"
                  value={transferNote}
                  onChange={(e) => setTransferNote(e.target.value)}
                  className="w-full bg-muted/40 border border-border focus:border-[#00c957] rounded-2xl px-4 py-3 text-xs text-foreground outline-none"
                />
              </div>

              <div className="pt-4 border-t border-border flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsTransferOpen(false)}
                  className="px-5 py-2.5 rounded-full border border-border hover:bg-muted text-xs text-muted-foreground font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-full bg-[#00c957] hover:bg-[#00b04c] text-black font-bold text-xs shadow-lg shadow-[#00c957]/20 cursor-pointer"
                >
                  Confirm Transfer
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 4. Quick Action: Withdraw / Log Expense (Connected to Budgets!) */}
      {isWithdrawOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-card border border-border rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl space-y-5 animate-in zoom-in-95 duration-200 text-foreground">
            <div className="flex items-center justify-between border-b border-border pb-4">
              <div>
                <h3 className="text-lg font-bold flex items-center gap-2">
                  <TrendingDown className="w-5 h-5 text-rose-500" />
                  Withdraw / Record Expense
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Deducts wallet balance, logs transaction &amp; updates Budget spent
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsWithdrawOpen(false)}
                className="p-1.5 rounded-full hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {withdrawError && (
              <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-500 dark:text-rose-400 text-xs font-medium flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{withdrawError}</span>
              </div>
            )}

            <form onSubmit={handleWithdrawExpense} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-1.5">
                  Source Wallet
                </label>
                <select
                  value={withdrawWalletId}
                  onChange={(e) => setWithdrawWalletId(e.target.value)}
                  className="w-full bg-muted/40 border border-border focus:border-rose-500 rounded-2xl px-4 py-3 text-xs text-foreground outline-none"
                >
                  {wallets.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name} ({currencySymbol}
                      {w.balance.toLocaleString()})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-1.5 flex items-center justify-between">
                  <span>Charge to Budget Category</span>
                  <span className="text-[10px] text-[#00c957] font-semibold flex items-center gap-1">
                    <PieChart className="w-3 h-3" /> Linked to Budgets
                  </span>
                </label>
                <select
                  value={withdrawBudgetId}
                  onChange={(e) => setWithdrawBudgetId(e.target.value)}
                  className="w-full bg-muted/40 border border-border focus:border-[#00c957] rounded-2xl px-4 py-3 text-xs text-foreground outline-none"
                >
                  {budgets.map((b) => (
                    <option key={b.id} value={b.id}>
                      {b.name} (Spent: {currencySymbol}
                      {b.spent.toLocaleString()} / {currencySymbol}
                      {b.allocated.toLocaleString()})
                    </option>
                  ))}
                  <option value="">Uncategorized Cash Withdrawal</option>
                </select>
                {selectedBudgetPreview && (
                  <div className="mt-1.5 text-[11px] text-muted-foreground flex items-center justify-between px-1">
                    <span>Remaining in {selectedBudgetPreview.name}:</span>
                    <strong className="text-[#00c957]">
                      {currencySymbol}
                      {Math.max(0, selectedBudgetPreview.allocated - selectedBudgetPreview.spent).toLocaleString()}
                    </strong>
                  </div>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-1.5">
                    Amount ({currencySymbol})
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    placeholder="50.00"
                    required
                    value={withdrawAmount}
                    onChange={(e) => setWithdrawAmount(e.target.value)}
                    className="w-full bg-muted/40 border border-border focus:border-rose-500 rounded-2xl px-4 py-3 text-xs text-foreground outline-none font-semibold"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-1.5">
                    Expense Title
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Supermarket"
                    required
                    value={withdrawTitle}
                    onChange={(e) => setWithdrawTitle(e.target.value)}
                    className="w-full bg-muted/40 border border-border focus:border-rose-500 rounded-2xl px-4 py-3 text-xs text-foreground outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-1.5">
                  Notes (Optional)
                </label>
                <input
                  type="text"
                  placeholder="Receipt or merchant details"
                  value={withdrawDesc}
                  onChange={(e) => setWithdrawDesc(e.target.value)}
                  className="w-full bg-muted/40 border border-border focus:border-rose-500 rounded-2xl px-4 py-3 text-xs text-foreground outline-none"
                />
              </div>

              <div className="pt-4 border-t border-border flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsWithdrawOpen(false)}
                  className="px-5 py-2.5 rounded-full border border-border hover:bg-muted text-xs text-muted-foreground font-medium"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-full bg-rose-500 hover:bg-rose-600 text-white font-bold text-xs shadow-lg shadow-rose-500/20 cursor-pointer"
                >
                  Confirm Expense
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* 5. Quick Action: Manage Cards Modal */}
      {isCardsOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-card border border-border rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl space-y-5 animate-in zoom-in-95 duration-200 text-foreground">
            <div className="flex items-center justify-between border-b border-border pb-4">
              <div>
                <h3 className="text-lg font-bold flex items-center gap-2">
                  <CreditCard className="w-5 h-5 text-blue-400" />
                  Cards &amp; Security Controls
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Freeze, select, or copy details for your debit &amp; credit cards
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsCardsOpen(false)}
                className="p-1.5 rounded-full hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-3">
              {cardWallets.length === 0 ? (
                <p className="text-xs text-muted-foreground py-4 text-center">
                  No cards found. Add a card via &quot;Add New Wallet&quot;.
                </p>
              ) : (
                cardWallets.map((card) => (
                  <div
                    key={card.id}
                    className="p-4 rounded-2xl bg-muted/40 border border-border flex items-center justify-between gap-3"
                  >
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-bold">{card.name}</span>
                        {card.isFrozen && (
                          <span className="text-[10px] px-2 py-0.5 rounded-full bg-cyan-500/15 text-cyan-500 font-bold">
                            Frozen
                          </span>
                        )}
                      </div>
                      <div className="text-sm font-extrabold text-[#00c957] mt-0.5">
                        {currencySymbol}
                        {card.balance.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                      </div>
                    </div>

                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          setActiveWalletId(card.id);
                          triggerToast(`Selected ${card.name} as active card`);
                        }}
                        className="px-3 py-1.5 rounded-full text-[11px] font-semibold border border-border hover:bg-muted cursor-pointer"
                      >
                        Select
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          toggleFreezeWallet(card.id);
                          triggerToast(
                            card.isFrozen ? `${card.name} unfrozen` : `${card.name} frozen`
                          );
                        }}
                        className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-full text-[11px] font-bold cursor-pointer transition-colors ${
                          card.isFrozen
                            ? "bg-[#00c957] text-black"
                            : "bg-cyan-500/15 text-cyan-500 border border-cyan-500/30 hover:bg-cyan-500/25"
                        }`}
                      >
                        <Snowflake className="w-3 h-3" />
                        <span>{card.isFrozen ? "Unfreeze" : "Freeze"}</span>
                      </button>
                    </div>
                  </div>
                ))
              )}

              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText("4587").catch(() => {});
                  triggerToast("Card reference •••• 4587 copied!");
                }}
                className="w-full py-2.5 rounded-2xl border border-border hover:bg-muted text-xs font-semibold flex items-center justify-center gap-2 cursor-pointer"
              >
                <Copy className="w-3.5 h-3.5" />
                <span>Copy Card Reference (•••• 4587)</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 6. Quick Action: Pay Upcoming Bills Modal (Connected to Bills + Budgets!) */}
      {isBillsOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-card border border-border rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl space-y-5 animate-in zoom-in-95 duration-200 text-foreground max-h-[85vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-border pb-4">
              <div>
                <h3 className="text-lg font-bold flex items-center gap-2">
                  <FileText className="w-5 h-5 text-purple-500" />
                  Quick Pay Upcoming Bills
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Paying a bill deducts wallet, logs transaction &amp; updates Budgets
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsBillsOpen(false)}
                className="p-1.5 rounded-full hover:bg-muted text-muted-foreground hover:text-foreground transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {billPayError && (
              <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-500 dark:text-rose-400 text-xs font-medium flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{billPayError}</span>
              </div>
            )}

            <div>
              <label className="block text-xs font-medium text-muted-foreground mb-1.5">
                Pay Using Wallet
              </label>
              <select
                value={billPayWalletId}
                onChange={(e) => setBillPayWalletId(e.target.value)}
                className="w-full bg-muted/40 border border-border focus:border-[#00c957] rounded-2xl px-4 py-2.5 text-xs text-foreground outline-none"
              >
                {wallets.map((w) => (
                  <option key={w.id} value={w.id}>
                    {w.name} ({currencySymbol}
                    {w.balance.toLocaleString()})
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-2.5">
              {unpaidBills.length === 0 ? (
                <div className="p-6 text-center text-xs text-muted-foreground">
                  All scheduled bills are paid!
                </div>
              ) : (
                unpaidBills.map((bill) => {
                  const statusInfo = calculateBillDynamicStatus(bill);
                  return (
                    <div
                      key={bill.id}
                      className="p-3.5 rounded-2xl bg-muted/30 border border-border flex items-center justify-between gap-3"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-bold truncate">{bill.name}</div>
                        <div className="text-[11px] text-muted-foreground flex items-center gap-2 mt-0.5">
                          <span>{bill.category}</span>
                          <span>•</span>
                          <span
                            className={
                              statusInfo.status === "overdue"
                                ? "text-rose-500 font-semibold"
                                : statusInfo.status === "due_soon"
                                ? "text-amber-500 font-semibold"
                                : ""
                            }
                          >
                            {statusInfo.dynamicLabel}
                          </span>
                        </div>
                      </div>

                      <div className="flex items-center gap-3 shrink-0">
                        <span className="text-xs font-extrabold">
                          {currencySymbol}
                          {bill.amount.toFixed(2)}
                        </span>
                        <button
                          type="button"
                          onClick={() => handlePayBill(bill.id, bill.name, bill.amount)}
                          className="px-3.5 py-1.5 rounded-full bg-[#00c957] hover:bg-[#00b04c] text-black text-[11px] font-bold cursor-pointer transition-colors"
                        >
                          Pay Now
                        </button>
                      </div>
                    </div>
                  );
                })
              )}
            </div>

            <div className="pt-3 border-t border-border flex items-center justify-between">
              <Link href="/bills" className="text-xs text-[#00c957] hover:underline font-semibold">
                Open Full Bills Manager &rarr;
              </Link>
              <button
                type="button"
                onClick={() => setIsBillsOpen(false)}
                className="px-5 py-2 rounded-full border border-border hover:bg-muted text-xs font-medium"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* CSV Statement Import Modal */}
      {isCsvOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in-0 duration-200">
          <div className="bg-[#050505] border border-white/10 rounded-3xl p-6 max-w-lg w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-white/[0.08]">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Upload className="w-4 h-4 text-[#00c957]" />
                  Import CSV Bank Statement
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Format: Title,Amount,Type,Category (or Date,Title,Amount,Type,Category)
                </p>
              </div>
              <button
                type="button"
                onClick={() => setIsCsvOpen(false)}
                className="p-2 rounded-xl text-muted-foreground hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleImportCsv} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-white mb-1.5">Target Wallet</label>
                <select
                  value={csvWalletId || activeWalletId || wallets[0]?.id || ""}
                  onChange={(e) => setCsvWalletId(e.target.value)}
                  className="w-full bg-[#0a180e] border border-white/[0.08] focus:border-[#00c957] rounded-2xl px-4 py-2.5 text-xs text-white outline-none"
                >
                  {wallets.map((w) => (
                    <option key={w.id} value={w.id}>
                      {w.name} ({currencySymbol}{w.balance.toLocaleString()})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-white mb-1.5">Upload .CSV File</label>
                <input
                  type="file"
                  accept=".csv,text/csv"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    if (!file) return;
                    const txt = await file.text();
                    setCsvText(txt);
                  }}
                  className="w-full text-xs text-muted-foreground file:mr-3 file:py-1.5 file:px-3 file:rounded-full file:border-0 file:text-xs file:font-semibold file:bg-[#00c957]/15 file:text-[#00c957] hover:file:bg-[#00c957]/25"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-white mb-1.5">CSV Data Preview / Paste</label>
                <textarea
                  rows={5}
                  value={csvText}
                  onChange={(e) => setCsvText(e.target.value)}
                  className="w-full bg-[#0a180e] border border-white/[0.08] focus:border-[#00c957] rounded-2xl px-4 py-2.5 text-xs font-mono text-white outline-none"
                />
              </div>

              {csvError && <p className="text-xs text-rose-400">{csvError}</p>}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setIsCsvOpen(false)}
                  className="px-4 py-2 rounded-full text-xs font-semibold text-muted-foreground hover:text-white cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-full bg-[#00c957] hover:bg-[#00b04c] text-black font-bold text-xs cursor-pointer"
                >
                  Import Rows (Deduplicated)
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
