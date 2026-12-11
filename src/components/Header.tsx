"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCurrency } from "@/context/CurrencyContext";
import { useAuth } from "@/context/AuthContext";
import { useFinanceData, calculateBillDynamicStatus } from "@/context/FinanceDataContext";
import {
  Search,
  Moon,
  Sun,
  Bell,
  X,
  ChevronDown,
  Sparkles,
  Command,
  LayoutDashboard,
  CreditCard,
  Receipt,
  Landmark,
  PieChart,
  Goal,
  BarChart3,
  User,
  Share2,
  HelpCircle,
  Settings,
  PlusCircle,
  Coins,
  Users,
  LogOut,
} from "lucide-react";

interface SearchItem {
  id: string;
  title: string;
  description: string;
  category: "Page" | "Action" | "Record";
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  badge?: string;
}

const searchDatabase: SearchItem[] = [
  { id: "nav-dashboard", title: "Dashboard", description: "Financial overview, balance spline, weekly expenses", category: "Page", href: "/dashboard", icon: LayoutDashboard, badge: "Home" },
  { id: "nav-wallets", title: "Wallets & Cards", description: "Multi-currency balances, cards, fund transfers", category: "Page", href: "/wallets", icon: CreditCard, badge: "Wallets" },
  { id: "nav-bills", title: "Upcoming Bills", description: "Periodic and one-time bill commitments, due dates", category: "Page", href: "/bills", icon: Receipt, badge: "Bills" },
  { id: "nav-loans", title: "Loans & Lending", description: "Institutional loans, private debt, capital lending", category: "Page", href: "/loans", icon: Landmark, badge: "Loans" },
  { id: "nav-budgets", title: "Budgets", description: "Monthly allocations, category spending caps", category: "Page", href: "/budgets", icon: PieChart, badge: "Planning" },
  { id: "nav-goals", title: "Goals & Targets", description: "Savings targets, milestone progression", category: "Page", href: "/goals", icon: Goal, badge: "Goals" },
  { id: "nav-analytics", title: "Analytics & Reports", description: "Cash flow, expense distributions, financial metrics", category: "Page", href: "/analytics", icon: BarChart3, badge: "Insights" },
  { id: "nav-profile", title: "Profile & Account", description: "Personal details, credentials, security", category: "Page", href: "/profile", icon: User, badge: "User" },
  { id: "nav-referrals", title: "Referrals & Rewards", description: "Invite affiliates, partner rewards and earnings", category: "Page", href: "/referrals", icon: Share2, badge: "Rewards" },
  { id: "nav-support", title: "Help & Support", description: "Help desk, FAQ, customer assistance", category: "Page", href: "/support", icon: HelpCircle, badge: "Help" },
  { id: "nav-settings", title: "System Settings", description: "Preferences, display configs, notifications", category: "Page", href: "/settings", icon: Settings, badge: "Settings" },
  { id: "act-add-bill", title: "Add New Bill Commitment", description: "Schedule a periodic (monthly/yearly) or one-time bill", category: "Action", href: "/bills", icon: PlusCircle, badge: "Bills Action" },
  { id: "act-add-loan", title: "Add Loan / Lending / Borrowing", description: "Register commercial loan, personal borrowing or lending", category: "Action", href: "/loans", icon: PlusCircle, badge: "Loans Action" },
];

export default function Header() {
  const router = useRouter();
  const { currencySymbol } = useCurrency();
  const { user, accountType, demoSubMode, switchAccountType, logout } = useAuth();
  const { bills, loans, wallets, budgets, goals } = useFinanceData();
  const [isModeMenuOpen, setIsModeMenuOpen] = useState(false);
  const [isNotifOpen, setIsNotifOpen] = useState(false);
  const modeMenuRef = useRef<HTMLDivElement>(null);
  const notifRef = useRef<HTMLDivElement>(null);

  // Scroll state
  const [isScrolled, setIsScrolled] = useState(false);

  // Close mode & notification menus on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (modeMenuRef.current && !modeMenuRef.current.contains(e.target as Node)) {
        setIsModeMenuOpen(false);
      }
      if (notifRef.current && !notifRef.current.contains(e.target as Node)) {
        setIsNotifOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Dynamic theme state
  const [theme, setTheme] = useState<"dark" | "light">("dark");

  // Search state
  const [searchQuery, setSearchQuery] = useState("");
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [selectedIndex, setSelectedIndex] = useState(0);

  const searchContainerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Initialize theme from localStorage
  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem("theme");
      if (savedTheme === "light") {
        setTheme("light");
        document.documentElement.classList.remove("dark");
        document.documentElement.classList.add("light");
      } else {
        setTheme("dark");
        document.documentElement.classList.add("dark");
        document.documentElement.classList.remove("light");
      }
    } catch {}
  }, []);

  // Listen for scroll events
  useEffect(() => {
    const handleScroll = () => {
      const scrollPos = window.scrollY || document.documentElement.scrollTop || 0;
      setIsScrolled(scrollPos > 8);
    };
    handleScroll();
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Listen for Cmd+K / Ctrl+K keyboard shortcut and Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === "k") {
        e.preventDefault();
        setIsSearchOpen(true);
        searchInputRef.current?.focus();
      } else if (e.key === "Escape") {
        setIsSearchOpen(false);
        searchInputRef.current?.blur();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, []);

  // Close search on outside click
  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        searchContainerRef.current &&
        !searchContainerRef.current.contains(e.target as Node)
      ) {
        setIsSearchOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  // Toggle Theme
  const toggleTheme = () => {
    const nextTheme = theme === "dark" ? "light" : "dark";
    setTheme(nextTheme);

    if (nextTheme === "light") {
      document.documentElement.classList.remove("dark");
      document.documentElement.classList.add("light");
      try {
        localStorage.setItem("theme", "light");
      } catch {}
    } else {
      document.documentElement.classList.add("dark");
      document.documentElement.classList.remove("light");
      try {
        localStorage.setItem("theme", "dark");
      } catch {}
    }
  };

  // Dynamic search database combining static nav shortcuts + live workspace records
  const liveRecordItems: SearchItem[] = [
    ...wallets.map((w) => ({
      id: `live-w-${w.id}`,
      title: w.name,
      description: `${w.type.toUpperCase()} • Balance ${currencySymbol}${w.balance.toLocaleString()}`,
      category: "Record" as const,
      href: "/wallets",
      icon: CreditCard,
      badge: `${currencySymbol}${w.balance.toLocaleString()}`,
    })),
    ...bills.map((b) => ({
      id: `live-b-${b.id}`,
      title: `${b.name} (${currencySymbol}${b.amount.toLocaleString()})`,
      description: `${b.category} • Due ${b.dueDate}`,
      category: "Record" as const,
      href: "/bills",
      icon: Receipt,
      badge: b.status === "paid" ? "Paid" : "Bill",
    })),
    ...loans.map((l) => ({
      id: `live-l-${l.id}`,
      title: l.loanType || l.lenderName || "Loan Record",
      description: `${l.type} • ${currencySymbol}${l.amount.toLocaleString()} @ ${l.interestPercentage}% APR`,
      category: "Record" as const,
      href: "/loans",
      icon: Landmark,
      badge: `${currencySymbol}${l.amount.toLocaleString()}`,
    })),
    ...budgets.map((b) => ({
      id: `live-bg-${b.id}`,
      title: b.name,
      description: `Budget ${currencySymbol}${b.spent.toLocaleString()} / ${currencySymbol}${b.allocated.toLocaleString()}`,
      category: "Record" as const,
      href: "/budgets",
      icon: PieChart,
      badge: "Budget",
    })),
    ...goals.map((g) => ({
      id: `live-g-${g.id}`,
      title: g.name,
      description: `Goal ${currencySymbol}${g.current.toLocaleString()} / ${currencySymbol}${g.target.toLocaleString()}`,
      category: "Record" as const,
      href: "/goals",
      icon: Goal,
      badge: "Goal",
    })),
  ];

  const dynamicSearchDatabase: SearchItem[] = [...searchDatabase, ...liveRecordItems];

  const alertBills = bills
    .map((b) => ({ bill: b, calc: calculateBillDynamicStatus(b) }))
    .filter(({ bill, calc }) => bill.status !== "paid" && (calc.status === "overdue" || calc.status === "due_soon"));

  // Filter search results
  const filteredItems = searchQuery.trim()
    ? dynamicSearchDatabase.filter((item) => {
        const query = searchQuery.toLowerCase();
        return (
          item.title.toLowerCase().includes(query) ||
          item.description.toLowerCase().includes(query) ||
          item.category.toLowerCase().includes(query) ||
          (item.badge && item.badge.toLowerCase().includes(query))
        );
      })
    : dynamicSearchDatabase.slice(0, 6);

  // Handle keyboard selection within search dropdown
  const handleSearchKeyDown = (e: React.KeyboardEvent) => {
    if (!isSearchOpen || filteredItems.length === 0) return;
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((prev) => (prev + 1) % filteredItems.length);
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((prev) => (prev - 1 + filteredItems.length) % filteredItems.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      const selected = filteredItems[selectedIndex];
      if (selected) {
        handleNavigate(selected.href);
      }
    }
  };

  const handleNavigate = (href: string) => {
    setIsSearchOpen(false);
    setSearchQuery("");
    router.push(href);
  };

  return (
    <header
      className={`sticky top-0 z-40 w-full transition-all duration-300 ease-in-out ${
        isScrolled ? "shadow-sm bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/80" : "bg-transparent"
      }`}
    >
      <div className="w-full px-4 sm:px-6 lg:px-8">
        <div className="flex h-[88px] items-center justify-between gap-4">
          {/* Left: Search */}
          <div ref={searchContainerRef} className="flex-1 max-w-xl relative">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#00c957] pointer-events-none" aria-hidden="true" />
            <input
              ref={searchInputRef}
              type="text"
              placeholder="Search pages, bills, loans, actions… (⌘K)"
              value={searchQuery}
              onFocus={() => { setIsSearchOpen(true); setSelectedIndex(0); }}
              onChange={(e) => { setSearchQuery(e.target.value); setIsSearchOpen(true); setSelectedIndex(0); }}
              onKeyDown={handleSearchKeyDown}
              className="w-full pl-10 pr-16 rounded-full h-10 text-sm font-ui
                bg-background text-foreground
                placeholder:text-muted-foreground
                border border-border
                focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#00c957] focus-visible:ring-offset-2 focus-visible:ring-offset-background
                transition-all duration-150 shadow-sm"
            />

            {/* Clear or ⌘K hint */}
            <div className="absolute right-3 top-1/2 -translate-y-1/2 flex items-center gap-1.5">
              {searchQuery ? (
                <button
                  type="button"
                  onClick={() => setSearchQuery("")}
                  className="p-1.5 rounded-full text-muted-foreground hover:text-foreground hover:bg-muted transition-colors"
                  aria-label="Clear search"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              ) : (
                <kbd className="hidden sm:inline-flex items-center gap-0.5 px-2 py-0.5 rounded text-[10px] font-mono
                  bg-muted text-muted-foreground border border-border">
                  <Command className="h-3 w-3" />K
                </kbd>
              )}
            </div>

            {/* Interactive Search Results Dropdown */}
            {isSearchOpen && (
              <div className="absolute top-full left-0 right-0 mt-2 bg-card border border-border rounded-2xl shadow-2xl overflow-hidden z-50 animate-in fade-in-0 zoom-in-95 duration-150">
                <div className="px-3 py-2 border-b border-border flex items-center justify-between text-xs font-medium text-muted-foreground">
                  <span className="flex items-center gap-1.5 text-foreground">
                    <Sparkles className="h-3.5 w-3.5 text-[#00c957]" aria-hidden="true" />
                    {searchQuery.trim() ? "Search Results" : "Quick Jump & Suggestions"}
                  </span>
                  <span className="text-[10px] text-muted-foreground">
                    {filteredItems.length} result{filteredItems.length === 1 ? "" : "s"}
                  </span>
                </div>

                <div className="max-h-[340px] overflow-y-auto p-1.5 space-y-0.5">
                  {filteredItems.length === 0 ? (
                    <div className="px-4 py-6 text-center text-xs text-muted-foreground">
                      No results for &ldquo;<span className="text-foreground">{searchQuery}</span>&rdquo;.
                    </div>
                  ) : (
                    <>
                      {filteredItems.map((item, idx) => {
                        const Icon = item.icon;
                        const isSelected = idx === selectedIndex;
                        return (
                          <div
                            key={item.id}
                            onClick={() => handleNavigate(item.href)}
                            onMouseEnter={() => setSelectedIndex(idx)}
                            className={`flex items-center justify-between px-3 py-2 rounded-lg cursor-pointer transition-all ${
                              isSelected
                                ? "bg-[#00c957]/15 text-[#00c957] border border-[#00c957]/30"
                                : "hover:bg-muted text-muted-foreground hover:text-foreground"
                            }`}
                          >
                            <div className="flex items-center gap-3 min-w-0">
                              <div className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg transition-colors ${
                                isSelected
                                  ? "bg-[#00c957] text-white"
                                  : "bg-muted text-[#00c957]"
                              }`}>
                                <Icon className="h-4 w-4 stroke-[2.2]" aria-hidden="true" />
                              </div>
                              <div className="min-w-0">
                                <div className="text-sm font-medium truncate text-foreground flex items-center gap-2">
                                  <span>{item.title}</span>
                                  {item.badge && (
                                    <span className="px-1.5 py-0.2 rounded-full text-[10px] font-medium
                                      bg-muted text-muted-foreground border border-border">
                                      {item.badge}
                                    </span>
                                  )}
                                </div>
                                <div className="text-[11px] text-muted-foreground truncate">{item.description}</div>
                              </div>
                            </div>
                            <div className="flex items-center gap-1 text-[11px] font-medium text-[#00c957] shrink-0 pl-2">
                              <span>Open</span>
                              <ChevronDown className="h-3.5 w-3.5 rotate-90" aria-hidden="true" />
                            </div>
                          </div>
                        );
                      })}
                    </>
                  )}
                </div>

                <div className="px-2 py-2 bg-muted/50 border-t border-border flex items-center justify-between text-[10px] text-muted-foreground">
                  <div className="flex items-center gap-3">
                    <span>↑↓ Navigate</span>
                    <span>↵ Select</span>
                    <span>Esc Close</span>
                  </div>
                  <span className="text-[#00c957] font-medium">Quick Navigation</span>
                </div>
              </div>
            )}
          </div>

          {/* Right: Actions */}
          <div className="flex items-center gap-2 lg:gap-3">
            {/* Workspace Mode Dropdown */}
            <div className="relative hidden lg:block" ref={modeMenuRef}>
              <button
                type="button"
                onClick={() => setIsModeMenuOpen(!isModeMenuOpen)}
                className="flex items-center gap-2 px-3 py-1.5 rounded-full
                  bg-card text-foreground
                  border border-border
                  hover:border-primary/50
                  hover:bg-accent/5
                  text-xs font-medium cursor-pointer transition-all duration-150"
                title="Switch Workspace Mode"
                aria-expanded={isModeMenuOpen}
                aria-haspopup="menu"
              >
                {accountType === "demo" ? (
                  <>
                    <Sparkles className="h-3.5 w-3.5 text-cyan-400" aria-hidden="true" />
                    <span className="text-cyan-400 font-semibold">Live Demo</span>
                    <span className="text-[10px] text-muted-foreground font-normal">
                      ({demoSubMode === "group_family" ? "Group" : "Solo"})
                    </span>
                  </>
                ) : accountType === "group_family" ? (
                  <>
                    <Users className="h-3.5 w-3.5 text-purple-400" aria-hidden="true" />
                    <span className="text-purple-400 font-semibold">Group · Family</span>
                  </>
                ) : (
                  <>
                    <User className="h-3.5 w-3.5 text-[#00c957]" aria-hidden="true" />
                    <span className="text-[#00c957] font-semibold">Individual</span>
                  </>
                )}
                <ChevronDown className="h-3 w-3 text-muted-foreground transition-transform duration-150 rotate-0" aria-hidden="true" />
              </button>

              {isModeMenuOpen && (
                <div className="absolute right-0 top-full mt-1.5 w-56
                  bg-card border border-border
                  rounded-xl shadow-lg p-1.5 z-50 animate-in fade-in-0 zoom-in-95 duration-150">
                  <div className="px-3 py-1.5 text-[10px] uppercase font-semibold text-muted-foreground tracking-wider flex items-center justify-between">
                    <span>Workspace Mode</span>
                    {user?.isLoggedIn && (
                      <span className="text-[10px] text-[#00c957] font-mono lowercase truncate max-w-[120px]">
                        {user.email}
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => { switchAccountType("group_family"); setIsModeMenuOpen(false); }}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer text-left
                      ${accountType === "group_family"
                        ? "bg-purple-500/20 text-purple-400 font-bold"
                        : "hover:bg-muted text-foreground"}`}
                  >
                    <Users className="h-4 w-4 text-purple-400" aria-hidden="true" />
                    <div className="flex-1 min-w-0">
                      <div>Multiple Users (Family)</div>
                      <div className="text-[10px] text-muted-foreground font-normal">Shared household finances</div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => { switchAccountType("individual"); setIsModeMenuOpen(false); }}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer text-left
                      ${accountType === "individual"
                        ? "bg-[#00c957]/20 text-[#00c957] font-bold"
                        : "hover:bg-muted text-foreground"}`}
                  >
                    <User className="h-4 w-4 text-[#00c957]" aria-hidden="true" />
                    <div className="flex-1 min-w-0">
                      <div>Individual Portfolio</div>
                      <div className="text-[10px] text-muted-foreground font-normal">Solo finances & liquid wallets</div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => { switchAccountType("demo"); setIsModeMenuOpen(false); }}
                    className={`w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer text-left
                      ${accountType === "demo"
                        ? "bg-cyan-500/20 text-cyan-400 font-bold"
                        : "hover:bg-muted text-foreground"}`}
                  >
                    <Sparkles className="h-4 w-4 text-cyan-400" aria-hidden="true" />
                    <div className="flex-1 min-w-0">
                      <div>Live Interactive Demo</div>
                      <div className="text-[10px] text-muted-foreground font-normal">Sandbox with preloaded data</div>
                    </div>
                  </button>

                  <div className="my-1 border-t border-border" />

                  <button
                    type="button"
                    onClick={async () => { setIsModeMenuOpen(false); await logout(); router.push("/"); }}
                    className="w-full flex items-center gap-2.5 px-3 py-2 rounded-lg text-xs font-medium text-rose-400 hover:bg-rose-500/10 transition-colors cursor-pointer text-left"
                  >
                    <LogOut className="h-4 w-4" aria-hidden="true" />
                    <span>Sign Out & Return to Login</span>
                  </button>
                </div>
              )}
            </div>

            {/* Dynamic Theme Toggle */}
            <button
              type="button"
              onClick={toggleTheme}
              aria-label={theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
              title={theme === "dark" ? "Switch to Light Mode" : "Switch to Dark Mode"}
              className="inline-flex h-9 w-9 items-center justify-center rounded-full transition-all cursor-pointer hover:scale-105 bg-card text-foreground border border-border hover:border-primary/50 shadow-sm"
            >
              {theme === "dark" ? (
                <Moon className="h-4 w-4 text-white transition-transform duration-300 rotate-0 hover:-rotate-12" aria-hidden="true" />
              ) : (
                <Sun className="h-4 w-4 text-amber-500 fill-amber-500/20 transition-transform duration-300 rotate-0 hover:rotate-45" aria-hidden="true" />
              )}
            </button>

            {/* Notification Bell */}
            <div className="relative" ref={notifRef}>
              <button
                type="button"
                onClick={() => setIsNotifOpen((prev) => !prev)}
                aria-label="Notifications"
                aria-expanded={isNotifOpen}
                className="inline-flex h-9 w-9 items-center justify-center rounded-full relative transition-all cursor-pointer bg-card text-foreground border border-border hover:border-primary/50 hover:bg-accent/5 shadow-sm"
              >
                <Bell className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
                {alertBills.length > 0 && (
                  <div className="rounded-full bg-red-500 text-white absolute -top-1 -right-1 h-5 w-5 flex items-center justify-center p-0 text-xs font-semibold shadow">
                    {alertBills.length}
                  </div>
                )}
              </button>

              {isNotifOpen && (
                <div className="absolute right-0 top-full mt-1.5 w-72 bg-card border border-border rounded-xl shadow-lg p-2 z-50 animate-in fade-in-0 zoom-in-95 duration-150">
                  <div className="px-2.5 py-1.5 border-b border-border flex items-center justify-between">
                    <span className="text-xs font-semibold text-foreground">Bill Reminders</span>
                    <Link
                      href="/bills"
                      onClick={() => setIsNotifOpen(false)}
                      className="text-[11px] font-medium text-[#00c957] hover:underline"
                    >
                      View Bills
                    </Link>
                  </div>
                  <div className="max-h-64 overflow-y-auto py-1 space-y-1">
                    {alertBills.length === 0 ? (
                      <div className="px-3 py-4 text-center text-xs text-muted-foreground">
                        All upcoming bills are up to date.
                      </div>
                    ) : (
                      alertBills.map(({ bill, calc }) => (
                        <Link
                          key={bill.id}
                          href="/bills"
                          onClick={() => setIsNotifOpen(false)}
                          className="block px-2.5 py-2 rounded-lg hover:bg-muted transition-colors"
                        >
                          <div className="flex items-center justify-between gap-2 text-xs font-semibold text-foreground">
                            <span className="truncate">{bill.name}</span>
                            <span className={calc.status === "overdue" ? "text-rose-400" : "text-amber-400"}>
                              {currencySymbol}{bill.amount.toLocaleString()}
                            </span>
                          </div>
                          <div className="text-[11px] text-muted-foreground mt-0.5">{calc.dynamicLabel}</div>
                        </Link>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Profile Avatar */}
            <Link
              href="/profile"
              title="Open Profile & Accounts"
              className="h-10 w-10 rounded-full overflow-hidden border border-border shadow cursor-pointer hover:ring-2 hover:ring-primary transition-all ml-1 shrink-0"
            >
              <img src="/11.jpg" alt="User Profile" className="aspect-square h-full w-full object-cover" />
            </Link>
          </div>
        </div>
      </div>
      </header>
    );
  }