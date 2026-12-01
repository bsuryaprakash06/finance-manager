"use client";

import React, { useState, useEffect } from "react";
import Sidebar from "@/components/Sidebar";
import Header from "@/components/Header";
import { useCurrency } from "@/context/CurrencyContext";
import {
  useFinanceData,
  getFinanceIcon,
  GoalItem,
} from "@/context/FinanceDataContext";
import {
  Goal,
  Plus,
  Calendar,
  DollarSign,
  TrendingUp,
  Sparkles,
  X,
  Check,
  ArrowUpRight,
} from "lucide-react";

function RadialGoalMeter({
  goal,
  percentage,
}: {
  goal: GoalItem;
  percentage: number;
}) {
  const [mounted, setMounted] = useState(false);
  const size = 100;
  const strokeWidth = 8;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (percentage / 100) * circumference;

  useEffect(() => {
    const timer = setTimeout(() => setMounted(true), 200);
    return () => clearTimeout(timer);
  }, []);

  return (
    <div className="relative flex items-center justify-center">
      <svg width={size} height={size} className="transform -rotate-90 select-none">
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius - strokeWidth / 2}
          className="fill-white dark:fill-[#0a180e] transition-colors"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          className="stroke-[#f1f5f9] dark:stroke-[#16271c] transition-colors"
          strokeWidth={strokeWidth}
          fill="transparent"
        />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={goal.color}
          strokeWidth={strokeWidth}
          strokeDasharray={circumference}
          strokeDashoffset={mounted ? strokeDashoffset : circumference}
          strokeLinecap="round"
          fill="transparent"
          style={{ transition: "stroke-dashoffset 1.4s cubic-bezier(0.34, 1.56, 0.64, 1)" }}
        />
      </svg>
      <div className="absolute text-center pointer-events-none">
        <span className="text-base font-bold text-slate-900 dark:text-white tracking-tight">
          {percentage}%
        </span>
      </div>
    </div>
  );
}

const GOAL_ICON_OPTIONS = [
  { name: "palmtree", label: "Vacation" },
  { name: "gift", label: "Gift" },
  { name: "car", label: "Vehicle" },
  { name: "laptop", label: "Tech" },
  { name: "shieldcheck", label: "Emergency" },
  { name: "building", label: "Property" },
  { name: "sparkles", label: "Custom" },
];

const GOAL_COLOR_OPTIONS = [
  "#ff4d84",
  "#00c957",
  "#00b2fe",
  "#ffaa00",
  "#8b5cf6",
  "#10b981",
  "#f97316",
  "#ec4899",
  "#06b6d4",
];

export default function GoalsPage() {
  const { currencySymbol, formatCurrency } = useCurrency();
  const {
    goals,
    addGoal,
    updateGoal,
    deleteGoal,
    addFundsToGoal,
    totalGoalsTarget,
    totalGoalsCurrent,
    totalGoalsProgress,
  } = useFinanceData();

  const [mounted, setMounted] = useState(false);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isAddFundsOpen, setIsAddFundsOpen] = useState(false);
  const [editingGoal, setEditingGoal] = useState<GoalItem | null>(null);
  const [addFundsGoal, setAddFundsGoal] = useState<GoalItem | null>(null);

  // Form state
  const [goalName, setGoalName] = useState("");
  const [goalTarget, setGoalTarget] = useState("");
  const [goalCurrent, setGoalCurrent] = useState("0");
  const [goalColor, setGoalColor] = useState(GOAL_COLOR_OPTIONS[0]);
  const [goalIcon, setGoalIcon] = useState(GOAL_ICON_OPTIONS[0].name);
  const [goalTargetDate, setGoalTargetDate] = useState("");
  const [formError, setFormError] = useState("");
  const [formSuccess, setFormSuccess] = useState(false);

  // Add funds form state
  const [addFundsAmount, setAddFundsAmount] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => setMounted(true), 150);
    return () => clearTimeout(timer);
  }, []);

  const totalToGo = totalGoalsTarget - totalGoalsCurrent;

  const handleOpenCreateModal = () => {
    setEditingGoal(null);
    setGoalName("");
    setGoalTarget("");
    setGoalCurrent("0");
    setGoalColor(GOAL_COLOR_OPTIONS[0]);
    setGoalIcon(GOAL_ICON_OPTIONS[0].name);
    setGoalTargetDate("");
    setFormError("");
    setFormSuccess(false);
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (goal: GoalItem) => {
    setEditingGoal(goal);
    setGoalName(goal.name);
    setGoalTarget(goal.target.toString());
    setGoalCurrent(goal.current.toString());
    setGoalColor(goal.color);
    setGoalIcon(goal.iconName);
    setGoalTargetDate(goal.targetDate);
    setFormError("");
    setFormSuccess(false);
    setIsModalOpen(true);
  };

  const handleOpenAddFundsModal = (goal: GoalItem) => {
    setAddFundsGoal(goal);
    setAddFundsAmount("");
    setIsAddFundsOpen(true);
  };

  const handleSaveGoal = (e: React.FormEvent) => {
    e.preventDefault();
    const target = parseFloat(goalTarget);
    const current = parseFloat(goalCurrent);

    if (!goalName.trim()) {
      setFormError("Please enter a goal name.");
      return;
    }
    if (isNaN(target) || target <= 0) {
      setFormError("Please enter a valid target amount.");
      return;
    }
    if (isNaN(current) || current < 0) {
      setFormError("Current amount cannot be negative.");
      return;
    }
    if (current > target) {
      setFormError("Current amount cannot exceed target.");
      return;
    }

    if (editingGoal) {
      updateGoal(editingGoal.id, {
        name: goalName.trim(),
        target,
        current,
        color: goalColor,
        iconName: goalIcon,
        targetDate: goalTargetDate,
      });
    } else {
      addGoal({
        name: goalName.trim(),
        target,
        current,
        color: goalColor,
        iconName: goalIcon,
        targetDate: goalTargetDate || new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toLocaleDateString("en-US", { month: "short", year: "numeric" }),
      });
    }

    setFormSuccess(true);
    setTimeout(() => {
      setFormSuccess(false);
      setIsModalOpen(false);
      setEditingGoal(null);
    }, 700);
  };

  const handleAddFunds = (e: React.FormEvent) => {
    e.preventDefault();
    const amount = parseFloat(addFundsAmount);
    if (isNaN(amount) || amount <= 0) return;
    if (!addFundsGoal) return;

    addFundsToGoal(addFundsGoal.id, amount);
    setIsAddFundsOpen(false);
    setAddFundsGoal(null);
    setAddFundsAmount("");
  };

  const handleDeleteGoal = (id: string) => {
    if (window.confirm("Are you sure you want to delete this goal?")) {
      deleteGoal(id);
    }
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
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">Savings Goals</h1>
              <p className="text-xs text-muted-foreground mt-1">
                Home <span className="text-muted-foreground/40">{'>'}</span> Goals
              </p>
            </div>
            <button
              onClick={handleOpenCreateModal}
              className="flex items-center gap-2 bg-[#00c957] hover:bg-[#00b04c] text-black font-semibold text-xs px-4 py-2 rounded-full transition-colors shadow-lg shadow-[#00c957]/20 cursor-pointer active:scale-95"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>Create New Goal</span>
            </button>
          </div>

          {/* 4 Stat Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <div className="bg-black border border-white/[0.08] rounded-3xl p-6 flex flex-col justify-between hover:border-white/20 transition-all shadow-sm">
              <div className="flex items-center justify-between text-muted-foreground text-xs font-medium">
                <span>Active Goals</span>
                <Goal className="w-4 h-4 text-[#00c957]" />
              </div>
              <div className="my-3">
                <div className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
                  {goals.length}
                </div>
                <div className="text-xs text-[#00c957] font-semibold mt-1">
                  {goals.filter((g) => g.current / g.target >= 0.8).length} near completion
                </div>
              </div>
              <div className="text-[11px] text-muted-foreground">Across short & long term</div>
            </div>

            <div className="bg-black border border-white/[0.08] rounded-3xl p-6 flex flex-col justify-between hover:border-white/20 transition-all shadow-sm">
              <div className="flex items-center justify-between text-muted-foreground text-xs font-medium">
                <span>Total Saved</span>
                <Sparkles className="w-4 h-4 text-[#ffaa00]" />
              </div>
              <div className="my-3">
                <div className="text-2xl sm:text-3xl font-bold text-[#00c957] tracking-tight">
                  {formatCurrency(totalGoalsCurrent)}
                </div>
                <div className="text-xs text-muted-foreground mt-1">
                  {totalGoalsProgress}% of {formatCurrency(totalGoalsTarget)} target
                </div>
              </div>
              <div className="text-[11px] text-muted-foreground">Track your progress</div>
            </div>

            <div className="bg-black border border-white/[0.08] rounded-3xl p-6 flex flex-col justify-between hover:border-white/20 transition-all shadow-sm">
              <div className="flex items-center justify-between text-muted-foreground text-xs font-medium">
                <span>Target Amount</span>
                <DollarSign className="w-4 h-4 text-[#00b2fe]" />
              </div>
              <div className="my-3">
                <div className="text-2xl sm:text-3xl font-bold text-slate-900 dark:text-white tracking-tight">
                  {formatCurrency(totalGoalsTarget)}
                </div>
                <div className="text-xs text-[#00b2fe] font-semibold mt-1">
                  {formatCurrency(totalToGo)} to go
                </div>
              </div>
              <div className="text-[11px] text-muted-foreground">Estimated completion varies per goal</div>
            </div>

            <div className="bg-black border border-white/[0.08] rounded-3xl p-6 flex flex-col justify-between hover:border-white/20 transition-all shadow-sm">
              <div className="flex items-center justify-between text-muted-foreground text-xs font-medium">
                <span>Overall Progress</span>
                <TrendingUp className="w-4 h-4 text-[#00c957]" />
              </div>
              <div className="my-3">
                <div className="text-2xl sm:text-3xl font-bold text-[#00c957] tracking-tight">
                  {totalGoalsProgress}%
                </div>
                <div className="w-full bg-[#16271c] h-2 rounded-full overflow-hidden mt-2">
                  <div
                    className="bg-[#00c957] h-full rounded-full transition-all duration-1000 ease-out"
                    style={{ width: mounted ? `${Math.min(totalGoalsProgress, 100)}%` : "0%" }}
                  />
                </div>
              </div>
              <div className="text-[11px] text-muted-foreground">Combined goal completion</div>
            </div>
          </div>

          {/* Goals Detail Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {goals.length === 0 ? (
              <div className="col-span-full text-center py-16 bg-black border border-white/[0.08] rounded-3xl">
                <div className="p-3 w-fit mx-auto mb-4 rounded-2xl bg-[#00c957]/15 text-[#00c957] border border-[#00c957]/30">
                  <Goal className="w-6 h-6" />
                </div>
                <h3 className="text-lg font-semibold text-white mb-2">No Goals Yet</h3>
                <p className="text-xs text-muted-foreground mb-4">Create your first savings goal to start tracking progress</p>
                <button
                  onClick={handleOpenCreateModal}
                  className="inline-flex items-center gap-2 bg-[#00c957] hover:bg-[#00b04c] text-black font-semibold text-xs px-4 py-2 rounded-full transition-colors shadow-lg shadow-[#00c957]/20 cursor-pointer"
                >
                  <Plus className="w-4 h-4 stroke-[2.5]" />
                  <span>Create Goal</span>
                </button>
              </div>
            ) : (
              goals.map((goal) => {
                const Icon = getFinanceIcon(goal.iconName);
                const percentage = goal.target > 0 ? Math.round((goal.current / goal.target) * 100) : 0;
                const isNearCompletion = percentage >= 80;
                const remaining = goal.target - goal.current;

                return (
                  <div
                    key={goal.id}
                    className="bg-black border border-white/[0.08] rounded-3xl p-6 hover:border-white/20 transition-all shadow-sm flex flex-col justify-between group relative"
                  >
                    <div className="flex items-start justify-between">
                      <div className="flex items-center gap-3">
                        <div className={`p-3 rounded-2xl ${isNearCompletion ? "bg-amber-50 dark:bg-amber-950/20 border-amber-200 dark:border-amber-500/30 text-amber-500" : "bg-emerald-50 dark:bg-[#0e2a1b] border-emerald-200 dark:border-white/5 text-[#00c957]"} border`}>
                          <Icon className="w-5 h-5 stroke-[2]" />
                        </div>
                        <div>
                          <h3 className="text-sm font-semibold text-slate-900 dark:text-white group-hover:text-[#00c957] transition-colors">
                            {goal.name}
                          </h3>
                          <p className="text-xs text-muted-foreground flex items-center gap-1 mt-0.5">
                            <Calendar className="w-3 h-3" />
                            <span>Due {goal.targetDate}</span>
                          </p>
                        </div>
                      </div>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleOpenEditModal(goal);
                          }}
                          className="opacity-0 group-hover:opacity-100 p-1.5 hover:bg-white/5 hover:text-white text-muted-foreground rounded-lg transition-all"
                          title="Edit Goal"
                        >
                          <Check className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={(e) => {
                            e.stopPropagation();
                            handleDeleteGoal(goal.id);
                          }}
                          className="opacity-0 group-hover:opacity-100 p-1.5 hover:bg-rose-500/20 hover:text-rose-400 text-muted-foreground rounded-lg transition-all"
                          title="Delete Goal"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>

                    <div className="my-6 flex items-center justify-around">
                      <RadialGoalMeter goal={goal} percentage={percentage} />
                      <div className="space-y-1.5">
                        <div className="text-xs text-muted-foreground">Saved</div>
                        <div className="text-lg font-bold text-slate-900 dark:text-white">
                          {formatCurrency(goal.current)}
                        </div>
                        <div className="text-xs text-muted-foreground">
                          Target: <span className="font-semibold text-slate-800 dark:text-white">{formatCurrency(goal.target)}</span>
                        </div>
                      </div>
                    </div>

                    <div className="pt-3 border-t border-black/[0.06] dark:border-white/[0.05] flex items-center justify-between">
                      <button
                        onClick={() => handleOpenAddFundsModal(goal)}
                        className="text-xs text-[#00c957] hover:underline font-semibold cursor-pointer flex items-center gap-1"
                      >
                        <Plus className="w-3 h-3" />
                        Add Funds
                      </button>
                      <span className="text-xs text-muted-foreground">
                        {formatCurrency(remaining)} remaining
                      </span>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </main>
      </div>

      {/* Create/Edit Goal Modal */}
      {(isModalOpen || editingGoal !== null) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-black border border-white/[0.12] rounded-3xl p-6 sm:p-8 max-w-lg w-full shadow-2xl space-y-5 animate-in zoom-in-95 duration-200 text-white max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-4">
              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <Goal className="w-5 h-5 text-[#00c957]" />
                  {editingGoal ? "Edit Savings Goal" : "Create New Savings Goal"}
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {editingGoal ? `Editing: ${editingGoal.name}` : "Set a target, choose an icon & color, and start saving!"}
                </p>
              </div>
              <button
                onClick={() => {
                  setIsModalOpen(false);
                  setEditingGoal(null);
                }}
                className="p-1.5 rounded-full hover:bg-white/10 text-muted-foreground hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {formError && (
              <div className="p-3 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-400 text-xs font-medium flex items-center gap-2">
                <Goal className="w-4 h-4 shrink-0" />
                <span>{formError}</span>
              </div>
            )}

            <form onSubmit={handleSaveGoal} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-1.5">
                  Goal Name <span className="text-rose-400">*</span>
                </label>
                <input
                  type="text"
                  placeholder="e.g. Summer Vacation, New Car, Emergency Fund"
                  value={goalName}
                  onChange={(e) => setGoalName(e.target.value)}
                  className="w-full bg-[#0a180e] border border-white/[0.12] focus:border-[#00c957] rounded-2xl px-4 py-3 text-xs text-white outline-none transition-colors"
                  required
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-1.5">
                    Target Amount ({currencySymbol}) <span className="text-rose-400">*</span>
                  </label>
                  <div className="relative">
                    <span className="absolute left-4 top-3 text-xs font-bold text-[#00c957]">{currencySymbol}</span>
                    <input
                      type="number"
                      step="0.01"
                      min="1"
                      placeholder="e.g. 5000"
                      value={goalTarget}
                      onChange={(e) => setGoalTarget(e.target.value)}
                      className="w-full pl-8 pr-4 py-3 bg-[#0a180e] border border-white/[0.12] focus:border-[#00c957] rounded-2xl text-xs text-white outline-none transition-colors font-semibold"
                      required
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-1.5">
                    Current Saved ({currencySymbol})
                  </label>
                  <div className="relative">
                    <span className="absolute left-4 top-3 text-xs font-bold text-muted-foreground">{currencySymbol}</span>
                    <input
                      type="number"
                      step="0.01"
                      min="0"
                      placeholder="e.g. 1000"
                      value={goalCurrent}
                      onChange={(e) => setGoalCurrent(e.target.value)}
                      className="w-full pl-8 pr-4 py-3 bg-[#0a180e] border border-white/[0.12] focus:border-[#00c957] rounded-2xl text-xs text-white outline-none transition-colors"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-2">
                  Target Date
                </label>
                <input
                  type="date"
                  value={goalTargetDate}
                  onChange={(e) => setGoalTargetDate(e.target.value)}
                  className="w-full bg-[#0a180e] border border-white/[0.12] focus:border-[#00c957] rounded-2xl px-4 py-3 text-xs text-white outline-none transition-colors"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-2">
                  Icon
                </label>
                <div className="flex flex-wrap gap-2">
                  {GOAL_ICON_OPTIONS.map((opt) => {
                    const Icon = getFinanceIcon(opt.name);
                    return (
                      <button
                        key={opt.name}
                        type="button"
                        onClick={() => setGoalIcon(opt.name)}
                        className={`flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium border transition-all cursor-pointer ${
                          goalIcon === opt.name
                            ? "bg-[#00c957] text-black border-[#00c957]"
                            : "bg-[#0a180e] text-muted-foreground border-white/[0.1] hover:text-white"
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                        <span>{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-2">
                  Color
                </label>
                <div className="flex items-center gap-2.5 flex-wrap">
                  {GOAL_COLOR_OPTIONS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => setGoalColor(c)}
                      className={`w-7 h-7 rounded-full transition-all flex items-center justify-center ${
                        goalColor === c ? "ring-2 ring-white scale-110" : "opacity-80 hover:opacity-100"
                      }`}
                      style={{ backgroundColor: c }}
                    >
                      {goalColor === c && <Check className="w-3.5 h-3.5 text-black stroke-[3]" />}
                    </button>
                  ))}
                </div>
              </div>

              <div className="pt-4 border-t border-white/[0.08] flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setIsModalOpen(false);
                    setEditingGoal(null);
                  }}
                  className="px-5 py-2.5 rounded-full border border-white/[0.1] hover:bg-white/5 text-xs text-muted-foreground font-medium transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-6 py-2.5 rounded-full bg-[#00c957] hover:bg-[#00b04c] text-black font-bold text-xs transition-all shadow-lg shadow-[#00c957]/20 active:scale-95 cursor-pointer"
                >
                  {formSuccess ? (
                    <>
                      <Check className="w-4 h-4 stroke-[3]" />
                      {editingGoal ? "Goal Updated!" : "Goal Created!"}
                    </>
                  ) : (
                    <>
                      <Check className="w-4 h-4 stroke-[3]" />
                      {editingGoal ? "Save Changes" : "Create Goal"}
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Add Funds Modal */}
      {isAddFundsOpen && addFundsGoal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-black border border-white/[0.12] rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl space-y-5 animate-in zoom-in-95 duration-200 text-white">
            <div className="flex items-center justify-between border-b border-white/[0.08] pb-4">
              <div>
                <h3 className="text-lg font-bold text-white flex items-center gap-2">
                  <Goal className="w-5 h-5 text-[#00c957]" />
                  Add Funds to Goal
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">{addFundsGoal.name}</p>
              </div>
              <button
                onClick={() => {
                  setIsAddFundsOpen(false);
                  setAddFundsGoal(null);
                }}
                className="p-1.5 rounded-full hover:bg-white/10 text-muted-foreground hover:text-white transition-colors"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddFunds} className="space-y-4">
              <div>
                <label className="block text-xs font-medium text-muted-foreground mb-1.5">
                  Amount to Add ({currencySymbol})
                </label>
                <div className="relative">
                  <span className="absolute left-4 top-3 text-xs font-bold text-[#00c957]">{currencySymbol}</span>
                  <input
                    type="number"
                    step="0.01"
                    min="0.01"
                    placeholder="e.g. 500"
                    value={addFundsAmount}
                    onChange={(e) => setAddFundsAmount(e.target.value)}
                    className="w-full pl-8 pr-4 py-3 bg-[#0a180e] border border-white/[0.12] focus:border-[#00c957] rounded-2xl text-xs text-white outline-none transition-colors font-semibold"
                    required
                    autoFocus
                  />
                </div>
              </div>

              <div className="p-3 rounded-2xl bg-[#0a180e] border border-white/[0.05] text-xs space-y-1 text-muted-foreground">
                <div className="flex justify-between">
                  <span>Current Saved:</span>
                  <span className="text-white">{formatCurrency(addFundsGoal.current)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Target:</span>
                  <span className="text-white">{formatCurrency(addFundsGoal.target)}</span>
                </div>
                <div className="flex justify-between">
                  <span>Remaining:</span>
                  <span className="text-[#00c957]">{formatCurrency(addFundsGoal.target - addFundsGoal.current)}</span>
                </div>
              </div>

              <div className="pt-2 flex items-center justify-end gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setIsAddFundsOpen(false);
                    setAddFundsGoal(null);
                  }}
                  className="px-4 py-2 rounded-full border border-white/[0.1] hover:bg-white/5 text-xs font-semibold text-muted-foreground"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-5 py-2 rounded-full bg-[#00c957] hover:bg-[#00b04c] text-white text-xs font-bold shadow-md shadow-[#00c957]/20"
                >
                  Add Funds
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}