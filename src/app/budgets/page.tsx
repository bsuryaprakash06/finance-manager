"use client";

import React, { useState, useEffect } from "react";
import Sidebar from "@/components/Sidebar";
import Header from "@/components/Header";
import { useCurrency } from "@/context/CurrencyContext";
import { useFinanceData, getFinanceIcon, BudgetCategory } from "@/context/FinanceDataContext";
import {
  PieChart,
  Plus,
  ArrowUpRight,
  TrendingDown,
  TrendingUp,
  AlertCircle,
  CheckCircle2,
  X,
  Trash2,
  Check,
  Sparkles,
} from "lucide-react";

const PRESET_CATEGORIES = [
  { name: "Housing & Utilities", iconName: "home", color: "#00c957", bgColor: "bg-[#00c957]/15 text-[#00c957]" },
  { name: "Food & Groceries", iconName: "food", color: "#06b6d4", bgColor: "bg-[#06b6d4]/15 text-[#22d3ee]" },
  { name: "Transportation & Fuel", iconName: "transport", color: "#3b82f6", bgColor: "bg-[#3b82f6]/15 text-[#60a5fa]" },
  { name: "Entertainment & Subs", iconName: "entertainment", color: "#8b5cf6", bgColor: "bg-[#8b5cf6]/15 text-[#a78bfa]" },
  { name: "Healthcare & Wellness", iconName: "healthcare", color: "#f59e0b", bgColor: "bg-[#f59e0b]/15 text-[#fbbf24]" },
  { name: "Shopping & Lifestyle", iconName: "shopping", color: "#ec4899", bgColor: "bg-[#ec4899]/15 text-[#f472b6]" },
  { name: "Education & Learning", iconName: "education", color: "#10b981", bgColor: "bg-[#10b981]/15 text-[#34d399]" },
  { name: "Pets & Veterinary", iconName: "pets", color: "#f97316", bgColor: "bg-[#f97316]/15 text-[#fb923c]" },
  { name: "Dining & Nightlife", iconName: "dining", color: "#eab308", bgColor: "bg-[#eab308]/15 text-[#facc15]" },
  { name: "Travel & Vacations", iconName: "travel", color: "#0ea5e9", bgColor: "bg-[#0ea5e9]/15 text-[#38bdf8]" },
  { name: "Investments & Savings", iconName: "investment", color: "#14b8a6", bgColor: "bg-[#14b8a6]/15 text-[#2dd4bf]" },
  { name: "Custom Category", iconName: "sparkles", color: "#a855f7", bgColor: "bg-[#a855f7]/15 text-[#c084fc]" },
];

const COLOR_OPTIONS = [
  { label: "Emerald", hex: "#00c957", bg: "bg-[#00c957]/15 text-[#00c957]" },
  { label: "Cyan", hex: "#06b6d4", bg: "bg-[#06b6d4]/15 text-[#22d3ee]" },
  { label: "Blue", hex: "#3b82f6", bg: "bg-[#3b82f6]/15 text-[#60a5fa]" },
  { label: "Purple", hex: "#8b5cf6", bg: "bg-[#8b5cf6]/15 text-[#a78bfa]" },
  { label: "Amber", hex: "#f59e0b", bg: "bg-[#f59e0b]/15 text-[#fbbf24]" },
  { label: "Pink", hex: "#ec4899", bg: "bg-[#ec4899]/15 text-[#f472b6]" },
  { label: "Teal", hex: "#14b8a6", bg: "bg-[#14b8a6]/15 text-[#2dd4bf]" },
  { label: "Orange", hex: "#f97316", bg: "bg-[#f97316]/15 text-[#fb923c]" },
];

export default function BudgetsPage() {
  const { currencySymbol } = useCurrency();
  const {
    budgets,
    addBudget,
    deleteBudget,
    totalBudgetAllocated,
    totalBudgetSpent,
    totalBudgetRemaining,
  } = useFinanceData();

  const [mounted, setMounted] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Modal Form State
  const [selectedType, setSelectedType] = useState(PRESET_CATEGORIES[0].name);
  const [customName, setCustomName] = useState("");
  const [amount, setAmount] = useState("");
  const [spentAmount, setSpentAmount] = useState("");
  const [selectedColor, setSelectedColor] = useState(COLOR_OPTIONS[0]);
  const [errorMessage, setErrorMessage] = useState("");
  const [successToast, setSuccessToast] = useState(false);

  useEffect(() => {
    const timer = setTimeout(() => setMounted(true), 150);
    return () => clearTimeout(timer);
  }, []);

  const overallPercentage =
    totalBudgetAllocated > 0
      ? Math.round((totalBudgetSpent / totalBudgetAllocated) * 100)
      : 0;

  const handleOpenModal = () => {
    setSelectedType(PRESET_CATEGORIES[0].name);
    setCustomName("");
    setAmount("");
    setSpentAmount("");
    setSelectedColor(COLOR_OPTIONS[0]);
    setErrorMessage("");
    setIsModalOpen(true);
  };

  const handleTypeChange = (typeName: string) => {
    setSelectedType(typeName);
    const preset = PRESET_CATEGORIES.find((p) => p.name === typeName);
    if (preset) {
      const matchColor = COLOR_OPTIONS.find((c) => c.hex === preset.color) || COLOR_OPTIONS[0];
      setSelectedColor(matchColor);
    }
  };

  const handleCreateBudget = (e: React.FormEvent) => {
    e.preventDefault();
    const finalAmount = parseFloat(amount);

    if (isNaN(finalAmount) || finalAmount <= 0) {
      setErrorMessage("Please enter a valid budget amount greater than 0.");
      return;
    }

    const isCustom = selectedType === "Custom Category";
    const finalName = isCustom ? customName.trim() : selectedType;

    if (!finalName) {
      setErrorMessage("Please enter a name for the custom budget type.");
      return;
    }

    const preset = PRESET_CATEGORIES.find((p) => p.name === selectedType);
    const iconName = preset ? preset.iconName : "sparkles";
    const initialSpent = parseFloat(spentAmount) || 0;

    addBudget({
      name: finalName,
      allocated: finalAmount,
      spent: initialSpent,
      color: selectedColor.hex,
      bgColor: selectedColor.bg,
      iconName,
    });

    setIsModalOpen(false);
    setSuccessToast(true);
    setTimeout(() => setSuccessToast(false), 3000);
  };

  return (
    <div className="flex min-h-screen bg-background text-foreground font-sans antialiased">
      <Sidebar />
      <div className="flex-1 pb-16 md:pl-[100px] flex flex-col min-w-0">
        <Header />
        <main className="flex-1 p-4 md:p-8 max-w-[1600px] mx-auto w-full space-y-6 animate-in fade-in-50 duration-500">
          {/* Toast Notification */}
          {successToast && (
            <div className="fixed top-6 right-6 z-50 bg-[#00c957] text-black px-4 py-2.5 rounded-2xl font-bold text-xs shadow-2xl flex items-center gap-2 animate-in slide-in-from-top-4">
              <Check className="w-4 h-4 stroke-[3]" />
              <span>New budget created &amp; synced with Dashboard!</span>
            </div>
          )}

          {/* Page Title & Controls */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-white">Budgets</h1>
              <p className="text-xs text-muted-foreground mt-1">
                Home <span className="text-muted-foreground/40">&gt;</span> Budgets
              </p>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs bg-[#00c957]/10 text-[#00c957] border border-[#00c957]/20 px-3 py-1.5 rounded-full font-medium">
                November 2026
              </span>
              <button
                onClick={handleOpenModal}
                className="flex items-center gap-2 bg-[#00c957] hover:bg-[#00b04c] text-black font-semibold text-xs px-4 py-2 rounded-full transition-all shadow-lg shadow-[#00c957]/20 cursor-pointer active:scale-95"
              >
                <Plus className="w-4 h-4 stroke-[2.5]" />
                New Budget
              </button>
            </div>
          </div>

          {/* 4 Summary Stat Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <div className="bg-black border border-white/[0.08] rounded-3xl p-6 flex flex-col justify-between hover:border-white/20 transition-all shadow-sm">
              <div className="flex items-center justify-between text-muted-foreground text-xs font-medium">
                <span>Total Budget</span>
                <PieChart className="w-4 h-4 text-[#00c957]" />
              </div>
              <div className="my-3">
                <div className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
                  {currencySymbol}{totalBudgetAllocated.toLocaleString()}
                </div>
                <div className="flex items-center gap-1.5 text-xs text-[#00c957] mt-1 font-semibold">
                  <TrendingUp className="w-3.5 h-3.5" />
                  <span>{budgets.length} Active Categories</span>
                </div>
              </div>
              <div className="text-[11px] text-muted-foreground">Monthly allocation target</div>
            </div>

            <div className="bg-black border border-white/[0.08] rounded-3xl p-6 flex flex-col justify-between hover:border-white/20 transition-all shadow-sm">
              <div className="flex items-center justify-between text-muted-foreground text-xs font-medium">
                <span>Total Spent</span>
                <AlertCircle className="w-4 h-4 text-[#f59e0b]" />
              </div>
              <div className="my-3">
                <div className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
                  {currencySymbol}{totalBudgetSpent.toLocaleString()}
                </div>
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-1 font-semibold">
                  <span>{overallPercentage}% of budget spent</span>
                </div>
              </div>
              <div className="w-full bg-[#16271c] h-1.5 rounded-full overflow-hidden">
                <div
                  className="bg-[#00c957] h-full rounded-full transition-all duration-1000 ease-out"
                  style={{ width: mounted ? `${Math.min(overallPercentage, 100)}%` : "0%" }}
                />
              </div>
            </div>

            <div className="bg-black border border-white/[0.08] rounded-3xl p-6 flex flex-col justify-between hover:border-white/20 transition-all shadow-sm">
              <div className="flex items-center justify-between text-muted-foreground text-xs font-medium">
                <span>Remaining Balance</span>
                <CheckCircle2 className="w-4 h-4 text-[#00c957]" />
              </div>
              <div className="my-3">
                <div className="text-2xl sm:text-3xl font-bold text-[#00c957] tracking-tight">
                  {currencySymbol}{totalBudgetRemaining.toLocaleString()}
                </div>
                <div className="flex items-center gap-1.5 text-xs text-[#00c957] mt-1 font-semibold">
                  <span>{Math.max(0, 100 - overallPercentage)}% remaining</span>
                </div>
              </div>
              <div className="text-[11px] text-muted-foreground">Safe to spend this period</div>
            </div>

            <div className="bg-black border border-white/[0.08] rounded-3xl p-6 flex flex-col justify-between hover:border-white/20 transition-all shadow-sm">
              <div className="flex items-center justify-between text-muted-foreground text-xs font-medium">
                <span>Daily Average</span>
                <TrendingDown className="w-4 h-4 text-[#06b6d4]" />
              </div>
              <div className="my-3">
                <div className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
                  {currencySymbol}{(totalBudgetSpent / 23).toFixed(2)}
                </div>
                <div className="flex items-center gap-1.5 text-xs text-[#06b6d4] mt-1 font-semibold">
                  <span>Target: &lt; {currencySymbol}{(totalBudgetAllocated / 30).toFixed(0)}/day</span>
                </div>
              </div>
              <div className="text-[11px] text-muted-foreground">Calculated across 23 days</div>
            </div>
          </div>

          {/* Budget Categories Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {budgets.map((cat) => {
              const Icon = getFinanceIcon(cat.iconName);
              const pct =
                cat.allocated > 0 ? Math.round((cat.spent / cat.allocated) * 100) : 0;
              const isWarning = pct >= 85;

              return (
                <div
                  key={cat.id}
                  className="bg-black border border-white/[0.08] rounded-3xl p-6 hover:border-white/20 transition-all shadow-sm flex flex-col justify-between group relative"
                >
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className={`p-3 rounded-2xl ${cat.bgColor} border border-white/5`}>
                        <Icon className="w-5 h-5 stroke-[2]" />
                      </div>
                      <div>
                        <h3 className="text-sm font-semibold text-white group-hover:text-[#00c957] transition-colors">
                          {cat.name}
                        </h3>
                        <p className="text-xs text-muted-foreground">
                          {currencySymbol}{cat.spent.toLocaleString()} of {currencySymbol}{cat.allocated.toLocaleString()}
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <span
                        className={`text-xs px-2.5 py-1 rounded-full font-semibold border ${
                          isWarning
                            ? "bg-red-500/10 text-red-400 border-red-500/20"
                            : "bg-[#00c957]/10 text-[#00c957] border-[#00c957]/20"
                        }`}
                      >
                        {pct}%
                      </span>
                      <button
                        onClick={() => deleteBudget(cat.id)}
                        className="opacity-0 group-hover:opacity-100 p-1.5 hover:bg-rose-500/20 hover:text-rose-400 text-muted-foreground rounded-lg transition-all"
                        title="Delete Budget"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>

                  <div className="my-5 space-y-2">
                    <div className="w-full bg-[#16271c] h-2 rounded-full overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-1000 ease-out"
                        style={{
                          backgroundColor: cat.color,
                          width: mounted ? `${Math.min(pct, 100)}%` : "0%",
                        }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                      <span>Spent: {currencySymbol}{cat.spent.toLocaleString()}</span>
                      <span>Left: {currencySymbol}{Math.max(0, cat.allocated - cat.spent).toLocaleString()}</span>
                    </div>
                  </div>

                  <div className="pt-3 border-t border-white/[0.05] flex items-center justify-between text-xs">
                    <span className="text-muted-foreground">Status</span>
                    <span className={isWarning ? "text-amber-400 font-medium" : "text-[#00c957] font-medium"}>
                      {isWarning ? "Near Limit" : "On Track"}
                    </span>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Monthly Comparison History Card */}
          <div className="bg-black border border-white/[0.08] rounded-3xl p-6 hover:border-white/20 transition-all shadow-sm">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-sm font-semibold text-white">Budget vs Actual Spend History</h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Comparison over the last 6 calendar months
                </p>
              </div>
              <div className="flex items-center gap-4 text-xs">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#00c957]" />
                  <span className="text-muted-foreground">Actual Spent</span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#27382b]" />
                  <span className="text-muted-foreground">Budget Limit</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-6 gap-3 pt-4 items-end h-48 border-b border-white/[0.08] pb-4">
              {[
                { month: "Jun", limit: 8000, spent: 7200 },
                { month: "Jul", limit: 8200, spent: 7900 },
                { month: "Aug", limit: 8500, spent: 8100 },
                { month: "Sep", limit: 8500, spent: 7850 },
                { month: "Oct", limit: 8700, spent: 8400 },
                { month: "Nov", limit: totalBudgetAllocated || 8700, spent: totalBudgetSpent || 7270 },
              ].map((m, idx) => {
                const spentH = Math.min(100, (m.spent / 12000) * 100);
                const limitH = Math.min(100, (m.limit / 12000) * 100);

                return (
                  <div key={m.month} className="flex flex-col items-center h-full justify-end group">
                    <div className="flex items-end gap-1.5 w-full justify-center h-full">
                      <div
                        className="w-4 sm:w-6 bg-[#27382b] rounded-t-lg transition-all duration-700 ease-out"
                        style={{ height: mounted ? `${limitH}%` : "0%" }}
                        title={`Limit: ${currencySymbol}${m.limit.toLocaleString()}`}
                      />
                      <div
                        className="w-4 sm:w-6 bg-[#00c957] rounded-t-lg group-hover:brightness-110 transition-all duration-700 ease-out"
                        style={{
                          height: mounted ? `${spentH}%` : "0%",
                          transitionDelay: `${idx * 80}ms`,
                        }}
                        title={`Spent: ${currencySymbol}${m.spent.toLocaleString()}`}
                      />
                    </div>
                    <span className="text-[11px] text-muted-foreground mt-2 font-medium">
                      {m.month}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </main>
      </div>

      {/* New Budget Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-black border border-white/[0.12] rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl space-y-5 animate-in zoom-in-95 duration-200 text-white">
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-4">
              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <PieChart className="w-5 h-5 text-[#00c957]" />
                  Create New Budget
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Allocate budget limit and connect with your dashboard
                </p>
              </div>
              <button
                onClick={() => setIsModalOpen(false)}
                className="p-1.5 rounded-full hover:bg-white/10 text-muted-foreground hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {errorMessage && (
              <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs font-medium flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{errorMessage}</span>
              </div>
            )}

            <form onSubmit={handleCreateBudget} className="space-y-4">
              {/* Type / Category Selection */}
              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-1.5">
                  Select Budget Type / Category <span className="text-rose-400">*</span>
                </label>
                <select
                  value={selectedType}
                  onChange={(e) => handleTypeChange(e.target.value)}
                  className="w-full bg-[#0a180e] border border-white/[0.12] focus:border-[#00c957] rounded-2xl px-4 py-3 text-xs text-white outline-none transition-colors"
                >
                  {PRESET_CATEGORIES.map((cat) => (
                    <option key={cat.name} value={cat.name}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              {/* Custom Category Input if selected */}
              {selectedType === "Custom Category" && (
                <div className="animate-in fade-in-50 duration-200">
                  <label className="block text-xs font-medium text-muted-foreground mb-1.5">
                    Custom Category Name <span className="text-rose-400">*</span>
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Home Gym Equipment, Freelance Tools..."
                    value={customName}
                    onChange={(e) => setCustomName(e.target.value)}
                    className="w-full bg-[#0a180e] border border-white/[0.12] focus:border-[#00c957] rounded-2xl px-4 py-3 text-xs text-white outline-none transition-colors"
                    required
                  />
                </div>
              )}

              {/* Amount Inputs: Allocated & Initial Spent */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-1.5">
                    Allocated Amount ({currencySymbol}) <span className="text-rose-400">*</span>
                  </label>
                  <div className="relative">
                    <span className="absolute left-4 top-3 text-xs font-bold text-[#00c957]">
                      {currencySymbol}
                    </span>
                    <input
                      type="number"
                      step="0.01"
                      min="1"
                      placeholder="e.g. 1500"
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      className="w-full pl-8 pr-4 py-3 bg-[#0a180e] border border-white/[0.12] focus:border-[#00c957] rounded-2xl text-xs text-white outline-none transition-colors font-semibold"
                      required
                    />
                  </div>
                </div>

                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-1.5">
                    Already Spent ({currencySymbol})
                  </label>
                  <div className="relative">
                    <span className="absolute left-4 top-3 text-xs font-bold text-muted-foreground">
                      {currencySymbol}
                    </span>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="e.g. 250 (Optional)"
                      value={spentAmount}
                      onChange={(e) => setSpentAmount(e.target.value)}
                      className="w-full pl-8 pr-4 py-3 bg-[#0a180e] border border-white/[0.12] focus:border-[#00c957] rounded-2xl text-xs text-white outline-none transition-colors"
                    />
                  </div>
                </div>
              </div>

              {/* Color Accent Picker */}
              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-2">
                  Highlight Color
                </label>
                <div className="flex items-center gap-2.5 flex-wrap">
                  {COLOR_OPTIONS.map((c) => (
                    <button
                      key={c.hex}
                      type="button"
                      onClick={() => setSelectedColor(c)}
                      className={`w-7 h-7 rounded-full transition-all flex items-center justify-center ${
                        selectedColor.hex === c.hex ? "ring-2 ring-white scale-110" : "opacity-80 hover:opacity-100"
                      }`}
                      style={{ backgroundColor: c.hex }}
                      title={c.label}
                    >
                      {selectedColor.hex === c.hex && <Check className="w-3.5 h-3.5 text-black stroke-[3]" />}
                    </button>
                  ))}
                </div>
              </div>

              {/* Action Buttons */}
              <div className="pt-4 border-t border-white/[0.08] flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-5 py-2.5 rounded-full border border-white/[0.1] hover:bg-white/5 text-xs text-muted-foreground font-medium transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-full bg-[#00c957] hover:bg-[#00b04c] text-black font-bold text-xs transition-all shadow-lg shadow-[#00c957]/20 active:scale-95 cursor-pointer"
                >
                  Confirm &amp; Add Budget
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
