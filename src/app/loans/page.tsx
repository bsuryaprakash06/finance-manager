"use client";

import React, { useState } from "react";
import Sidebar from "@/components/Sidebar";
import Header from "@/components/Header";
import { useCurrency } from "@/context/CurrencyContext";
import { useAuth } from "@/context/AuthContext";
import { useFinanceData, LoanRecord, LoanType as RecordType } from "@/context/FinanceDataContext";
import { computeAmortizationSchedule, AmortizationScheduleResult } from "@/lib/finance/math";
import {
  Landmark,
  Plus,
  Calendar,
  Percent,
  DollarSign,
  TrendingUp,
  TrendingDown,
  ArrowUpRight,
  ArrowDownRight,
  Clock,
  CheckCircle2,
  AlertCircle,
  X,
  Trash2,
  Check,
  Building,
  UserCheck,
  Layers,
  Sparkles,
  Handshake,
  UserMinus,
  Coins,
  Edit3,
  Calculator,
} from "lucide-react";



export default function LoansPage() {
  const { currencySymbol } = useCurrency();
  const { user, accountType } = useAuth();
  const { loans: records, addLoan, updateLoan, deleteLoan, payLoan } = useFinanceData();
  const [activeTab, setActiveTab] = useState<"all" | "loans" | "borrowing" | "lending">("all");
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRecord, setEditingRecord] = useState<LoanRecord | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [scheduleRecord, setScheduleRecord] = useState<LoanRecord | null>(null);
  const [scheduleTenure, setScheduleTenure] = useState(24);
  const [scheduleResult, setScheduleResult] = useState<AmortizationScheduleResult | null>(null);
  const [scheduleSource, setScheduleSource] = useState<string>("statistical_fallback");

  const loadAmortizationSchedule = async (rec: LoanRecord, months: number) => {
    setScheduleRecord(rec);
    setScheduleTenure(months);
    const remainingPrincipal = Math.max(1, rec.totalAmount - rec.alreadyPaidAmount);

    if (user?.isLoggedIn && accountType !== "demo") {
      try {
        const res = await fetch("/api/loans/amortization", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            principal: remainingPrincipal,
            interest_rate: rec.interestPercentage,
            tenure_months: months,
          }),
        });
        if (res.ok) {
          const json = await res.json();
          if (json?.data) {
            setScheduleResult(json.data);
            setScheduleSource(json.source || "statistical_fallback");
            return;
          }
        }
      } catch {
        // fallback locally
      }
    }

    setScheduleResult(computeAmortizationSchedule(remainingPrincipal, rec.interestPercentage, months));
    setScheduleSource("statistical_fallback");
  };

  // Modal Form State
  const [recordType, setRecordType] = useState<RecordType>("loan");
  const [loanTypeInput, setLoanTypeInput] = useState("");
  const [lenderNameInput, setLenderNameInput] = useState("");
  const [amountInput, setAmountInput] = useState("");
  const [interestInput, setInterestInput] = useState("");
  const [dueDateInput, setDueDateInput] = useState("");
  const [alreadyPaidInput, setAlreadyPaidInput] = useState("");
  const [totalAmountInput, setTotalAmountInput] = useState("");
  const [formSuccess, setFormSuccess] = useState(false);

  // Quick Payment / Collection Modal State
  const [paymentModalRecord, setPaymentModalRecord] = useState<LoanRecord | null>(null);
  const [paymentAmount, setPaymentAmount] = useState("");

  // Categorized Collections
  const loanRecords = records.filter((r) => r.type === "loan" || r.type === "bank");
  const borrowingRecords = records.filter((r) => r.type === "borrowing");
  const lendingRecords = records.filter((r) => r.type === "lending");

  // Institutional Loan Totals
  const totalInstitutional = loanRecords.reduce((sum, r) => sum + r.totalAmount, 0);
  const paidInstitutional = loanRecords.reduce((sum, r) => sum + r.alreadyPaidAmount, 0);
  const remainingInstitutional = totalInstitutional - paidInstitutional;

  // Private Borrowing Totals (Liability)
  const totalBorrowing = borrowingRecords.reduce((sum, r) => sum + r.totalAmount, 0);
  const paidBorrowing = borrowingRecords.reduce((sum, r) => sum + r.alreadyPaidAmount, 0);
  const remainingBorrowing = totalBorrowing - paidBorrowing;

  // Combined Liabilities (Loans + Private Borrowing)
  const totalLiabilities = totalInstitutional + totalBorrowing;
  const totalLiabilitiesPaid = paidInstitutional + paidBorrowing;
  const totalLiabilitiesRemaining = remainingInstitutional + remainingBorrowing;

  // Capital Lending Totals (Receivable / Asset)
  const totalLent = lendingRecords.reduce((sum, r) => sum + r.totalAmount, 0);
  const totalLendingCollected = lendingRecords.reduce((sum, r) => sum + r.alreadyPaidAmount, 0);
  const remainingToCollect = totalLent - totalLendingCollected;

  // Filtered records
  const filteredRecords = records.filter((r) => {
    const title = (r.type === "loan" || r.type === "bank") ? r.loanType || r.lenderName || "" : r.lenderName || "";
    const matchesSearch = title.toLowerCase().includes(searchQuery.toLowerCase());

    if (!matchesSearch) return false;
    if (activeTab === "loans") return r.type === "loan" || r.type === "bank";
    if (activeTab === "borrowing") return r.type === "borrowing";
    if (activeTab === "lending") return r.type === "lending";
    return true;
  });

  const handleOpenCreateModal = () => {
    setEditingRecord(null);
    setRecordType("loan");
    setLoanTypeInput("");
    setLenderNameInput("");
    setAmountInput("");
    setInterestInput("");
    setDueDateInput("");
    setAlreadyPaidInput("");
    setTotalAmountInput("");
    setFormSuccess(false);
    setIsModalOpen(true);
  };

  const handleOpenEditRecord = (rec: LoanRecord) => {
    setEditingRecord(rec);
    const rType: RecordType = (rec.type === "bank" ? "loan" : rec.type) as RecordType;
    setRecordType(rType);
    setLoanTypeInput(rec.loanType || rec.lenderName || "");
    setLenderNameInput(rec.lenderName || rec.loanType || "");
    setAmountInput(rec.amount !== undefined ? rec.amount.toString() : "");
    setInterestInput(rec.interestPercentage !== undefined ? rec.interestPercentage.toString() : "");
    setDueDateInput(rec.dueDate || "");
    setAlreadyPaidInput(rec.alreadyPaidAmount !== undefined ? rec.alreadyPaidAmount.toString() : "");
    setTotalAmountInput(rec.totalAmount !== undefined ? rec.totalAmount.toString() : "");
    setFormSuccess(false);
    setIsModalOpen(true);
  };

  const handleSaveRecord = (e: React.FormEvent) => {
    e.preventDefault();
    const amt = parseFloat(amountInput) || 0;
    const interest = parseFloat(interestInput) || 0;
    const alreadyPaid = parseFloat(alreadyPaidInput) || 0;
    const total = parseFloat(totalAmountInput) || (amt > 0 ? amt * (1 + interest / 100) : 0);

    const status =
      alreadyPaid >= total ? "paid_off" : alreadyPaid / (total || 1) > 0.75 ? "near_payoff" : "active";

    if (editingRecord) {
      updateLoan(editingRecord.id, {
        type: recordType,
        loanType: recordType === "loan" ? loanTypeInput : undefined,
        lenderName: recordType !== "loan" ? lenderNameInput : (editingRecord.lenderName || loanTypeInput),
        amount: amt,
        interestPercentage: interest,
        dueDate: dueDateInput || "End of Month",
        alreadyPaidAmount: alreadyPaid,
        totalAmount: total,
        status,
      });
    } else {
      const newRecord: LoanRecord = {
        id: "rec_" + Date.now(),
        type: recordType,
        loanType: recordType === "loan" ? loanTypeInput : undefined,
        lenderName: recordType !== "loan" ? lenderNameInput : undefined,
        amount: amt,
        interestPercentage: interest,
        dueDate: dueDateInput || "End of Month",
        alreadyPaidAmount: alreadyPaid,
        totalAmount: total,
        status,
      };
      addLoan(newRecord);
    }

    setFormSuccess(true);
    setTimeout(() => {
      setFormSuccess(false);
      setIsModalOpen(false);
      setEditingRecord(null);
      // Reset form
      setLoanTypeInput("");
      setLenderNameInput("");
      setAmountInput("");
      setInterestInput("");
      setDueDateInput("");
      setAlreadyPaidInput("");
      setTotalAmountInput("");
    }, 700);
  };

  const handleUpdatePayment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentModalRecord) return;
    const addAmt = parseFloat(paymentAmount) || 0;
    if (addAmt <= 0) return;

    payLoan(paymentModalRecord.id, addAmt);

    setPaymentModalRecord(null);
    setPaymentAmount("");
  };

  const handleDeleteRecord = (id: string) => {
    deleteLoan(id);
  };

  return (
    <div className="flex min-h-screen bg-background text-foreground font-sans antialiased">
      <Sidebar />

      <div className="flex-1 pb-16 md:pl-[100px] flex flex-col min-w-0">
        <Header />

        <main className="flex-1 p-4 md:p-8 max-w-[1600px] mx-auto w-full space-y-6 animate-in fade-in-50 duration-500">
          {/* Page Top Heading & Action Button */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2.5">
                <Landmark className="w-6 h-6 text-[#00c957]" />
                Loans, Borrowing &amp; Lending Management
              </h1>
              <p className="text-xs text-muted-foreground mt-1">
                Home <span className="text-muted-foreground/40">&gt;</span> Loans &amp; Lending
                <span className="ml-3 text-[11px] text-[#00c957] font-medium hidden sm:inline">
                  💡 Tip: Right-click or double-click any record to edit it
                </span>
              </p>
            </div>

            <button
              onClick={handleOpenCreateModal}
              className="flex items-center gap-2 bg-[#00c957] hover:bg-[#00b04c] text-black font-semibold text-xs px-5 py-2.5 rounded-full transition-all shadow-lg shadow-[#00c957]/20 hover:scale-[1.02] cursor-pointer"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>Add Record (Loan, Borrowing, Lending)</span>
            </button>
          </div>

          {/* 4 Summary Stat Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {/* Total Liabilities (Combined Debt) */}
            <div className="bg-black border border-white/[0.08] rounded-3xl p-6 flex flex-col justify-between hover:border-white/20 transition-all shadow-sm">
              <div className="flex items-center justify-between text-muted-foreground text-xs font-medium">
                <span>Total Liabilities (Total Debt)</span>
                <Building className="w-4 h-4 text-rose-500" />
              </div>
              <div className="my-3">
                <div className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
                  {currencySymbol}{totalLiabilities.toLocaleString()}
                </div>
                <div className="flex items-center gap-1.5 text-xs text-rose-400 mt-1 font-semibold">
                  <TrendingDown className="w-3.5 h-3.5" />
                  <span>{currencySymbol}{totalLiabilitiesRemaining.toLocaleString()} remaining balance</span>
                </div>
              </div>
              <div className="text-[11px] text-muted-foreground">
                {currencySymbol}{totalLiabilitiesPaid.toLocaleString()} paid off (
                {totalLiabilities > 0 ? Math.round((totalLiabilitiesPaid / totalLiabilities) * 100) : 0}%)
              </div>
            </div>

            {/* Private Debt (Personal Borrowing) */}
            <div className="bg-black border border-white/[0.08] rounded-3xl p-6 flex flex-col justify-between hover:border-white/20 transition-all shadow-sm">
              <div className="flex items-center justify-between text-muted-foreground text-xs font-medium">
                <span>Private Debt (Personal Borrowing)</span>
                <Handshake className="w-4 h-4 text-purple-400" />
              </div>
              <div className="my-3">
                <div className="text-2xl sm:text-3xl font-bold text-purple-400 tracking-tight">
                  {currencySymbol}{totalBorrowing.toLocaleString()}
                </div>
                <div className="flex items-center gap-1.5 text-xs text-purple-300 mt-1 font-semibold">
                  <UserMinus className="w-3.5 h-3.5" />
                  <span>{currencySymbol}{remainingBorrowing.toLocaleString()} owed to creditors</span>
                </div>
              </div>
              <div className="text-[11px] text-muted-foreground">
                {currencySymbol}{paidBorrowing.toLocaleString()} settled ({totalBorrowing > 0 ? Math.round((paidBorrowing / totalBorrowing) * 100) : 0}%) • {borrowingRecords.length} Creditor{borrowingRecords.length === 1 ? "" : "s"}
              </div>
            </div>

            {/* Capital Lending (Receivables) */}
            <div className="bg-black border border-white/[0.08] rounded-3xl p-6 flex flex-col justify-between hover:border-white/20 transition-all shadow-sm">
              <div className="flex items-center justify-between text-muted-foreground text-xs font-medium">
                <span>Capital Lending (Receivables)</span>
                <UserCheck className="w-4 h-4 text-[#00c957]" />
              </div>
              <div className="my-3">
                <div className="text-2xl sm:text-3xl font-bold text-[#00c957] tracking-tight">
                  {currencySymbol}{totalLent.toLocaleString()}
                </div>
                <div className="flex items-center gap-1.5 text-xs text-[#00c957] mt-1 font-semibold">
                  <TrendingUp className="w-3.5 h-3.5" />
                  <span>{currencySymbol}{remainingToCollect.toLocaleString()} pending collection</span>
                </div>
              </div>
              <div className="text-[11px] text-muted-foreground">
                {currencySymbol}{totalLendingCollected.toLocaleString()} recovered ({totalLent > 0 ? Math.round((totalLendingCollected / totalLent) * 100) : 0}%) • {lendingRecords.length} Counterpart{lendingRecords.length === 1 ? "y" : "ies"}
              </div>
            </div>

            {/* Institutional Loans (Bank Facilities) */}
            <div className="bg-black border border-white/[0.08] rounded-3xl p-6 flex flex-col justify-between hover:border-white/20 transition-all shadow-sm">
              <div className="flex items-center justify-between text-muted-foreground text-xs font-medium">
                <span>Commercial / Bank Loans</span>
                <Layers className="w-4 h-4 text-[#06b6d4]" />
              </div>
              <div className="my-3">
                <div className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
                  {currencySymbol}{totalInstitutional.toLocaleString()}
                </div>
                <div className="flex items-center gap-1.5 text-xs text-[#06b6d4] mt-1 font-semibold">
                  <span>{currencySymbol}{remainingInstitutional.toLocaleString()} remaining balance</span>
                </div>
              </div>
              <div className="text-[11px] text-muted-foreground">
                {currencySymbol}{paidInstitutional.toLocaleString()} amortized • {loanRecords.length} Facilities
              </div>
            </div>
          </div>

          {/* Tab Filter Controls and Search */}
          <div className="bg-black border border-white/[0.08] rounded-3xl p-4 sm:p-5 shadow-sm flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto">
              {[
                { id: "all", label: "All Records", count: records.length },
                { id: "loans", label: "Institutional Loans", count: loanRecords.length },
                { id: "borrowing", label: "Private Debt (Personal Borrowing)", count: borrowingRecords.length },
                { id: "lending", label: "Capital Lending (Receivable)", count: lendingRecords.length },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as any)}
                  className={`px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-all flex items-center gap-1.5 cursor-pointer ${
                    activeTab === tab.id
                      ? "bg-[#00c957] text-black shadow-lg shadow-[#00c957]/20"
                      : "text-muted-foreground hover:text-white hover:bg-white/5"
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`text-[10px] px-1.5 py-0.2 rounded-full ${
                      activeTab === tab.id ? "bg-black/30 text-black font-bold" : "bg-white/10 text-muted-foreground"
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              ))}
            </div>

            <div className="w-full sm:w-80 relative">
              <input
                type="text"
                placeholder="Search by loan type, creditor or borrower..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-[#0a180e] border border-white/[0.08] focus:border-[#00c957] rounded-full px-4 py-2 text-xs text-white placeholder-muted-foreground outline-none transition-colors"
              />
            </div>
          </div>

          {/* Cards Grid: Each for different types (Loans, Personal Borrowing, Lending) */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredRecords.length === 0 ? (
              <div className="col-span-full text-center py-16 text-muted-foreground text-xs bg-black rounded-3xl border border-white/[0.08]">
                No records found matching your selection.
              </div>
            ) : (
              filteredRecords.map((item) => {
                const isLoan = item.type === "loan" || item.type === "bank";
                const isBorrowing = item.type === "borrowing";
                const isLending = item.type === "lending";

                const title = isLoan ? item.loanType || item.lenderName : item.lenderName;
                const pctPaid = Math.min(Math.round((item.alreadyPaidAmount / item.totalAmount) * 100), 100);
                const remaining = item.totalAmount - item.alreadyPaidAmount;

                return (
                  <div
                    key={item.id}
                    onContextMenu={(e) => {
                      e.preventDefault();
                      handleOpenEditRecord(item);
                    }}
                    onDoubleClick={() => handleOpenEditRecord(item)}
                    title="Right-click or double-click to edit this record"
                    className="bg-black border border-white/[0.08] rounded-3xl p-6 hover:border-white/20 transition-all shadow-sm flex flex-col justify-between group cursor-pointer select-none"
                  >
                    {/* Top Row: Type Badge & Status */}
                    <div>
                      <div className="flex items-start justify-between mb-3">
                        <div className="flex items-center gap-2">
                          {isLoan && (
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full bg-rose-500/15 text-rose-400 border border-rose-500/30">
                              <Building className="w-3.5 h-3.5" />
                              Institutional Loan
                            </span>
                          )}
                          {isBorrowing && (
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full bg-purple-500/15 text-purple-400 border border-purple-500/30">
                              <Handshake className="w-3.5 h-3.5" />
                              Private Debt (Borrowing)
                            </span>
                          )}
                          {isLending && (
                            <span className="inline-flex items-center gap-1.5 text-xs font-semibold px-3 py-1 rounded-full bg-[#00c957]/15 text-[#00c957] border border-[#00c957]/30">
                              <UserCheck className="w-3.5 h-3.5" />
                              Capital Lending (Receivable)
                            </span>
                          )}

                          <span className="text-[11px] font-semibold text-white/80 bg-white/5 border border-white/10 px-2.5 py-0.5 rounded-full">
                            {item.interestPercentage}% APR
                          </span>
                        </div>

                        <div className="flex items-center gap-1">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleOpenEditRecord(item);
                            }}
                            className="text-muted-foreground hover:text-white p-1.5 rounded-xl hover:bg-white/10 transition-colors"
                            title="Edit Record (or Right-click)"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleDeleteRecord(item.id);
                            }}
                            className="text-muted-foreground hover:text-red-400 p-1.5 rounded-xl hover:bg-red-500/10 transition-colors"
                            title="Delete Record"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>

                      {/* Main Title (Loan Type or Lender/Creditor Name) */}
                      <h3 className="text-base font-bold text-white group-hover:text-[#00c957] transition-colors truncate">
                        {title}
                      </h3>
                      <div className="flex items-center gap-2 mt-1">
                        <p className="text-[11px] text-muted-foreground flex items-center gap-1.5">
                          <Calendar className="w-3 h-3 text-[#00c957]" />
                          <span>Due: {item.dueDate}</span>
                        </p>
                        {isBorrowing && (
                          <span className="text-[10px] text-purple-400/90 font-medium bg-purple-500/10 px-2 py-0.5 rounded-full border border-purple-500/20">
                            Creditor Liability
                          </span>
                        )}
                        {isLending && (
                          <span className="text-[10px] text-[#00c957]/90 font-medium bg-[#00c957]/10 px-2 py-0.5 rounded-full border border-[#00c957]/20">
                            Receivable Asset
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Progress Bar (Paid So Far vs Total) */}
                    <div className="my-5 space-y-2">
                      <div className="flex items-center justify-between text-xs">
                        <span className="text-muted-foreground">
                          {isLending ? "Collection Progress" : "Repayment Progress"}
                        </span>
                        <span className="font-bold text-white">{pctPaid}%</span>
                      </div>
                      <div className="w-full bg-[#16271c] h-2.5 rounded-full overflow-hidden p-0.5">
                        <div
                          className={`h-full rounded-full transition-all duration-1000 ease-out ${
                            isLoan ? "bg-[#00c957]" : isBorrowing ? "bg-purple-500" : "bg-[#06b6d4]"
                          }`}
                          style={{ width: `${pctPaid}%` }}
                        />
                      </div>
                      <div className="flex items-center justify-between text-[11px] text-muted-foreground">
                        <span>
                          {isLending ? "Collected" : "Already Paid"}:{" "}
                          <strong className="text-white">{currencySymbol}{item.alreadyPaidAmount.toLocaleString()}</strong>
                        </span>
                        <span>
                          Total: <strong className="text-white">{currencySymbol}{item.totalAmount.toLocaleString()}</strong>
                        </span>
                      </div>
                    </div>

                    {/* Financial Data Breakdown Grid */}
                    <div className="grid grid-cols-2 gap-2.5 p-3 rounded-2xl bg-[#0a180e] border border-white/[0.05] text-xs mb-4">
                      <div>
                        <div className="text-[10px] text-muted-foreground">Principal Amount</div>
                        <div className="font-semibold text-white mt-0.5">{currencySymbol}{item.amount.toLocaleString()}</div>
                      </div>
                      <div>
                        <div className="text-[10px] text-muted-foreground">Interest Rate</div>
                        <div
                          className={`font-semibold mt-0.5 ${
                            isBorrowing ? "text-purple-400" : "text-[#00c957]"
                          }`}
                        >
                          {item.interestPercentage}%
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] text-muted-foreground">
                          {isLending ? "Remaining to Collect" : "Remaining Owed"}
                        </div>
                        <div className="font-bold text-white mt-0.5">
                          {currencySymbol}{remaining.toLocaleString()}
                        </div>
                      </div>
                      <div>
                        <div className="text-[10px] text-muted-foreground">Status</div>
                        <div className="font-semibold text-[#00c957] mt-0.5 capitalize">
                          {item.status.replace("_", " ")}
                        </div>
                      </div>
                    </div>

                    {/* Action Buttons */}
                    <div className="flex items-center gap-2">
                      <button
                        onClick={(e) => {
                          e.stopPropagation();
                          setPaymentModalRecord(item);
                        }}
                        className={`flex-1 py-2.5 rounded-full font-semibold text-xs transition-all flex items-center justify-center gap-2 cursor-pointer ${
                          isLoan
                            ? "bg-[#00c957]/15 hover:bg-[#00c957] text-[#00c957] hover:text-black border border-[#00c957]/30"
                            : isBorrowing
                            ? "bg-purple-500/15 hover:bg-purple-500 text-purple-300 hover:text-white border border-purple-500/30"
                            : "bg-[#06b6d4]/15 hover:bg-[#06b6d4] text-[#22d3ee] hover:text-black border border-[#06b6d4]/30"
                        }`}
                      >
                        <Plus className="w-3.5 h-3.5 stroke-[2.5]" />
                        <span>
                          {isLoan
                            ? "Make Loan Payment"
                            : isBorrowing
                            ? "Make Debt Payment"
                            : "Record Received Repayment"}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          loadAmortizationSchedule(item, 24);
                        }}
                        title="View EMI Amortization Schedule"
                        className="px-3.5 py-2.5 rounded-full bg-white/5 hover:bg-white/15 border border-white/10 text-xs font-semibold text-white flex items-center gap-1.5 transition-colors cursor-pointer shrink-0"
                      >
                        <Calculator className="w-3.5 h-3.5 text-[#00c957]" />
                        <span>EMI</span>
                      </button>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </main>
      </div>

      {/* Main Creation Modal: Loan vs Personal Borrowing vs Lending */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in-0 duration-200">
          <div className="bg-[#050505] border border-white/[0.12] rounded-3xl p-6 sm:p-8 max-w-xl w-full shadow-2xl relative max-h-[90vh] overflow-y-auto">
            <button
              onClick={() => setIsModalOpen(false)}
              className="absolute top-6 right-6 p-2 rounded-full text-muted-foreground hover:text-white hover:bg-white/5 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="mb-6">
              <h2 className="text-xl font-bold text-white flex items-center gap-2">
                <Landmark className="w-5 h-5 text-[#00c957]" />
                {editingRecord ? "Edit Financial Commitment" : "Add New Financial Commitment"}
              </h2>
              <p className="text-xs text-muted-foreground mt-1">
                {editingRecord
                  ? `Editing record "${editingRecord.loanType || editingRecord.lenderName}"`
                  : "Configure Commercial Loans, Private Debt (Personal Borrowing), or Capital Lending."}
              </p>
            </div>

            <form onSubmit={handleSaveRecord} className="space-y-4">
              {/* TYPE SELECTION (3 Distinct Types) */}
              <div>
                <label className="block text-xs font-semibold text-white mb-2">
                  Select Record Type
                </label>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {/* Type 1: Commercial / Institutional Loan */}
                  <button
                    type="button"
                    onClick={() => setRecordType("loan")}
                    className={`flex flex-col items-center justify-center p-3 rounded-2xl text-xs font-bold border transition-all cursor-pointer text-center ${
                      recordType === "loan"
                        ? "bg-[#00c957] text-black border-[#00c957] shadow-lg shadow-[#00c957]/20"
                        : "bg-[#0a180e] text-muted-foreground border-white/[0.08] hover:text-white"
                    }`}
                  >
                    <Building className="w-4 h-4 mb-1" />
                    <span>Institutional Loan</span>
                    <span className="text-[10px] font-normal opacity-80 mt-0.5">Bank / Commercial</span>
                  </button>

                  {/* Type 2: Private Debt / Personal Borrowing */}
                  <button
                    type="button"
                    onClick={() => setRecordType("borrowing")}
                    className={`flex flex-col items-center justify-center p-3 rounded-2xl text-xs font-bold border transition-all cursor-pointer text-center ${
                      recordType === "borrowing"
                        ? "bg-purple-600 text-white border-purple-500 shadow-lg shadow-purple-600/30"
                        : "bg-[#0a180e] text-muted-foreground border-white/[0.08] hover:text-white"
                    }`}
                  >
                    <Handshake className="w-4 h-4 mb-1" />
                    <span>Personal Borrowing</span>
                    <span className="text-[10px] font-normal opacity-80 mt-0.5">Private Debt (Creditor)</span>
                  </button>

                  {/* Type 3: Capital Lending */}
                  <button
                    type="button"
                    onClick={() => setRecordType("lending")}
                    className={`flex flex-col items-center justify-center p-3 rounded-2xl text-xs font-bold border transition-all cursor-pointer text-center ${
                      recordType === "lending"
                        ? "bg-[#06b6d4] text-black border-[#06b6d4] shadow-lg shadow-[#06b6d4]/20"
                        : "bg-[#0a180e] text-muted-foreground border-white/[0.08] hover:text-white"
                    }`}
                  >
                    <UserCheck className="w-4 h-4 mb-1" />
                    <span>Capital Lending</span>
                    <span className="text-[10px] font-normal opacity-80 mt-0.5">Lent Out (Receivable)</span>
                  </button>
                </div>
              </div>

              {/* DYNAMIC FIELD: Loan - Type OR Lender's Name (Creditor) OR Borrower's Name (Counterparty) */}
              {recordType === "loan" && (
                <div>
                  <label className="block text-xs font-semibold text-white mb-1.5">
                    Loan - Type
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Home Mortgage, Auto Loan, Commercial Expansion, Education Loan"
                    required
                    value={loanTypeInput}
                    onChange={(e) => setLoanTypeInput(e.target.value)}
                    className="w-full bg-[#0a180e] border border-white/[0.08] focus:border-[#00c957] rounded-2xl px-4 py-2.5 text-xs text-white placeholder-muted-foreground outline-none transition-colors"
                  />
                </div>
              )}

              {recordType === "borrowing" && (
                <div>
                  <label className="block text-xs font-semibold text-white mb-1.5 flex items-center justify-between">
                    <span>Lender&apos;s Name / Creditor (Who You Borrowed From)</span>
                    <span className="text-[10px] text-purple-400 font-normal">Private Creditor</span>
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Arthur Pendelton (Angel Investor), Julian Hayes, Dr. Vance"
                    required
                    value={lenderNameInput}
                    onChange={(e) => setLenderNameInput(e.target.value)}
                    className="w-full bg-[#0a180e] border border-white/[0.08] focus:border-purple-500 rounded-2xl px-4 py-2.5 text-xs text-white placeholder-muted-foreground outline-none transition-colors"
                  />
                </div>
              )}

              {recordType === "lending" && (
                <div>
                  <label className="block text-xs font-semibold text-white mb-1.5 flex items-center justify-between">
                    <span>Borrower / Counterparty Name (Who You Lent To)</span>
                    <span className="text-[10px] text-[#00c957] font-normal">Receivable Debtor</span>
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Marcus Vance (Bridge Financing), Elena Rostova, Apex Syndicate"
                    required
                    value={lenderNameInput}
                    onChange={(e) => setLenderNameInput(e.target.value)}
                    className="w-full bg-[#0a180e] border border-white/[0.08] focus:border-[#00c957] rounded-2xl px-4 py-2.5 text-xs text-white placeholder-muted-foreground outline-none transition-colors"
                  />
                </div>
              )}

              {/* Amount ($) and Interest Percentage (%) */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-white mb-1.5">
                    Principal Amount ($)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="10000.00"
                    required
                    value={amountInput}
                    onChange={(e) => setAmountInput(e.target.value)}
                    className="w-full bg-[#0a180e] border border-white/[0.08] focus:border-[#00c957] rounded-2xl px-4 py-2.5 text-xs text-white placeholder-muted-foreground outline-none transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-white mb-1.5">
                    Interest Percentage (%)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="5.5"
                    required
                    value={interestInput}
                    onChange={(e) => setInterestInput(e.target.value)}
                    className="w-full bg-[#0a180e] border border-white/[0.08] focus:border-[#00c957] rounded-2xl px-4 py-2.5 text-xs text-white placeholder-muted-foreground outline-none transition-colors"
                  />
                </div>
              </div>

              {/* Due Date */}
              <div>
                <label className="block text-xs font-semibold text-white mb-1.5">
                  Due Date
                </label>
                <input
                  type="text"
                  placeholder="e.g. 1st of every month, Dec 15, 2026, or 2027-01-31"
                  required
                  value={dueDateInput}
                  onChange={(e) => setDueDateInput(e.target.value)}
                  className="w-full bg-[#0a180e] border border-white/[0.08] focus:border-[#00c957] rounded-2xl px-4 py-2.5 text-xs text-white placeholder-muted-foreground outline-none transition-colors"
                />
              </div>

              {/* Already Paid Amount ($) and Total Amount ($) */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-white mb-1.5">
                    Already Paid / Collected Amount ($)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="2500.00"
                    required
                    value={alreadyPaidInput}
                    onChange={(e) => setAlreadyPaidInput(e.target.value)}
                    className="w-full bg-[#0a180e] border border-white/[0.08] focus:border-[#00c957] rounded-2xl px-4 py-2.5 text-xs text-white placeholder-muted-foreground outline-none transition-colors"
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-white mb-1.5">
                    Total Amount ($)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="12000.00"
                    required
                    value={totalAmountInput}
                    onChange={(e) => setTotalAmountInput(e.target.value)}
                    className="w-full bg-[#0a180e] border border-white/[0.08] focus:border-[#00c957] rounded-2xl px-4 py-2.5 text-xs text-white placeholder-muted-foreground outline-none transition-colors"
                  />
                </div>
              </div>

              {/* Submit Button */}
              <div className="pt-3">
                <button
                  type="submit"
                  className="w-full flex items-center justify-center gap-2 bg-[#00c957] hover:bg-[#00b04c] text-black font-bold text-xs py-3 rounded-full transition-all shadow-lg shadow-[#00c957]/20 cursor-pointer"
                >
                  {formSuccess ? (
                    <>
                      <Check className="w-4 h-4 stroke-[3]" />
                      Record Saved Successfully!
                    </>
                  ) : editingRecord ? (
                    <>
                      <Check className="w-4 h-4 stroke-[3]" />
                      Update {recordType === "loan" ? "Institutional Loan" : recordType === "borrowing" ? "Personal Borrowing" : "Capital Lending"} Record
                    </>
                  ) : (
                    <>
                      <Plus className="w-4 h-4 stroke-[3]" />
                      Save{" "}
                      {recordType === "loan"
                        ? "Institutional Loan"
                        : recordType === "borrowing"
                        ? "Personal Borrowing"
                        : "Capital Lending"}{" "}
                      Record
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Record Repayment / Payment Modal */}
      {paymentModalRecord && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in-0 duration-200">
          <div className="bg-[#050505] border border-white/[0.12] rounded-3xl p-6 sm:p-8 max-w-md w-full shadow-2xl relative">
            <button
              onClick={() => setPaymentModalRecord(null)}
              className="absolute top-6 right-6 p-2 rounded-full text-muted-foreground hover:text-white hover:bg-white/5 transition-colors"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="mb-5">
              <h3 className="text-lg font-bold text-white">
                {paymentModalRecord.type === "loan"
                  ? "Make Loan Payment"
                  : paymentModalRecord.type === "borrowing"
                  ? "Make Debt Payment to Creditor"
                  : "Record Collected Payment from Borrower"}
              </h3>
              <p className="text-xs text-muted-foreground mt-1">
                {paymentModalRecord.type === "loan"
                  ? paymentModalRecord.loanType
                  : paymentModalRecord.lenderName}
              </p>
            </div>

            <form onSubmit={handleUpdatePayment} className="space-y-4">
              <div>
                <label className="block text-xs font-semibold text-white mb-1.5">
                  Payment Amount ({currencySymbol})
                </label>
                <input
                  type="number"
                  step="0.01"
                  placeholder="0.00"
                  required
                  value={paymentAmount}
                  onChange={(e) => setPaymentAmount(e.target.value)}
                  className="w-full bg-[#0a180e] border border-white/[0.08] focus:border-[#00c957] rounded-2xl px-4 py-2.5 text-xs text-white placeholder-muted-foreground outline-none transition-colors"
                />
              </div>

              <div className="p-3 rounded-2xl bg-[#0a180e] border border-white/[0.05] text-xs space-y-1 text-muted-foreground">
                <div className="flex justify-between">
                  <span>
                    {paymentModalRecord.type === "lending" ? "Current Collected:" : "Current Paid:"}
                  </span>
                  <span className="text-white">{currencySymbol}{paymentModalRecord.alreadyPaidAmount.toLocaleString()}</span>
                </div>
                <div className="flex justify-between">
                  <span>
                    {paymentModalRecord.type === "lending" ? "Total Receivable:" : "Total Due:"}
                  </span>
                  <span className="text-white">{currencySymbol}{paymentModalRecord.totalAmount.toLocaleString()}</span>
                </div>
              </div>

              <button
                type="submit"
                className="w-full bg-[#00c957] hover:bg-[#00b04c] text-black font-bold text-xs py-3 rounded-full transition-all shadow-lg shadow-[#00c957]/20 cursor-pointer"
              >
                {paymentModalRecord.type === "lending" ? "Confirm Collected Funds" : "Confirm Payment"}
              </button>
            </form>
          </div>
        </div>
      )}

      {/* Loan Amortization Schedule Modal */}
      {scheduleRecord && scheduleResult && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in-0 duration-200">
          <div className="bg-[#050505] border border-white/[0.12] rounded-3xl p-6 sm:p-8 max-w-2xl w-full shadow-2xl relative max-h-[88vh] flex flex-col">
            <button
              onClick={() => setScheduleRecord(null)}
              className="absolute top-6 right-6 p-2 rounded-full text-muted-foreground hover:text-white hover:bg-white/5 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>

            <div className="mb-4 pr-10">
              <h3 className="text-lg font-bold text-white flex items-center gap-2">
                <Calculator className="w-5 h-5 text-[#00c957]" />
                EMI Amortization Schedule
              </h3>
              <p className="text-xs text-muted-foreground mt-1">
                {scheduleRecord.loanType || scheduleRecord.lenderName} • {scheduleRecord.interestPercentage}% APR •{" "}
                {scheduleSource === "python_ml_service" ? "NumPy Engine" : "Local Calculator"}
              </p>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-1.5">
                {[12, 24, 36, 60, 120, 240].map((m) => (
                  <button
                    key={m}
                    type="button"
                    onClick={() => loadAmortizationSchedule(scheduleRecord, m)}
                    className={`px-3 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                      scheduleTenure === m
                        ? "bg-[#00c957] text-black"
                        : "bg-[#0a180e] text-muted-foreground border border-white/10 hover:text-white"
                    }`}
                  >
                    {m}m
                  </button>
                ))}
              </div>
              <div className="text-xs text-muted-foreground">
                Monthly EMI:{" "}
                <strong className="text-[#00c957]">
                  {currencySymbol}{scheduleResult.monthly_installment.toLocaleString()}
                </strong>
              </div>
            </div>

            <div className="grid grid-cols-3 gap-3 mb-4">
              <div className="p-3 rounded-2xl bg-[#0a180e] border border-white/[0.06] text-xs">
                <div className="text-[10px] text-muted-foreground">Remaining Principal</div>
                <div className="font-bold text-white mt-0.5">
                  {currencySymbol}{scheduleResult.total_principal.toLocaleString()}
                </div>
              </div>
              <div className="p-3 rounded-2xl bg-[#0a180e] border border-white/[0.06] text-xs">
                <div className="text-[10px] text-muted-foreground">Total Interest</div>
                <div className="font-bold text-amber-400 mt-0.5">
                  {currencySymbol}{scheduleResult.total_interest.toLocaleString()}
                </div>
              </div>
              <div className="p-3 rounded-2xl bg-[#0a180e] border border-white/[0.06] text-xs">
                <div className="text-[10px] text-muted-foreground">Total Payable</div>
                <div className="font-bold text-[#00c957] mt-0.5">
                  {currencySymbol}{scheduleResult.total_payable.toLocaleString()}
                </div>
              </div>
            </div>

            <div className="overflow-y-auto flex-1 border border-white/[0.08] rounded-2xl">
              <table className="w-full text-left text-xs">
                <thead className="bg-[#0a180e] sticky top-0 text-[11px] text-muted-foreground border-b border-white/[0.08]">
                  <tr>
                    <th className="py-2.5 px-3">Month</th>
                    <th className="py-2.5 px-3">EMI</th>
                    <th className="py-2.5 px-3">Principal</th>
                    <th className="py-2.5 px-3">Interest</th>
                    <th className="py-2.5 px-3 text-right">Balance</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/[0.05]">
                  {scheduleResult.schedule.map((row) => (
                    <tr key={row.month} className="hover:bg-white/[0.02]">
                      <td className="py-2 px-3 font-medium text-white">#{row.month}</td>
                      <td className="py-2 px-3 text-white">{currencySymbol}{row.payment.toLocaleString()}</td>
                      <td className="py-2 px-3 text-[#00c957]">{currencySymbol}{row.principal.toLocaleString()}</td>
                      <td className="py-2 px-3 text-amber-400">{currencySymbol}{row.interest.toLocaleString()}</td>
                      <td className="py-2 px-3 text-right text-muted-foreground">
                        {currencySymbol}{row.remaining_balance.toLocaleString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
