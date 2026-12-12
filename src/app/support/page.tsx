"use client";

import React, { useState, useEffect } from "react";
import Sidebar from "@/components/Sidebar";
import Header from "@/components/Header";
import { useCurrency } from "@/context/CurrencyContext";
import {
  HelpCircle,
  Search,
  MessageSquare,
  FileQuestion,
  Headphones,
  ChevronDown,
  Send,
  CheckCircle,
} from "lucide-react";

const faqs = [
  {
    q: "How do I connect my bank account via Plaid or Open Banking?",
    a: "Navigate to Wallets > Add Account, choose your banking institution, and follow the secure 2FA authentication flow. Your balances and transactions sync automatically every 15 minutes.",
  },
  {
    q: "What are the transfer fees for international ACH / Wire withdrawals?",
    a: "Domestic ACH transfers are 100% free with 0% fee. International wire transactions incur a flat $15 network processing fee and take 1-2 business days to settle.",
  },
  {
    q: "How do automated budget rollover limits work?",
    a: "When enabled in Settings, any unspent funds at the end of the calendar month can automatically roll over into the next month's allocation or deposit directly into your Savings Goals.",
  },
  {
    q: "How can I export my tax statements and quarterly transaction logs?",
    a: "Go to Analytics > Export Report. You can download formatted CSV, Excel (XLSX), or PDF summary statements suitable for standard tax preparation tools.",
  },
];

interface SupportTicket {
  id: string;
  category: string;
  subject: string;
  message: string;
  createdAt: string;
  status: "Open" | "Resolved";
}

const TICKETS_STORAGE_KEY = "finance_support_tickets_v1";

export default function SupportPage() {
  const { currencySymbol } = useCurrency();
  const [openIdx, setOpenIdx] = useState<number | null>(0);
  const [faqQuery, setFaqQuery] = useState("");
  const [ticketCategory, setTicketCategory] = useState("Billing & Transactions");
  const [ticketSubject, setTicketSubject] = useState("");
  const [ticketMessage, setTicketMessage] = useState("");
  const [tickets, setTickets] = useState<SupportTicket[]>([]);
  const [submitted, setSubmitted] = useState(false);

  useEffect(() => {
    try {
      const raw = localStorage.getItem(TICKETS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) setTickets(parsed);
      }
    } catch {
      // ignore
    }
  }, []);

  const filteredFaqs = faqs.filter((f) => {
    const q = faqQuery.trim().toLowerCase();
    if (!q) return true;
    return f.q.toLowerCase().includes(q) || f.a.toLowerCase().includes(q);
  });

  const handleSubmitTicket = (e: React.FormEvent) => {
    e.preventDefault();
    const newTicket: SupportTicket = {
      id: `TKT-${Math.floor(1000 + Math.random() * 9000)}`,
      category: ticketCategory,
      subject: ticketSubject.trim(),
      message: ticketMessage.trim(),
      createdAt: new Date().toLocaleString("en-US", { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" }),
      status: "Open",
    };
    const nextTickets = [newTicket, ...tickets];
    setTickets(nextTickets);
    try {
      localStorage.setItem(TICKETS_STORAGE_KEY, JSON.stringify(nextTickets));
    } catch {
      // ignore
    }
    setSubmitted(true);
    setTicketSubject("");
    setTicketMessage("");
    setTimeout(() => setSubmitted(false), 3000);
  };

  const scrollToSection = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <div className="flex min-h-screen bg-background text-foreground font-sans antialiased">
      <Sidebar />
      <div className="flex-1 pb-16 md:pl-[100px] flex flex-col min-w-0">
        <Header />
        <main className="flex-1 p-4 md:p-8 max-w-[1600px] mx-auto w-full space-y-6 animate-in fade-in-50 duration-500">
          {/* Page Title */}
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white">Help &amp; Support Center</h1>
            <p className="text-xs text-muted-foreground mt-1">
              Home <span className="text-muted-foreground/40">&gt;</span> Support
            </p>
          </div>

          {/* Search Box */}
          <div className="bg-black border border-white/[0.08] rounded-3xl p-8 text-center shadow-sm relative overflow-hidden">
            <h2 className="text-lg font-bold text-white mb-2">How can we assist you today?</h2>
            <p className="text-xs text-muted-foreground mb-6 max-w-md mx-auto">
              Search our comprehensive knowledge base for quick answers to common questions about accounts, transfers, and security.
            </p>
            <div className="max-w-xl mx-auto relative">
              <Search className="w-4 h-4 text-muted-foreground absolute left-4 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={faqQuery}
                onChange={(e) => setFaqQuery(e.target.value)}
                placeholder="Search articles, guides, or troubleshooting tips..."
                className="w-full bg-[#0a180e] border border-white/[0.08] focus:border-[#00c957] rounded-full pl-11 pr-4 py-3 text-xs text-white placeholder-muted-foreground outline-none transition-colors"
              />
            </div>
          </div>

          {/* 3 Support Channels */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="bg-black border border-white/[0.08] rounded-3xl p-6 hover:border-white/20 transition-all shadow-sm flex flex-col justify-between">
              <div>
                <div className="p-3 w-fit rounded-2xl bg-[#00c957]/15 text-[#00c957] mb-4">
                  <Headphones className="w-5 h-5 stroke-[2]" />
                </div>
                <h3 className="text-sm font-semibold text-white mb-1">24/7 Live Concierge</h3>
                <p className="text-xs text-muted-foreground">
                  Get instant assistance from our senior financial support team anytime.
                </p>
              </div>
              <button
                type="button"
                onClick={() => scrollToSection("support-ticket-form")}
                className="mt-6 w-full py-2.5 rounded-full bg-[#00c957]/10 hover:bg-[#00c957]/20 text-[#00c957] border border-[#00c957]/20 text-xs font-semibold transition-colors cursor-pointer"
              >
                Start Live Chat
              </button>
            </div>

            <div className="bg-black border border-white/[0.08] rounded-3xl p-6 hover:border-white/20 transition-all shadow-sm flex flex-col justify-between">
              <div>
                <div className="p-3 w-fit rounded-2xl bg-[#06b6d4]/15 text-[#22d3ee] mb-4">
                  <FileQuestion className="w-5 h-5 stroke-[2]" />
                </div>
                <h3 className="text-sm font-semibold text-white mb-1">Knowledge Base</h3>
                <p className="text-xs text-muted-foreground">
                  Browse over 150+ tutorials, API documentation, and step-by-step guides.
                </p>
              </div>
              <button
                type="button"
                onClick={() => scrollToSection("support-faq-list")}
                className="mt-6 w-full py-2.5 rounded-full bg-[#06b6d4]/10 hover:bg-[#06b6d4]/20 text-[#22d3ee] border border-[#06b6d4]/20 text-xs font-semibold transition-colors cursor-pointer"
              >
                Browse Guides
              </button>
            </div>

            <div className="bg-black border border-white/[0.08] rounded-3xl p-6 hover:border-white/20 transition-all shadow-sm flex flex-col justify-between">
              <div>
                <div className="p-3 w-fit rounded-2xl bg-[#8b5cf6]/15 text-[#a78bfa] mb-4">
                  <MessageSquare className="w-5 h-5 stroke-[2]" />
                </div>
                <h3 className="text-sm font-semibold text-white mb-1">Community Forum</h3>
                <p className="text-xs text-muted-foreground">
                  Connect with other financial professionals and discuss investment workflows.
                </p>
              </div>
              <button
                type="button"
                onClick={() => scrollToSection("support-ticket-form")}
                className="mt-6 w-full py-2.5 rounded-full bg-[#8b5cf6]/10 hover:bg-[#8b5cf6]/20 text-[#a78bfa] border border-[#8b5cf6]/20 text-xs font-semibold transition-colors cursor-pointer"
              >
                Join Community
              </button>
            </div>
          </div>

          {/* FAQs & Contact Form Grid */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            {/* FAQs Accordion */}
            <div id="support-faq-list" className="bg-black border border-white/[0.08] rounded-3xl p-6 sm:p-8 shadow-sm">
              <h3 className="text-base font-semibold text-white mb-4">Frequently Asked Questions</h3>
              <div className="space-y-3">
                {filteredFaqs.length === 0 ? (
                  <p className="text-xs text-muted-foreground py-4">
                    No matching articles found for &ldquo;{faqQuery}&rdquo;.
                  </p>
                ) : (
                  filteredFaqs.map((faq, i) => {
                    const isOpen = openIdx === i;
                    return (
                      <div
                        key={i}
                        className="border border-white/[0.08] rounded-2xl overflow-hidden transition-all bg-[#0a180e]"
                      >
                        <button
                          onClick={() => setOpenIdx(isOpen ? null : i)}
                          className="w-full p-4 text-left flex items-center justify-between text-xs font-semibold text-white hover:text-[#00c957] transition-colors cursor-pointer"
                        >
                          <span>{faq.q}</span>
                          <ChevronDown
                            className={`w-4 h-4 text-muted-foreground transition-transform duration-200 ${
                              isOpen ? "rotate-180" : ""
                            }`}
                          />
                        </button>
                        {isOpen && (
                          <div className="p-4 pt-0 text-xs text-muted-foreground border-t border-white/[0.05] leading-relaxed">
                            {faq.a.replace(/\$/g, currencySymbol)}
                          </div>
                        )}
                      </div>
                    );
                  })
                )}
              </div>
            </div>

            {/* Direct Ticket Submission Form */}
            <div id="support-ticket-form" className="bg-black border border-white/[0.08] rounded-3xl p-6 sm:p-8 shadow-sm">
              <h3 className="text-base font-semibold text-white mb-1">Submit a Support Ticket</h3>
              <p className="text-xs text-muted-foreground mb-5">
                Our support engineers typically respond within 15 minutes.
              </p>

              <form onSubmit={handleSubmitTicket} className="space-y-4">
                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-1.5">
                    Issue Category
                  </label>
                  <select
                    value={ticketCategory}
                    onChange={(e) => setTicketCategory(e.target.value)}
                    className="w-full bg-[#0a180e] border border-white/[0.08] focus:border-[#00c957] rounded-2xl px-4 py-2.5 text-xs text-white outline-none"
                  >
                    <option>Billing &amp; Transactions</option>
                    <option>Account Security &amp; 2FA</option>
                    <option>API &amp; Bank Integration</option>
                    <option>Feature Request</option>
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-1.5">
                    Subject
                  </label>
                  <input
                    type="text"
                    value={ticketSubject}
                    onChange={(e) => setTicketSubject(e.target.value)}
                    placeholder="Brief description of the issue"
                    required
                    className="w-full bg-[#0a180e] border border-white/[0.08] focus:border-[#00c957] rounded-2xl px-4 py-2.5 text-xs text-white placeholder-muted-foreground outline-none transition-colors"
                  />
                </div>

                <div>
                  <label className="block text-xs font-medium text-muted-foreground mb-1.5">
                    Detailed Message
                  </label>
                  <textarea
                    rows={4}
                    value={ticketMessage}
                    onChange={(e) => setTicketMessage(e.target.value)}
                    placeholder="Provide details or error messages..."
                    required
                    className="w-full bg-[#0a180e] border border-white/[0.08] focus:border-[#00c957] rounded-2xl px-4 py-2.5 text-xs text-white placeholder-muted-foreground outline-none transition-colors resize-none"
                  />
                </div>

                <button
                  type="submit"
                  className="w-full flex items-center justify-center gap-2 bg-[#00c957] hover:bg-[#00b04c] text-black font-semibold text-xs py-3 rounded-full transition-colors shadow-lg shadow-[#00c957]/20"
                >
                  {submitted ? (
                    <>
                      <CheckCircle className="w-4 h-4 stroke-[2.5]" />
                      Ticket Dispatched #8921
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4 stroke-[2.5]" />
                      Submit Ticket
                    </>
                  )}
                </button>
              </form>
            </div>
          </div>

          {tickets.length > 0 && (
            <div className="bg-black border border-white/[0.08] rounded-3xl p-6 sm:p-8 shadow-sm">
              <h3 className="text-base font-semibold text-white mb-4">Your Submitted Tickets</h3>
              <div className="space-y-3">
                {tickets.map((t) => (
                  <div
                    key={t.id}
                    className="p-4 rounded-2xl bg-[#0a180e] border border-white/[0.06] flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                  >
                    <div>
                      <div className="flex items-center gap-2 text-xs font-bold text-white">
                        <span className="text-[#00c957] font-mono">{t.id}</span>
                        <span>{t.subject}</span>
                      </div>
                      <div className="text-[11px] text-muted-foreground mt-0.5">
                        {t.category} • {t.createdAt}
                      </div>
                    </div>
                    <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-[#00c957]/15 text-[#00c957] border border-[#00c957]/25 w-fit">
                      {t.status}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}
        </main>
      </div>
    </div>
  );
}
