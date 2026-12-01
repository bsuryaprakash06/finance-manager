"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  TrendingUp,
  House,
  CreditCard,
  Receipt,
  Landmark,
  PieChart,
  Goal,
  BarChart3,
  HelpCircle,
  Share2,
  Settings,
  LogOut,
  Users,
} from "lucide-react";

interface NavItem {
  href: string;
  icon: React.ComponentType<{ className?: string }>;
  label: string;
}

const navItems: NavItem[] = [
  { href: "/dashboard", icon: House, label: "Dashboard" },
  { href: "/wallets", icon: CreditCard, label: "Wallets" },
  { href: "/bills", icon: Receipt, label: "Upcoming Bills" },
  { href: "/loans", icon: Landmark, label: "Loans & Lending" },
  { href: "/budgets", icon: PieChart, label: "Budgets" },
  { href: "/goals", icon: Goal, label: "Goals" },
  { href: "/analytics", icon: BarChart3, label: "Analytics" },
  { href: "/profile", icon: Users, label: "Profile" },
  { href: "/referrals", icon: Share2, label: "Referrals" },
  { href: "/support", icon: HelpCircle, label: "Support" },
  { href: "/settings", icon: Settings, label: "Settings" },
  { href: "/", icon: LogOut, label: "Switch Account / Login" },
];

export default function Sidebar() {
  const pathname = usePathname();

  return (
    <>
      {/* Fixed Left Dock Navigation */}
      <div className="fixed top-0 left-0 bottom-0 z-50 w-[100px] flex-col hidden md:flex">
        {/* Brand Logo */}
        <div className="flex h-[88px] items-center justify-center">
          <Link className="flex items-center" href="/dashboard">
            <div className="flex items-center justify-center h-10 w-10 rounded-xl bg-[#00c957] shadow-lg shadow-[#00c957]/25 mb-2.5">
              <TrendingUp className="w-5 h-5 text-black stroke-[2.5]" />
            </div>
          </Link>
        </div>

        {/* Vertical Pill Navigation */}
        <div className="flex-1 flex flex-col gap-2.5 px-2.5 py-4">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : item.href === "/dashboard"
                ? pathname === "/dashboard" || pathname === "/"
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`inline-flex items-center justify-center h-9 w-9 rounded-2xl transition-all cursor-pointer ${
                  isActive
                    ? "bg-[#00c957] text-black shadow-lg shadow-[#00c957]/20"
                    : "text-muted-foreground hover:text-foreground hover:bg-muted"
                }`}
              >
                <Icon className="h-5 w-5 stroke-[2]" />
              </Link>
            );
          })}
        </div>
      </div>

      {/* Mobile Bottom Navigation Bar */}
      <div className="fixed inset-x-0 bottom-0 z-50 flex h-16 bg-card md:hidden rounded-3xl mx-2 mb-2 shadow-2xl">
        <nav className="flex relative bg-primary py-2 px-2 rounded-full flex-row items-center justify-around w-full overflow-x-auto">
          {navItems.slice(0, 6).map((item) => {
            const Icon = item.icon;
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : item.href === "/dashboard"
                ? pathname === "/dashboard" || pathname === "/"
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.href}
                href={item.href}
                className={`flex items-center justify-center rounded-full p-2 transition-all ${
                  isActive
                    ? "bg-white/25 !text-white"
                    : "text-white/80 hover:text-white hover:bg-white/15"
                }`}
              >
                <Icon className="h-5 w-5 stroke-[2] !text-white" />
              </Link>
            );
          })}
        </nav>
      </div>
    </>
  );
}