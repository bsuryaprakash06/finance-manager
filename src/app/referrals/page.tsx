"use client";

import React, { useState } from "react";
import Sidebar from "@/components/Sidebar";
import Header from "@/components/Header";
import { useCurrency } from "@/context/CurrencyContext";
import { useAuth } from "@/context/AuthContext";
import {
  Share2,
  Copy,
  Check,
  Users,
  DollarSign,
  Award,
  Gift,
  ArrowUpRight,
} from "lucide-react";

export default function ReferralsPage() {
  const { currencySymbol } = useCurrency();
  const { user } = useAuth();
  const [copied, setCopied] = useState(false);
  const handleSlug = (user?.displayName || "OWNER")
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, "")
    .slice(0, 10) || "OWNER";
  const referralCode = `FINANCE-${handleSlug}-2026`;
  const referralUrl = `https://financemanager.io/join?ref=${referralCode}`;

  const copyToClipboard = () => {
    navigator.clipboard.writeText(referralUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  return (
    <div className="flex min-h-screen bg-background text-foreground font-sans antialiased">
      <Sidebar />
      <div className="flex-1 pb-16 md:pl-[100px] flex flex-col min-w-0">
        <Header />
        <main className="flex-1 p-4 md:p-8 max-w-[1600px] mx-auto w-full space-y-6 animate-in fade-in-50 duration-500">
          {/* Page Title */}
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white">Referrals &amp; Rewards</h1>
            <p className="text-xs text-muted-foreground mt-1">
              Home <span className="text-muted-foreground/40">&gt;</span> Referrals
            </p>
          </div>

          {/* Referral Banner & Link Card */}
          <div className="bg-black border border-white/[0.08] rounded-3xl p-6 sm:p-8 shadow-sm flex flex-col md:flex-row items-center justify-between gap-6 relative overflow-hidden">
            <div className="space-y-2 max-w-xl">
              <div className="inline-flex items-center gap-2 bg-[#00c957]/15 text-[#00c957] border border-[#00c957]/30 px-3 py-1 rounded-full text-xs font-semibold">
                <Gift className="w-3.5 h-3.5" />
                <span>Earn {currencySymbol}50 Per Active Referral</span>
              </div>
              <h2 className="text-xl sm:text-2xl font-bold text-white tracking-tight">
                Invite friends and unlock premium financial tools
              </h2>
              <p className="text-xs text-muted-foreground leading-relaxed">
                Share your unique link. When your colleagues or friends create an account and deposit {currencySymbol}100, both of you earn a {currencySymbol}50 cash credit directly to your wallets.
              </p>
            </div>

            <div className="w-full md:w-auto bg-[#0a180e] p-4 rounded-2xl border border-white/[0.08] space-y-2">
              <span className="text-[11px] text-muted-foreground block font-medium">
                Your Exclusive Referral Link
              </span>
              <div className="flex items-center gap-2">
                <code className="text-xs text-[#00c957] bg-black/40 px-3 py-2 rounded-xl font-mono border border-white/5">
                  {referralUrl}
                </code>
                <button
                  onClick={copyToClipboard}
                  className="flex items-center gap-1.5 bg-[#00c957] hover:bg-[#00b04c] text-black font-semibold text-xs px-3.5 py-2 rounded-xl transition-all shadow-md shadow-[#00c957]/20"
                >
                  {copied ? <Check className="w-3.5 h-3.5 stroke-[2.5]" /> : <Copy className="w-3.5 h-3.5 stroke-[2.5]" />}
                  <span>{copied ? "Copied!" : "Copy"}</span>
                </button>
              </div>
            </div>
          </div>

          {/* 4 Stat Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            <div className="bg-black border border-white/[0.08] rounded-3xl p-6 flex flex-col justify-between hover:border-white/20 transition-all shadow-sm">
              <div className="flex items-center justify-between text-muted-foreground text-xs font-medium">
                <span>Total Referred</span>
                <Users className="w-4 h-4 text-[#00c957]" />
              </div>
              <div className="my-3">
                <div className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
                  24 Users
                </div>
                <div className="flex items-center gap-1.5 text-xs text-[#00c957] mt-1 font-semibold">
                  <ArrowUpRight className="w-3.5 h-3.5" />
                  <span>+4 this month</span>
                </div>
              </div>
              <div className="text-[11px] text-muted-foreground">18 verified active accounts</div>
            </div>

            <div className="bg-black border border-white/[0.08] rounded-3xl p-6 flex flex-col justify-between hover:border-white/20 transition-all shadow-sm">
              <div className="flex items-center justify-between text-muted-foreground text-xs font-medium">
                <span>Total Earned</span>
                <DollarSign className="w-4 h-4 text-[#06b6d4]" />
              </div>
              <div className="my-3">
                <div className="text-2xl sm:text-3xl font-bold text-[#00c957] tracking-tight">
                  {currencySymbol}1,200.00
                </div>
                <div className="flex items-center gap-1.5 text-xs text-[#06b6d4] mt-1 font-semibold">
                  <span>Withdrawn: {currencySymbol}950.00</span>
                </div>
              </div>
              <div className="text-[11px] text-muted-foreground">Direct wallet payouts</div>
            </div>

            <div className="bg-black border border-white/[0.08] rounded-3xl p-6 flex flex-col justify-between hover:border-white/20 transition-all shadow-sm">
              <div className="flex items-center justify-between text-muted-foreground text-xs font-medium">
                <span>Pending Invites</span>
                <Gift className="w-4 h-4 text-[#f59e0b]" />
              </div>
              <div className="my-3">
                <div className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
                  6 Users
                </div>
                <div className="flex items-center gap-1.5 text-xs text-amber-400 mt-1 font-semibold">
                  <span>Potential: {currencySymbol}300 bonus</span>
                </div>
              </div>
              <div className="text-[11px] text-muted-foreground">Awaiting initial deposit</div>
            </div>

            <div className="bg-black border border-white/[0.08] rounded-3xl p-6 flex flex-col justify-between hover:border-white/20 transition-all shadow-sm">
              <div className="flex items-center justify-between text-muted-foreground text-xs font-medium">
                <span>Tier Status</span>
                <Award className="w-4 h-4 text-[#ffaa00]" />
              </div>
              <div className="my-3">
                <div className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
                  Gold Affiliate
                </div>
                <div className="flex items-center gap-1.5 text-xs text-[#ffaa00] mt-1 font-semibold">
                  <span>6 more to Platinum tier</span>
                </div>
              </div>
              <div className="text-[11px] text-muted-foreground">Qualifies for 2.5% yield boost</div>
            </div>
          </div>

          {/* Referral History Table */}
          <div className="bg-black border border-white/[0.08] rounded-3xl p-6 sm:p-8 shadow-sm">
            <h3 className="text-base font-semibold text-white mb-4">Recent Referral Activity</h3>
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-white/[0.08] text-muted-foreground">
                    <th className="pb-3 font-medium">Referred User</th>
                    <th className="pb-3 font-medium">Date</th>
                    <th className="pb-3 font-medium">Tier Action</th>
                    <th className="pb-3 font-medium">Reward</th>
                    <th className="pb-3 font-medium">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.05]">
                  {[
                    { user: "Marcus Vance", email: "m.vance@gmail.com", date: "22 Nov 2026", action: "Completed Deposit", reward: `+${currencySymbol}50.00`, status: "Paid" },
                    { user: "Elena Rostova", email: "elena.r@techcorp.io", date: "18 Nov 2026", action: "Account Registered", reward: `+${currencySymbol}50.00`, status: "Pending" },
                    { user: "David Miller", email: "dmiller@alpha.co", date: "12 Nov 2026", action: "Completed Deposit", reward: `+${currencySymbol}50.00`, status: "Paid" },
                    { user: "Sarah Jenkins", email: "s.jenkins@icloud.com", date: "05 Nov 2026", action: "Completed Deposit", reward: `+${currencySymbol}50.00`, status: "Paid" },
                  ].map((row, i) => (
                    <tr key={i} className="hover:bg-white/[0.02] transition-colors">
                      <td className="py-3.5">
                        <div className="font-semibold text-white">{row.user}</div>
                        <div className="text-[11px] text-muted-foreground">{row.email}</div>
                      </td>
                      <td className="py-3.5 text-muted-foreground">{row.date}</td>
                      <td className="py-3.5 text-white">{row.action}</td>
                      <td className="py-3.5 font-bold text-[#00c957]">{row.reward}</td>
                      <td className="py-3.5">
                        <span
                          className={`px-2.5 py-1 rounded-full text-[11px] font-semibold border ${
                            row.status === "Paid"
                              ? "bg-[#00c957]/10 text-[#00c957] border-[#00c957]/20"
                              : "bg-amber-500/10 text-amber-400 border-amber-500/20"
                          }`}
                        >
                          {row.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
