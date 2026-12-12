"use client";

import React, { createContext, useContext, useState, useEffect, ReactNode } from "react";
import { useAuth } from "@/context/AuthContext";
import {
  Home,
  ShoppingBasket,
  Car,
  Tv,
  HeartPulse,
  ShoppingBag,
  GraduationCap,
  PawPrint,
  Sparkles,
  Utensils,
  Plane,
  PiggyBank,
  Briefcase,
  Landmark,
  Droplet,
  Zap,
  Shield,
  Wrench,
  Receipt,
  Handshake,
  Coins,
  CreditCard,
  Palmtree,
  Gift,
  Laptop,
  ShieldCheck,
  Building,
} from "lucide-react";

// ==========================================
// 1. DATA TYPES
// ==========================================

export interface BudgetCategory {
  id: string;
  name: string;
  allocated: number;
  spent: number;
  color: string;
  bgColor: string;
  iconName: string;
}

export type BillType = "periodic" | "non-periodic";
export type RecurrencePeriod = "month" | "year";

export interface BillItem {
  id: string;
  name: string;
  category: string;
  amount: number;
  type: BillType;
  period?: RecurrencePeriod;
  dueDate: string;
  rawDate: string;
  paymentMethod: string;
  status: "unpaid" | "paid" | "due_soon" | "overdue";
  iconName: string;
  iconBg: string;
}

export type LoanType = "loan" | "bank" | "borrowing" | "lending";

export interface LoanRecord {
  id: string;
  type: LoanType;
  loanType?: string;
  lenderName?: string;
  amount: number;
  interestPercentage: number;
  dueDate: string;
  alreadyPaidAmount: number;
  totalAmount: number;
  category?: string;
  status: "active" | "near_payoff" | "paid_off" | "in_arrears" | "completed";
}

export interface WalletAccount {
  id: string;
  name: string;
  balance: number;
  type: "bank" | "card" | "wallet" | "investment";
  iconName?: string;
  color?: string;
  isDefault?: boolean;
  isFrozen?: boolean;
}

export interface WalletTransaction {
  id: string;
  walletId?: string;
  budgetId?: string;
  title: string;
  time: string;
  amount: number;
  desc: string;
  category?: string;
  isExpense: boolean;
  txType?: "income" | "expense" | "transfer";
  iconName?: string;
}

export interface GoalItem {
  id: string;
  name: string;
  target: number;
  current: number;
  color: string;
  targetDate: string;
  iconName: string;
}

// ==========================================
// 2. ICON RESOLVERS
// ==========================================

export const iconMap: Record<string, React.ComponentType<{ className?: string }>> = {
  home: Home,
  food: ShoppingBasket,
  shopping: ShoppingBag,
  transport: Car,
  entertainment: Tv,
  healthcare: HeartPulse,
  education: GraduationCap,
  pets: PawPrint,
  dining: Utensils,
  travel: Plane,
  investment: PiggyBank,
  work: Briefcase,
  bank: Landmark,
  water: Droplet,
  energy: Zap,
  insurance: Shield,
  maintenance: Wrench,
  bill: Receipt,
  handshake: Handshake,
  coins: Coins,
  card: CreditCard,
  sparkles: Sparkles,
  palmtree: Palmtree,
  gift: Gift,
  laptop: Laptop,
  shieldcheck: ShieldCheck,
  building: Building,
};

export function getFinanceIcon(name?: string) {
  if (!name || !iconMap[name]) return Sparkles;
  return iconMap[name];
}

// Current system reference date — dynamic today string (with optional test override)
export function getReferenceDate(): string {
  if (typeof window !== "undefined") {
    try {
      const override = localStorage.getItem("CURRENT_DATE_REF");
      if (override) return override;
    } catch {
      // ignore
    }
  }
  return new Date().toISOString().split("T")[0];
}

export const CURRENT_DATE_REF = new Date().toISOString().split("T")[0];

export function calculateBillDynamicStatus(bill: BillItem): {
  status: "paid" | "overdue" | "due_soon" | "upcoming";
  diffDays: number;
  dynamicLabel: string;
} {
  if (bill.status === "paid") {
    return { status: "paid", diffDays: 0, dynamicLabel: "Paid & Settled" };
  }

  const today = new Date(getReferenceDate());
  const target = new Date(bill.rawDate);
  const diffTime = target.getTime() - today.getTime();
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

  if (diffDays < 0) {
    return {
      status: "overdue",
      diffDays,
      dynamicLabel: `Overdue (Passed by ${Math.abs(diffDays)} ${Math.abs(diffDays) === 1 ? "day" : "days"})`,
    };
  } else if (diffDays <= 7) {
    return {
      status: "due_soon",
      diffDays,
      dynamicLabel: diffDays === 0 ? "Due Today!" : `Due Soon (in ${diffDays} ${diffDays === 1 ? "day" : "days"})`,
    };
  } else {
    return {
      status: "upcoming",
      diffDays,
      dynamicLabel: `Due in ${diffDays} days`,
    };
  }
}

// ==========================================
// 3. INITIAL SEED DATA
// ==========================================

const INITIAL_BUDGETS: BudgetCategory[] = [
  {
    id: "b-housing",
    name: "Housing & Utilities",
    allocated: 3500,
    spent: 3150,
    color: "#00c957",
    bgColor: "bg-[#00c957]/15 text-[#00c957]",
    iconName: "home",
  },
  {
    id: "b-food",
    name: "Food & Groceries",
    allocated: 1800,
    spent: 1420,
    color: "#06b6d4",
    bgColor: "bg-[#06b6d4]/15 text-[#22d3ee]",
    iconName: "food",
  },
  {
    id: "b-transport",
    name: "Transportation & Fuel",
    allocated: 950,
    spent: 720,
    color: "#3b82f6",
    bgColor: "bg-[#3b82f6]/15 text-[#60a5fa]",
    iconName: "transport",
  },
  {
    id: "b-entertainment",
    name: "Entertainment & Subs",
    allocated: 650,
    spent: 590,
    color: "#8b5cf6",
    bgColor: "bg-[#8b5cf6]/15 text-[#a78bfa]",
    iconName: "entertainment",
  },
  {
    id: "b-healthcare",
    name: "Healthcare & Wellness",
    allocated: 600,
    spent: 340,
    color: "#f59e0b",
    bgColor: "bg-[#f59e0b]/15 text-[#fbbf24]",
    iconName: "healthcare",
  },
  {
    id: "b-shopping",
    name: "Shopping & Lifestyle",
    allocated: 1200,
    spent: 1050,
    color: "#ec4899",
    bgColor: "bg-[#ec4899]/15 text-[#f472b6]",
    iconName: "shopping",
  },
  {
    id: "b-education",
    name: "Education & Learning",
    allocated: 500,
    spent: 225,
    color: "#10b981",
    bgColor: "bg-[#10b981]/15 text-[#34d399]",
    iconName: "education",
  },
  {
    id: "b-pets",
    name: "Pets & Veterinary",
    allocated: 400,
    spent: 200,
    color: "#f97316",
    bgColor: "bg-[#f97316]/15 text-[#fb923c]",
    iconName: "pets",
  },
];

const INITIAL_BILLS: BillItem[] = [
  {
    id: "b0",
    name: "Municipal Water & Sanitation Utility",
    category: "Utilities",
    amount: 68.4,
    type: "non-periodic",
    dueDate: "Nov 19, 2026",
    rawDate: "2026-11-19",
    paymentMethod: "Visa Platinum (4242)",
    status: "overdue",
    iconName: "water",
    iconBg: "bg-rose-500/15 text-rose-400",
  },
  {
    id: "b4",
    name: "Dental Cleaning & Examination",
    category: "Healthcare",
    amount: 180.0,
    type: "non-periodic",
    dueDate: "Nov 28, 2026",
    rawDate: "2026-11-28",
    paymentMethod: "Debit Card",
    status: "due_soon",
    iconName: "healthcare",
    iconBg: "bg-amber-500/15 text-amber-400",
  },
  {
    id: "b1",
    name: "Apartment Rent (Skyline Tower #14B)",
    category: "Housing",
    amount: 1850.0,
    type: "periodic",
    period: "month",
    dueDate: "1st of every month",
    rawDate: "2026-12-01",
    paymentMethod: "Chase Checking (••4587)",
    status: "unpaid",
    iconName: "home",
    iconBg: "bg-emerald-500/15 text-emerald-400",
  },
  {
    id: "b2",
    name: "Grid Energy & Renewable Electricity",
    category: "Utilities",
    amount: 145.5,
    type: "periodic",
    period: "month",
    dueDate: "5th of every month",
    rawDate: "2026-12-05",
    paymentMethod: "Debit Card",
    status: "unpaid",
    iconName: "energy",
    iconBg: "bg-emerald-500/15 text-emerald-400",
  },
  {
    id: "b3",
    name: "Netflix & Spotify Media Bundle",
    category: "Entertainment",
    amount: 24.99,
    type: "periodic",
    period: "month",
    dueDate: "12th of every month",
    rawDate: "2026-12-12",
    paymentMethod: "Visa Platinum (4242)",
    status: "unpaid",
    iconName: "entertainment",
    iconBg: "bg-purple-500/15 text-purple-400",
  },
  {
    id: "b5",
    name: "Car Insurance Comprehensive (Geico)",
    category: "Insurance",
    amount: 980.0,
    type: "periodic",
    period: "year",
    dueDate: "Dec 15th every year",
    rawDate: "2026-12-15",
    paymentMethod: "City Bank",
    status: "unpaid",
    iconName: "insurance",
    iconBg: "bg-blue-500/15 text-blue-400",
  },
  {
    id: "b6",
    name: "Plumbing Fixture Maintenance",
    category: "Services",
    amount: 220.0,
    type: "non-periodic",
    dueDate: "Dec 04, 2026",
    rawDate: "2026-12-04",
    paymentMethod: "Cash Reserve",
    status: "unpaid",
    iconName: "maintenance",
    iconBg: "bg-cyan-500/15 text-cyan-400",
  },
  {
    id: "b7",
    name: "Amazon Prime Annual Membership",
    category: "Subscription",
    amount: 139.0,
    type: "periodic",
    period: "year",
    dueDate: "Jan 10th every year",
    rawDate: "2027-01-10",
    paymentMethod: "Visa Platinum (4242)",
    status: "unpaid",
    iconName: "shopping",
    iconBg: "bg-emerald-500/15 text-emerald-400",
  },
];

const INITIAL_LOANS: LoanRecord[] = [
  {
    id: "bnk1",
    type: "bank",
    lenderName: "Home Property Mortgage (Chase)",
    amount: 320000,
    interestPercentage: 4.25,
    dueDate: "Nov 01, 2045",
    alreadyPaidAmount: 98400,
    totalAmount: 418400,
    category: "Real Estate",
    status: "active",
  },
  {
    id: "bnk2",
    type: "bank",
    lenderName: "Tesla Model Y Vehicle Financing (Ally)",
    amount: 45000,
    interestPercentage: 3.8,
    dueDate: "Aug 15, 2028",
    alreadyPaidAmount: 28800,
    totalAmount: 49320,
    category: "Automotive",
    status: "active",
  },
  {
    id: "bnk3",
    type: "bank",
    lenderName: "Commercial Equipment Term Loan",
    amount: 85000,
    interestPercentage: 6.2,
    dueDate: "Dec 10, 2027",
    alreadyPaidAmount: 35000,
    totalAmount: 95540,
    category: "Commercial",
    status: "active",
  },
  {
    id: "bor1",
    type: "borrowing",
    lenderName: "Arthur Pendelton (Private Debt)",
    amount: 30000,
    interestPercentage: 5.0,
    dueDate: "Mar 30, 2027",
    alreadyPaidAmount: 12000,
    totalAmount: 31500,
    category: "Personal Borrowing",
    status: "active",
  },
  {
    id: "bor2",
    type: "borrowing",
    lenderName: "Julian Hayes (Seed Expansion Loan)",
    amount: 15000,
    interestPercentage: 8.0,
    dueDate: "Jun 15, 2027",
    alreadyPaidAmount: 13500,
    totalAmount: 16200,
    category: "Personal Borrowing",
    status: "near_payoff",
  },
  {
    id: "len1",
    type: "lending",
    lenderName: "Marcus Vance (Bridge Financing)",
    amount: 25000,
    interestPercentage: 8.5,
    dueDate: "Dec 20, 2026",
    alreadyPaidAmount: 18000,
    totalAmount: 28500,
    category: "Capital Lending",
    status: "active",
  },
  {
    id: "len2",
    type: "lending",
    lenderName: "Elena Rostova (Consulting Advance)",
    amount: 12000,
    interestPercentage: 7.0,
    dueDate: "Jan 15, 2027",
    alreadyPaidAmount: 10800,
    totalAmount: 13200,
    category: "Capital Lending",
    status: "near_payoff",
  },
  {
    id: "len3",
    type: "lending",
    lenderName: "Apex Logistics Partner Syndicate",
    amount: 50000,
    interestPercentage: 9.0,
    dueDate: "Feb 28, 2027",
    alreadyPaidAmount: 35000,
    totalAmount: 56000,
    category: "Capital Lending",
    status: "active",
  },
];

const INITIAL_GOALS: GoalItem[] = [
  {
    id: "vacation",
    name: "Summer Vacation",
    target: 5000,
    current: 4000,
    color: "#ff4d84",
    targetDate: "Jul 2027",
    iconName: "palmtree",
  },
  {
    id: "gift",
    name: "Anniversary Gift",
    target: 1000,
    current: 900,
    color: "#00c957",
    targetDate: "Dec 2026",
    iconName: "gift",
  },
  {
    id: "car",
    name: "Electric Car Fund",
    target: 35000,
    current: 33250,
    color: "#00b2fe",
    targetDate: "Mar 2027",
    iconName: "car",
  },
  {
    id: "laptop",
    name: "Workstation Upgrade",
    target: 2500,
    current: 2475,
    color: "#ffaa00",
    targetDate: "Next Month",
    iconName: "laptop",
  },
  {
    id: "emergency",
    name: "6-Month Emergency Fund",
    target: 20000,
    current: 14400,
    color: "#8b5cf6",
    targetDate: "Nov 2027",
    iconName: "shieldcheck",
  },
  {
    id: "house",
    name: "Apartment Down Payment",
    target: 80000,
    current: 45600,
    color: "#10b981",
    targetDate: "Aug 2028",
    iconName: "building",
  },
];

const INITIAL_WALLETS: WalletAccount[] = [
  { id: "w-city-bank", name: "City Bank", balance: 221478, type: "bank", iconName: "bank", color: "#00c957", isDefault: true },
  { id: "w-debit-card", name: "Debit Card", balance: 32500, type: "card", iconName: "card", color: "#06b6d4" },
  { id: "w-visa-card", name: "Visa Card", balance: 18245, type: "card", iconName: "card", color: "#3b82f6" },
  { id: "w-cash-reserve", name: "Cash Reserve", balance: 4320, type: "wallet", iconName: "coins", color: "#f59e0b" },
];

const INITIAL_WALLET_TXS: WalletTransaction[] = [
  { id: "tx1", title: "Shopping & Groceries", time: "Today, 2:34 PM", amount: 32.20, desc: "Organic Produce & Beverage Items", category: "Food & Groceries", isExpense: true, txType: "expense", iconName: "shopping" },
  { id: "tx2", title: "Electric Vehicle Charge", time: "Yesterday, 6:15 PM", amount: 18.50, desc: "Supercharger Station North Bay", category: "Transportation & Fuel", isExpense: true, txType: "expense", iconName: "transport" },
  { id: "tx3", title: "Client Retainer Payout", time: "20 Nov, 10:00 AM", amount: 3450.00, desc: "Design & System Architecture Fee", category: "Income", isExpense: false, txType: "income", iconName: "bank" },
];

// ==========================================
// 4. CONTEXT INTERFACE
// ==========================================

interface FinanceDataContextType {
  // Backend Sync Status
  backendConnected: boolean;

  // Wallets
  wallets: WalletAccount[];
  activeWalletId: string;
  setActiveWalletId: (id: string) => void;
  addWallet: (wallet: Omit<WalletAccount, "id">) => void;
  toggleFreezeWallet: (walletId: string) => void;
  depositToWallet: (walletId: string, amount: number, sourceDescription: string) => void;
  transferBetweenWallets: (
    fromWalletId: string,
    toWalletId: string,
    amount: number,
    note?: string
  ) => { ok: boolean; error?: string };
  withdrawFromWallet: (
    walletId: string,
    amount: number,
    title: string,
    description: string,
    budgetId?: string
  ) => { ok: boolean; error?: string };
  payBillFromWallet: (
    billId: string,
    walletId: string
  ) => { ok: boolean; error?: string };
  walletTransactions: WalletTransaction[];
  totalWalletsBalance: number;
  personalLiquidFunds: number;

  // Budgets
  budgets: BudgetCategory[];
  addBudget: (budget: Omit<BudgetCategory, "id">) => void;
  updateBudget: (id: string, updates: Partial<BudgetCategory>) => void;
  deleteBudget: (id: string) => void;
  totalBudgetAllocated: number;
  totalBudgetSpent: number;
  totalBudgetRemaining: number;

  // Bills
  bills: BillItem[];
  addBill: (bill: Omit<BillItem, "id">) => void;
  updateBill: (id: string, updates: Partial<BillItem>) => void;
  deleteBill: (id: string) => void;
  togglePayBill: (id: string) => void;
  totalUpcomingBills: number;
  overdueBillsCount: number;
  dueSoonBillsCount: number;
  periodicBillsTotal: number;

  // Loans
  loans: LoanRecord[];
  addLoan: (loan: Omit<LoanRecord, "id">) => void;
  updateLoan: (id: string, updates: Partial<LoanRecord>) => void;
  deleteLoan: (id: string) => void;
  payLoan: (id: string, paymentAmount: number) => void;
  totalLiabilities: number;
  totalLiabilitiesRemaining: number;
  totalLiabilitiesPaid: number;
  totalBorrowing: number;
  totalLending: number;
  totalBankLoans: number;

  // Goals
  goals: GoalItem[];
  addGoal: (goal: Omit<GoalItem, "id">) => void;
  updateGoal: (id: string, updates: Partial<GoalItem>) => void;
  deleteGoal: (id: string) => void;
  addFundsToGoal: (id: string, amount: number) => void;
  totalGoalsTarget: number;
  totalGoalsCurrent: number;
  totalGoalsProgress: number;
}

const FinanceDataContext = createContext<FinanceDataContextType | null>(null);

const STORAGE_BUDGETS_KEY = "finance_app_budgets_v2";
const STORAGE_BILLS_KEY = "finance_app_bills_v2";
const STORAGE_LOANS_KEY = "finance_app_loans_v2";
const STORAGE_WALLETS_KEY = "finance_app_wallets_v2";
const STORAGE_WALLET_TXS_KEY = "finance_app_wallet_txs_v2";
const STORAGE_GOALS_KEY = "finance_app_goals_v2";

// ==========================================
// 5. PROVIDER IMPLEMENTATION
// ==========================================

export function FinanceDataProvider({ children }: { children: ReactNode }) {
  const { user, accountType, demoSubMode } = useAuth();
  const [backendConnected, setBackendConnected] = useState(false);
  const [budgets, setBudgets] = useState<BudgetCategory[]>(INITIAL_BUDGETS);
  const [bills, setBills] = useState<BillItem[]>(INITIAL_BILLS);
  const [loans, setLoans] = useState<LoanRecord[]>(INITIAL_LOANS);
  const [goals, setGoals] = useState<GoalItem[]>(INITIAL_GOALS);
  const [wallets, setWallets] = useState<WalletAccount[]>(INITIAL_WALLETS);
  const [activeWalletId, setActiveWalletId] = useState<string>("w-city-bank");
  const [walletTransactions, setWalletTransactions] = useState<WalletTransaction[]>(INITIAL_WALLET_TXS);
  const [loadedScope, setLoadedScope] = useState<string | null>(null);

  const canSyncBackend = Boolean(user?.isLoggedIn && accountType !== "demo");
  const storageScope =
    accountType === "demo" ? `demo_${demoSubMode}` : `${accountType}_${user?.email || "local"}`;

  // Hydrate scoped localStorage first, then overlay authenticated Supabase backend data
  useEffect(() => {
    let cancelled = false;
    setLoadedScope(null);

    const readScoped = <T,>(baseKey: string, fallback: T): T => {
      try {
        const raw = localStorage.getItem(`${baseKey}:${storageScope}`);
        if (raw) {
          const parsed = JSON.parse(raw);
          if (Array.isArray(parsed) && parsed.length > 0) return parsed as T;
        }
      } catch {
        // fallback
      }
      return fallback;
    };

    const localBudgets = readScoped(STORAGE_BUDGETS_KEY, INITIAL_BUDGETS);
    const localBills = readScoped(STORAGE_BILLS_KEY, INITIAL_BILLS);
    const localLoans = readScoped(STORAGE_LOANS_KEY, INITIAL_LOANS);
    const localWallets = readScoped(STORAGE_WALLETS_KEY, INITIAL_WALLETS);
    const localTxs = readScoped(STORAGE_WALLET_TXS_KEY, INITIAL_WALLET_TXS);
    const localGoals = readScoped(STORAGE_GOALS_KEY, INITIAL_GOALS);

    setBudgets(localBudgets);
    setBills(localBills);
    setLoans(localLoans);
    setWallets(localWallets);
    setActiveWalletId(localWallets[0]?.id || "w-city-bank");
    setWalletTransactions(localTxs);
    setGoals(localGoals);

    if (!canSyncBackend) {
      setBackendConnected(false);
      setLoadedScope(storageScope);
      return;
    }

    (async () => {
      try {
        const [walletsRes, billsRes, loansRes, goalsRes] = await Promise.all([
          fetch("/api/wallets", { cache: "no-store" }),
          fetch("/api/bills", { cache: "no-store" }),
          fetch("/api/loans", { cache: "no-store" }),
          fetch("/api/goals", { cache: "no-store" }),
        ]);
        if (cancelled) return;

        if (walletsRes.ok) {
          const data = await walletsRes.json();
          if (data?.configured) {
            setBackendConnected(true);
            if (Array.isArray(data.wallets) && data.wallets.length > 0) {
              setWallets(data.wallets);
              setActiveWalletId(data.wallets[0].id);
            }
            if (Array.isArray(data.transactions) && data.transactions.length > 0) {
              setWalletTransactions(data.transactions);
            }
            if (Array.isArray(data.budgets) && data.budgets.length > 0) {
              setBudgets(data.budgets);
            }
          }
        }
        if (billsRes.ok) {
          const bData = await billsRes.json();
          if (Array.isArray(bData?.bills) && bData.bills.length > 0) {
            setBills(bData.bills);
          }
        }
        if (loansRes.ok) {
          const lData = await loansRes.json();
          if (Array.isArray(lData?.loans) && lData.loans.length > 0) {
            setLoans(lData.loans);
          }
        }
        if (goalsRes.ok) {
          const gData = await goalsRes.json();
          if (Array.isArray(gData?.goals) && gData.goals.length > 0) {
            setGoals(gData.goals);
          }
        }
      } catch (e) {
        console.warn("Backend sync fallback to local cache:", e);
      } finally {
        if (!cancelled) {
          setLoadedScope(storageScope);
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [canSyncBackend, storageScope]);

  // Save to scoped localStorage when state changes (only after current scope has hydrated)
  useEffect(() => {
    if (loadedScope !== storageScope) return;
    try {
      localStorage.setItem(`${STORAGE_BUDGETS_KEY}:${storageScope}`, JSON.stringify(budgets));
    } catch {}
  }, [budgets, loadedScope, storageScope]);

  useEffect(() => {
    if (loadedScope !== storageScope) return;
    try {
      localStorage.setItem(`${STORAGE_BILLS_KEY}:${storageScope}`, JSON.stringify(bills));
    } catch {}
  }, [bills, loadedScope, storageScope]);

  useEffect(() => {
    if (loadedScope !== storageScope) return;
    try {
      localStorage.setItem(`${STORAGE_LOANS_KEY}:${storageScope}`, JSON.stringify(loans));
    } catch {}
  }, [loans, loadedScope, storageScope]);

  useEffect(() => {
    if (loadedScope !== storageScope) return;
    try {
      localStorage.setItem(`${STORAGE_WALLETS_KEY}:${storageScope}`, JSON.stringify(wallets));
    } catch {}
  }, [wallets, loadedScope, storageScope]);

  useEffect(() => {
    if (loadedScope !== storageScope) return;
    try {
      localStorage.setItem(`${STORAGE_WALLET_TXS_KEY}:${storageScope}`, JSON.stringify(walletTransactions));
    } catch {}
  }, [walletTransactions, loadedScope, storageScope]);

  useEffect(() => {
    if (loadedScope !== storageScope) return;
    try {
      localStorage.setItem(`${STORAGE_GOALS_KEY}:${storageScope}`, JSON.stringify(goals));
    } catch {}
  }, [goals, loadedScope, storageScope]);

  // ==================== WALLET ACTIONS ====================
  const syncPost = (url: string, payload: Record<string, any>) => {
    if (!canSyncBackend) return;
    fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    }).catch((err) => console.warn(`Background sync failed (${url}):`, err));
  };

  const addWallet = (newWallet: Omit<WalletAccount, "id">) => {
    const id = `w-${Date.now()}`;
    setWallets((prev) => [...prev, { ...newWallet, id, isFrozen: false }]);
    setActiveWalletId(id);

    if (canSyncBackend) {
      fetch("/api/wallets", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newWallet),
      })
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data?.persistedInDb && data.wallet?.id) {
            setWallets((prev) => prev.map((w) => (w.id === id ? data.wallet : w)));
            setActiveWalletId(data.wallet.id);
          }
        })
        .catch(() => {});
    }
  };

  const toggleFreezeWallet = (walletId: string) => {
    const target = wallets.find((w) => w.id === walletId);
    const nextFrozen = !target?.isFrozen;
    setWallets((prev) =>
      prev.map((w) => (w.id === walletId ? { ...w, isFrozen: nextFrozen } : w))
    );
    if (canSyncBackend) {
      fetch("/api/wallets", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ walletId, isFrozen: nextFrozen }),
      }).catch(() => {});
    }
  };

  const depositToWallet = (walletId: string, amount: number, sourceDescription: string) => {
    setWallets((prev) =>
      prev.map((w) => (w.id === walletId ? { ...w, balance: w.balance + amount } : w))
    );

    const targetWallet = wallets.find((w) => w.id === walletId) || wallets[0];
    const newTx: WalletTransaction = {
      id: `tx-${Date.now()}`,
      walletId,
      title: `Deposit to ${targetWallet.name}`,
      time: "Just now",
      amount: amount,
      desc: sourceDescription || "Direct Funds Deposit",
      category: "Deposit",
      isExpense: false,
      txType: "income",
      iconName: targetWallet.iconName || "bank",
    };

    setWalletTransactions((prev) => [newTx, ...prev]);
    syncPost("/api/wallets/deposit", { walletId, amount, sourceDescription });
  };

  const transferBetweenWallets = (
    fromWalletId: string,
    toWalletId: string,
    amount: number,
    note?: string
  ): { ok: boolean; error?: string } => {
    if (fromWalletId === toWalletId) {
      return { ok: false, error: "Please choose two different accounts." };
    }
    if (isNaN(amount) || amount <= 0) {
      return { ok: false, error: "Transfer amount must be greater than 0." };
    }
    const fromW = wallets.find((w) => w.id === fromWalletId);
    const toW = wallets.find((w) => w.id === toWalletId);
    if (!fromW || !toW) {
      return { ok: false, error: "Selected wallet could not be found." };
    }
    if (fromW.isFrozen) {
      return { ok: false, error: `${fromW.name} is currently frozen.` };
    }
    if (fromW.balance < amount) {
      return { ok: false, error: `Insufficient balance in ${fromW.name}.` };
    }

    setWallets((prev) =>
      prev.map((w) => {
        if (w.id === fromWalletId) return { ...w, balance: w.balance - amount };
        if (w.id === toWalletId) return { ...w, balance: w.balance + amount };
        return w;
      })
    );

    const newTx: WalletTransaction = {
      id: `tx-${Date.now()}`,
      walletId: fromWalletId,
      title: `Transfer: ${fromW.name} → ${toW.name}`,
      time: "Just now",
      amount,
      desc: note?.trim() || `Moved funds to ${toW.name}`,
      category: "Transfer",
      isExpense: false,
      txType: "transfer",
      iconName: "sparkles",
    };
    setWalletTransactions((prev) => [newTx, ...prev]);
    syncPost("/api/wallets/transfer", { fromWalletId, toWalletId, amount, note });
    return { ok: true };
  };

  const withdrawFromWallet = (
    walletId: string,
    amount: number,
    title: string,
    description: string,
    budgetId?: string
  ): { ok: boolean; error?: string } => {
    if (isNaN(amount) || amount <= 0) {
      return { ok: false, error: "Withdrawal amount must be greater than 0." };
    }
    const sourceW = wallets.find((w) => w.id === walletId);
    if (!sourceW) {
      return { ok: false, error: "Source wallet not found." };
    }
    if (sourceW.isFrozen) {
      return { ok: false, error: `${sourceW.name} is currently frozen.` };
    }
    if (sourceW.balance < amount) {
      return { ok: false, error: `Insufficient balance in ${sourceW.name}.` };
    }

    const matchedBudget = budgetId ? budgets.find((b) => b.id === budgetId) : undefined;
    const resolvedCategory = matchedBudget?.name || "Withdrawal";

    // 1. Deduct from wallet
    setWallets((prev) =>
      prev.map((w) => (w.id === walletId ? { ...w, balance: w.balance - amount } : w))
    );

    // 2. Connect expense to matched Budget category
    if (matchedBudget) {
      setBudgets((prev) =>
        prev.map((b) => (b.id === matchedBudget.id ? { ...b, spent: b.spent + amount } : b))
      );
    }

    // 3. Log in Recent Transactions
    const newTx: WalletTransaction = {
      id: `tx-${Date.now()}`,
      walletId,
      budgetId: matchedBudget?.id,
      title: title.trim() || resolvedCategory,
      time: "Just now",
      amount,
      desc: description.trim() || `${resolvedCategory} • Paid from ${sourceW.name}`,
      category: resolvedCategory,
      isExpense: true,
      txType: "expense",
      iconName: matchedBudget?.iconName || "shopping",
    };
    setWalletTransactions((prev) => [newTx, ...prev]);

    syncPost("/api/wallets/withdraw", {
      walletId,
      amount,
      title: newTx.title,
      description: newTx.desc,
      budgetId: matchedBudget?.id,
      category: resolvedCategory,
    });

    return { ok: true };
  };

  const payBillFromWallet = (billId: string, walletId: string): { ok: boolean; error?: string } => {
    const bill = bills.find((b) => b.id === billId);
    const wallet = wallets.find((w) => w.id === walletId);
    if (!bill || !wallet) {
      return { ok: false, error: "Bill or wallet not found." };
    }
    if (wallet.isFrozen) {
      return { ok: false, error: `${wallet.name} is currently frozen.` };
    }
    if (wallet.balance < bill.amount) {
      return { ok: false, error: `Insufficient funds in ${wallet.name}.` };
    }

    // 1. Deduct wallet
    setWallets((prev) =>
      prev.map((w) => (w.id === walletId ? { ...w, balance: w.balance - bill.amount } : w))
    );

    // 2. Mark bill paid
    setBills((prev) => prev.map((b) => (b.id === billId ? { ...b, status: "paid" } : b)));

    // 3. Auto-match and update Budget spent
    const catLower = bill.category.toLowerCase();
    const matchedBudget = budgets.find((b) => {
      const bLower = b.name.toLowerCase();
      return (
        bLower === catLower ||
        bLower.includes(catLower) ||
        (catLower === "utilities" && bLower.includes("housing"))
      );
    });

    if (matchedBudget) {
      setBudgets((prev) =>
        prev.map((b) => (b.id === matchedBudget.id ? { ...b, spent: b.spent + bill.amount } : b))
      );
    }

    // 4. Add to Recent Transactions
    const newTx: WalletTransaction = {
      id: `tx-${Date.now()}`,
      walletId,
      budgetId: matchedBudget?.id,
      title: `Bill Paid: ${bill.name}`,
      time: "Just now",
      amount: bill.amount,
      desc: `${matchedBudget?.name || bill.category} • Paid via ${wallet.name}`,
      category: matchedBudget?.name || bill.category,
      isExpense: true,
      txType: "expense",
      iconName: bill.iconName || "bill",
    };
    setWalletTransactions((prev) => [newTx, ...prev]);

    syncPost("/api/wallets/pay-bill", {
      billId,
      walletId,
      billName: bill.name,
      billCategory: bill.category,
      amount: bill.amount,
    });

    return { ok: true };
  };

  const totalWalletsBalance = wallets.reduce((acc, w) => acc + (w.balance || 0), 0);
  const personalLiquidFunds = wallets
    .filter((w) => w.type === "card" || w.type === "wallet")
    .reduce((acc, w) => acc + (w.balance || 0), 0);

  const syncEntityRequest = async (
    url: string,
    method: "POST" | "PATCH" | "DELETE",
    payload?: Record<string, any>
  ) => {
    if (!canSyncBackend) return null;
    try {
      const res = await fetch(url, {
        method,
        ...(payload ? { headers: { "Content-Type": "application/json" }, body: JSON.stringify(payload) } : {}),
      });
      return res.ok ? await res.json() : null;
    } catch {
      return null;
    }
  };

  // ==================== BUDGET ACTIONS ====================
  const addBudget = (newBudget: Omit<BudgetCategory, "id">) => {
    const id = `b-${Date.now()}`;
    setBudgets((prev) => [{ ...newBudget, id }, ...prev]);
    syncEntityRequest("/api/budgets", "POST", newBudget).then((data) => {
      if (data?.persistedInDb && data.budget?.id) {
        setBudgets((prev) => prev.map((b) => (b.id === id ? { ...b, id: data.budget.id } : b)));
      }
    });
  };

  const updateBudget = (id: string, updates: Partial<BudgetCategory>) => {
    setBudgets((prev) => prev.map((b) => (b.id === id ? { ...b, ...updates } : b)));
    syncEntityRequest("/api/budgets", "PATCH", { id, ...updates });
  };

  const deleteBudget = (id: string) => {
    setBudgets((prev) => prev.filter((b) => b.id !== id));
    syncEntityRequest(`/api/budgets?id=${encodeURIComponent(id)}`, "DELETE");
  };

  const totalBudgetAllocated = budgets.reduce((acc, b) => acc + (b.allocated || 0), 0);
  const totalBudgetSpent = budgets.reduce((acc, b) => acc + (b.spent || 0), 0);
  const totalBudgetRemaining = Math.max(0, totalBudgetAllocated - totalBudgetSpent);

  // ==================== BILL ACTIONS ====================
  const addBill = (newBill: Omit<BillItem, "id">) => {
    const id = `bill-${Date.now()}`;
    setBills((prev) => [{ ...newBill, id }, ...prev]);
    syncEntityRequest("/api/bills", "POST", newBill).then((data) => {
      if (data?.persistedInDb && data.bill?.id) {
        setBills((prev) => prev.map((b) => (b.id === id ? data.bill : b)));
      }
    });
  };

  const updateBill = (id: string, updates: Partial<BillItem>) => {
    setBills((prev) => prev.map((b) => (b.id === id ? { ...b, ...updates } : b)));
    syncEntityRequest("/api/bills", "PATCH", { id, ...updates });
  };

  const deleteBill = (id: string) => {
    setBills((prev) => prev.filter((b) => b.id !== id));
    syncEntityRequest(`/api/bills?id=${encodeURIComponent(id)}`, "DELETE");
  };

  const togglePayBill = (id: string) => {
    const target = bills.find((b) => b.id === id);
    const nextStatus = target?.status === "paid" ? "unpaid" : "paid";
    setBills((prev) =>
      prev.map((b) => (b.id === id ? { ...b, status: nextStatus } : b))
    );
    syncEntityRequest("/api/bills", "PATCH", { id, status: nextStatus });
  };

  const totalUpcomingBills = bills
    .filter((b) => b.status !== "paid")
    .reduce((sum, b) => sum + (b.amount || 0), 0);

  const overdueBillsCount = bills.filter((b) => {
    const calc = calculateBillDynamicStatus(b);
    return calc.status === "overdue";
  }).length;

  const dueSoonBillsCount = bills.filter((b) => {
    const calc = calculateBillDynamicStatus(b);
    return calc.status === "due_soon";
  }).length;

  const periodicBillsTotal = bills
    .filter((b) => b.type === "periodic" && b.status !== "paid")
    .reduce((sum, b) => sum + (b.amount || 0), 0);

  // ==================== LOAN ACTIONS ====================
  const addLoan = (newLoan: Omit<LoanRecord, "id">) => {
    const id = `loan-${Date.now()}`;
    setLoans((prev) => [{ ...newLoan, id }, ...prev]);
    syncEntityRequest("/api/loans", "POST", newLoan).then((data) => {
      if (data?.persistedInDb && data.loan?.id) {
        setLoans((prev) => prev.map((l) => (l.id === id ? data.loan : l)));
      }
    });
  };

  const updateLoan = (id: string, updates: Partial<LoanRecord>) => {
    setLoans((prev) => prev.map((l) => (l.id === id ? { ...l, ...updates } : l)));
    syncEntityRequest("/api/loans", "PATCH", { id, ...updates });
  };

  const deleteLoan = (id: string) => {
    setLoans((prev) => prev.filter((l) => l.id !== id));
    syncEntityRequest(`/api/loans?id=${encodeURIComponent(id)}`, "DELETE");
  };

  const payLoan = (id: string, paymentAmount: number) => {
    setLoans((prev) =>
      prev.map((l) => {
        if (l.id !== id) return l;
        const newPaid = l.alreadyPaidAmount + paymentAmount;
        const isNearOrCompleted = newPaid >= l.totalAmount;
        return {
          ...l,
          alreadyPaidAmount: Math.min(newPaid, l.totalAmount),
          status: isNearOrCompleted ? "completed" : l.status,
        };
      })
    );
    syncEntityRequest("/api/loans", "PATCH", { id, paymentAmount });
  };

  const liabilityLoans = loans.filter((r) => r.type === "bank" || r.type === "loan" || r.type === "borrowing");
  const totalLiabilities = liabilityLoans.reduce((sum, r) => sum + (r.amount || 0), 0);
  const totalLiabilitiesPaid = liabilityLoans.reduce((sum, r) => sum + (r.alreadyPaidAmount || 0), 0);
  const totalLiabilitiesRemaining = liabilityLoans.reduce(
    (sum, r) => sum + Math.max(0, (r.totalAmount || 0) - (r.alreadyPaidAmount || 0)),
    0
  );

  const totalBorrowing = loans
    .filter((r) => r.type === "borrowing")
    .reduce((sum, r) => sum + (r.amount || 0), 0);

  const totalLending = loans
    .filter((r) => r.type === "lending")
    .reduce((sum, r) => sum + (r.amount || 0), 0);

  const totalBankLoans = loans
    .filter((r) => r.type === "bank" || r.type === "loan")
    .reduce((sum, r) => sum + (r.amount || 0), 0);

  // ==================== GOAL ACTIONS ====================
  const addGoal = (newGoal: Omit<GoalItem, "id">) => {
    const id = `goal-${Date.now()}`;
    setGoals((prev) => [{ ...newGoal, id }, ...prev]);
    syncEntityRequest("/api/goals", "POST", newGoal).then((data) => {
      if (data?.persistedInDb && data.goal?.id) {
        setGoals((prev) => prev.map((g) => (g.id === id ? data.goal : g)));
      }
    });
  };

  const updateGoal = (id: string, updates: Partial<GoalItem>) => {
    setGoals((prev) => prev.map((g) => (g.id === id ? { ...g, ...updates } : g)));
    syncEntityRequest("/api/goals", "PATCH", { id, ...updates });
  };

  const deleteGoal = (id: string) => {
    setGoals((prev) => prev.filter((g) => g.id !== id));
    syncEntityRequest(`/api/goals?id=${encodeURIComponent(id)}`, "DELETE");
  };

  const addFundsToGoal = (id: string, amount: number) => {
    setGoals((prev) =>
      prev.map((g) => {
        if (g.id !== id) return g;
        const newCurrent = g.current + amount;
        return {
          ...g,
          current: Math.min(newCurrent, g.target),
        };
      })
    );
    syncEntityRequest("/api/goals", "PATCH", { id, addAmount: amount });
  };

  const totalGoalsTarget = goals.reduce((sum, g) => sum + (g.target || 0), 0);
  const totalGoalsCurrent = goals.reduce((sum, g) => sum + (g.current || 0), 0);
  const totalGoalsProgress = totalGoalsTarget > 0 ? Math.round((totalGoalsCurrent / totalGoalsTarget) * 100) : 0;

  return (
    <FinanceDataContext.Provider
      value={{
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
        addBudget,
        updateBudget,
        deleteBudget,
        totalBudgetAllocated,
        totalBudgetSpent,
        totalBudgetRemaining,

        bills,
        addBill,
        updateBill,
        deleteBill,
        togglePayBill,
        totalUpcomingBills,
        overdueBillsCount,
        dueSoonBillsCount,
        periodicBillsTotal,

        loans,
        addLoan,
        updateLoan,
        deleteLoan,
        payLoan,
        totalLiabilities,
        totalLiabilitiesRemaining,
        totalLiabilitiesPaid,
        totalBorrowing,
        totalLending,
        totalBankLoans,

        goals,
        addGoal,
        updateGoal,
        deleteGoal,
        addFundsToGoal,
        totalGoalsTarget,
        totalGoalsCurrent,
        totalGoalsProgress,
      }}
    >
      {children}
    </FinanceDataContext.Provider>
  );
}

export function useFinanceData() {
  const context = useContext(FinanceDataContext);
  if (!context) {
    throw new Error("useFinanceData must be used within a FinanceDataProvider");
  }
  return context;
}
