"use client";

import React, { useState } from "react";
import Link from "next/link";
import Sidebar from "@/components/Sidebar";
import Header from "@/components/Header";
import StatCard from "@/components/StatCard";
import BalanceTrendsChart from "@/components/BalanceTrendsChart";
import TransactionHistory from "@/components/TransactionHistory";
import SavingGoals from "@/components/SavingGoals";
import IncomeVsExpenses from "@/components/IncomeVsExpenses";
import MonthlyBudgets from "@/components/MonthlyBudgets";
import MonthlyExpenses from "@/components/MonthlyExpenses";
import WeeklyExpenses from "@/components/WeeklyExpenses";
import PaymentsHistory from "@/components/PaymentsHistory";
import DashboardBills from "@/components/DashboardBills";
import DashboardLoans from "@/components/DashboardLoans";
import { useCurrency } from "@/context/CurrencyContext";
import { useFinanceData } from "@/context/FinanceDataContext";
import { useAuth } from "@/context/AuthContext";
import {
  Sparkles,
  Users,
  User,
  ArrowRight,
  LogOut,
  ShieldCheck,
  RotateCw,
} from "lucide-react";

export default function DashboardPage() {
  const { currencySymbol } = useCurrency();
  const { accountType, demoSubMode, switchDemoSubMode } = useAuth();
  const {
    totalWalletsBalance,
    personalLiquidFunds,
    totalBudgetAllocated,
    totalBudgetSpent,
    walletTransactions,
    totalUpcomingBills,
  } = useFinanceData();

  const totalIncome = walletTransactions
    .filter((tx) => tx.txType === "income" || (!tx.isExpense && tx.txType !== "transfer"))
    .reduce((sum, tx) => sum + (tx.amount || 0), 0);

  const totalExpenseTx = walletTransactions
    .filter((tx) => tx.isExpense || tx.txType === "expense")
    .reduce((sum, tx) => sum + (tx.amount || 0), 0);

  const netPeriodChange = totalIncome - totalExpenseTx;
  const budgetUsedPct =
    totalBudgetAllocated > 0
      ? ((totalBudgetSpent / totalBudgetAllocated) * 100).toFixed(1)
      : "0.0";

  return (
    <div className="min-h-screen bg-background text-foreground flex">
      {/* Fixed Left Dock Navigation */}
      <Sidebar />

      {/* Main Content Area */}
      <div className="flex-1 pb-24 md:pl-[100px] flex flex-col min-w-0 w-full">
        {/* Top Header */}
        <Header />

        <main className="container mx-auto px-4 sm:px-6 py-6 max-w-[1520px]">
          {/* Active Workspace / Demo Banner */}
          {accountType === "demo" ? (
            <div className="mb-6 p-4 rounded-3xl bg-gradient-to-r from-emerald-50 via-cyan-50/70 to-white dark:from-emerald-950/40 dark:via-cyan-950/20 dark:to-black border border-emerald-300/60 dark:border-emerald-500/30 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 shadow-sm dark:shadow-lg dark:shadow-emerald-950/20">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-2xl bg-[#00c957]/15 text-[#00c957] border border-[#00c957]/30 shrink-0">
                  <Sparkles className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-slate-900 dark:text-white">Live Interactive Demo Active</span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#00c957] text-black">
                      Sandbox Mode
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Exploring as <strong className="text-slate-900 dark:text-white">{demoSubMode === "group_family" ? "Multiple Users (Group - Family)" : "Individual User"}</strong>. You can switch demo perspectives or return to login anytime.
                  </p>
                </div>
              </div>

              {/* Demo Mode Switcher & Exit */}
              <div className="flex items-center gap-2 w-full sm:w-auto shrink-0">
                <button
                  onClick={() => switchDemoSubMode(demoSubMode === "group_family" ? "individual" : "group_family")}
                  className="flex-1 sm:flex-none flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-black/5 hover:bg-black/10 dark:bg-white/10 dark:hover:bg-white/20 text-slate-800 dark:text-white border border-black/10 dark:border-white/10 transition-all cursor-pointer"
                  title="Switch between Individual and Group/Family demo data"
                >
                  <RotateCw className="w-3.5 h-3.5" />
                  <span>
                    Switch to {demoSubMode === "group_family" ? "Individual" : "Group & Family"} Demo
                  </span>
                </button>

                <Link
                  href="/"
                  className="flex items-center justify-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-[#00c957] hover:bg-[#00b04c] text-black transition-all cursor-pointer"
                >
                  <span>Sign In</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          ) : accountType === "group_family" ? (
            <div className="mb-6 p-4 rounded-3xl bg-purple-50 dark:bg-purple-950/20 border border-purple-200 dark:border-purple-500/30 flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-2xl bg-purple-500/15 text-purple-600 dark:text-purple-400 border border-purple-500/30 shrink-0">
                  <Users className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-slate-900 dark:text-white">Multiple Users — Group & Family Workspace</span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-500 text-white">
                      Joint Accounts
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Managing collective family budgets, shared household obligations, and multi-user balances.
                  </p>
                </div>
              </div>

              <Link
                href="/"
                className="text-xs text-purple-700 dark:text-purple-400 hover:underline flex items-center gap-1 font-semibold"
              >
                <span>Switch Mode</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          ) : (
            <div className="mb-6 p-4 rounded-3xl bg-white dark:bg-[#0a180e] border border-black/[0.08] dark:border-white/[0.08] flex items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="p-2.5 rounded-2xl bg-[#00c957]/15 text-[#00c957] border border-[#00c957]/30 shrink-0">
                  <User className="w-5 h-5" />
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-bold text-slate-900 dark:text-white">Individual Financial Workspace</span>
                    <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-[#00c957]/20 text-[#00c957]">
                      Personal
                    </span>
                  </div>
                  <p className="text-xs text-muted-foreground mt-0.5">
                    Personalized income tracking, private debts, solo budgets, and liquid wallets.
                  </p>
                </div>
              </div>

              <Link
                href="/"
                className="text-xs text-[#00c957] hover:underline flex items-center gap-1 font-semibold"
              >
                <span>Switch Mode</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          )}

          {/* Breadcrumbs Row */}
          <div className="flex items-center justify-between mb-6">
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-foreground">
              Dashboard
            </h1>
            <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
              <Link href="/" className="hover:text-foreground cursor-pointer transition-colors">
                Home (Login)
              </Link>
              <span>{'>'}</span>
              <span className="text-foreground font-medium">Dashboard</span>
            </div>
          </div>

          {/* Row 1: 4 Metric Cards + Balance Trends Chart */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 mb-6">
            {/* 2x2 Stat Cards Grid (7 cols) */}
            <div className="xl:col-span-7 grid grid-cols-1 sm:grid-cols-2 gap-5">
              <StatCard
                title={accountType === "group_family" ? "Combined Family Balance" : "Total Balance"}
                amount={`${currencySymbol}${Math.round(totalWalletsBalance).toLocaleString()}`}
                percentage="3.12%"
                isPositive={true}
                comparisonText={`Liquid funds ${currencySymbol}${Math.round(personalLiquidFunds).toLocaleString()}`}
                bars={[30, 48, 38, 62, 45, 78, 58, 85, 68, 90, 75, 95, 80, 100]}
                barColor="green"
              />
              <StatCard
                title="Net Cash Flow"
                amount={`${netPeriodChange < 0 ? "-" : ""}${currencySymbol}${Math.round(Math.abs(netPeriodChange)).toLocaleString()}`}
                percentage={`${budgetUsedPct}%`}
                isPositive={netPeriodChange >= 0}
                comparisonText={`Budget spent ${currencySymbol}${Math.round(totalBudgetSpent).toLocaleString()}`}
                bars={[25, 42, 32, 52, 42, 65, 48, 78, 62, 85, 70, 92, 100]}
                barColor={netPeriodChange >= 0 ? "green" : "red"}
              />
              <StatCard
                title="Total Period Expenses"
                amount={`${currencySymbol}${Math.round(totalExpenseTx).toLocaleString()}`}
                percentage="4.78%"
                isPositive={false}
                comparisonText={`Upcoming bills ${currencySymbol}${Math.round(totalUpcomingBills).toLocaleString()}`}
                bars={[100, 88, 92, 76, 82, 66, 72, 52, 58, 46, 42, 32, 25]}
                barColor="red"
              />
              <StatCard
                title={accountType === "group_family" ? "Household Inflow" : "Total Period Income"}
                amount={`${currencySymbol}${Math.round(totalIncome).toLocaleString()}`}
                percentage="2.84%"
                isPositive={true}
                comparisonText={`Allocated ${currencySymbol}${Math.round(totalBudgetAllocated).toLocaleString()}`}
                bars={[32, 52, 42, 72, 58, 78, 64, 88, 72, 92, 78, 96, 100]}
                barColor="green"
              />
            </div>

            {/* Balance Trends Line Chart (5 cols) */}
            <div className="xl:col-span-5">
              <BalanceTrendsChart />
            </div>
          </div>

          {/* Row 2: Transaction History Table + Saving Goals */}
          <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 mb-6">
            {/* Transaction History (8 cols) */}
            <div className="xl:col-span-8">
              <TransactionHistory />
            </div>

            {/* Saving Goals (4 cols) */}
            <div className="xl:col-span-4">
              <SavingGoals />
            </div>
          </div>

          {/* Row 3: Income vs Expenses + Monthly Budgets + Monthly Expenses */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-6">
            {/* Income vs Expenses (6 cols) */}
            <div className="lg:col-span-6">
              <IncomeVsExpenses />
            </div>

            {/* Monthly Budgets (3 cols) */}
            <div className="lg:col-span-3">
              <MonthlyBudgets />
            </div>

            {/* Monthly Expenses (3 cols) */}
            <div className="lg:col-span-3">
              <MonthlyExpenses />
            </div>
          </div>

          {/* Row 4: Connected Bills & Loans Overview Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-6">
            {/* Upcoming Bills & Commitments (6 cols) */}
            <div className="lg:col-span-6">
              <DashboardBills />
            </div>

            {/* Loans, Lending & Borrowing (6 cols) */}
            <div className="lg:col-span-6">
              <DashboardLoans />
            </div>
          </div>

          {/* Row 5: Weekly Expenses + Payments History */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 mb-8">
            {/* Weekly Expenses (8 cols) */}
            <div className="lg:col-span-8">
              <WeeklyExpenses />
            </div>

            {/* Payments History (4 cols) */}
            <div className="lg:col-span-4">
              <PaymentsHistory />
            </div>
          </div>
        </main>

        {/* Fixed Footer */}
        <footer className="fixed bottom-0 left-0 right-0 z-30 md:left-[100px] pointer-events-none">
          <div className="container mx-auto px-6 h-16 flex items-center justify-between pointer-events-auto">
            <p className="text-xs text-muted-foreground bg-card/90 backdrop-blur border border-border/50 shadow-sm px-4 py-2 rounded-full">
              © Copyright <span className="text-primary font-bold">Finance Manager</span> | All Rights Reserved
            </p>
            <div className="flex items-center space-x-3 bg-card/90 backdrop-blur border border-border/50 shadow-sm px-4 py-2 rounded-full text-xs text-muted-foreground">
              <span className="hover:text-foreground cursor-pointer transition-colors">Facebook</span>
              <span>•</span>
              <span className="hover:text-foreground cursor-pointer transition-colors">Twitter</span>
              <span>•</span>
              <span className="hover:text-foreground cursor-pointer transition-colors">LinkedIn</span>
              <span>•</span>
              <span className="hover:text-foreground cursor-pointer transition-colors">YouTube</span>
            </div>
          </div>
        </footer>
      </div>
    </div>
  );
}