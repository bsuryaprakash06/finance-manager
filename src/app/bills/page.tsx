"use client";

import React, { useState } from "react";
import Sidebar from "@/components/Sidebar";
import Header from "@/components/Header";
import { useCurrency } from "@/context/CurrencyContext";
import {
  useFinanceData,
  BillItem,
  BillType,
  RecurrencePeriod,
  calculateBillDynamicStatus as calculateDynamicStatus,
  getFinanceIcon,
} from "@/context/FinanceDataContext";
import {
  Receipt,
  Plus,
  Calendar,
  Clock,
  RotateCw,
  CalendarDays,
  CheckCircle2,
  AlertTriangle,
  AlertCircle,
  X,
  Trash2,
  Check,
  Edit3,
  Search,
} from "lucide-react";

const STANDARD_CATEGORIES = [
  "Utilities",
  "Housing",
  "Entertainment",
  "Insurance",
  "Subscription",
  "Healthcare",
  "Services",
];

export default function UpcomingBillsPage() {
  const { currencySymbol, formatCurrency } = useCurrency();
  const {
    bills,
    addBill,
    updateBill,
    deleteBill,
    togglePayBill,
    totalUpcomingBills: totalUpcoming,
    overdueBillsCount: overdueCount,
    dueSoonBillsCount: dueSoonCount,
    periodicBillsTotal: periodicTotal,
  } = useFinanceData();

  const [activeTab, setActiveTab] = useState<"all" | "overdue" | "due_soon" | "periodic" | "non-periodic">("all");
  const [searchQuery, setSearchQuery] = useState("");

  // Modals state
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [editingBill, setEditingBill] = useState<BillItem | null>(null);

  // Form State for Add / Edit
  const [billNameMode, setBillNameMode] = useState<"custom" | "preset">("custom");
  const [billName, setBillName] = useState("");
  const [categoryMode, setCategoryMode] = useState<"standard" | "custom">("standard");
  const [category, setCategory] = useState("Utilities");
  const [customCategory, setCustomCategory] = useState("");
  const [amount, setAmount] = useState("");
  const [billType, setBillType] = useState<BillType>("periodic");
  const [period, setPeriod] = useState<RecurrencePeriod>("month");
  const [dueDayOfMonth, setDueDayOfMonth] = useState("5");
  const [specificDueDate, setSpecificDueDate] = useState("2026-12-05");
  const [paymentMethod, setPaymentMethod] = useState("Visa Platinum (4242)");
  const [formSuccess, setFormSuccess] = useState(false);

  const handleMarkAsPaid = (id: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    togglePayBill(id);
  };

  const handleDeleteBill = (id: string, e?: React.MouseEvent) => {
    e?.stopPropagation();
    deleteBill(id);
  };

  // Filter bills
  const filteredBills = bills.filter((b) => {
    const calc = calculateDynamicStatus(b);
    const matchesSearch =
      b.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      b.category.toLowerCase().includes(searchQuery.toLowerCase());

    if (!matchesSearch) return false;

    if (activeTab === "overdue") return calc.status === "overdue";
    if (activeTab === "due_soon") return calc.status === "due_soon";
    if (activeTab === "periodic") return b.type === "periodic";
    if (activeTab === "non-periodic") return b.type === "non-periodic";
    return true;
  });

  // Open Edit Modal on Double Click / Right Click / Edit Button
  const handleOpenEditModal = (bill: BillItem) => {
    setEditingBill(bill);
    setBillNameMode("custom");
    setBillName(bill.name);
    setAmount(bill.amount.toString());
    if (STANDARD_CATEGORIES.includes(bill.category)) {
      setCategoryMode("standard");
      setCategory(bill.category);
      setCustomCategory("");
    } else {
      setCategoryMode("custom");
      setCustomCategory(bill.category);
    }
    setBillType(bill.type);
    if (bill.period) setPeriod(bill.period);
    if (bill.rawDate) {
      setSpecificDueDate(bill.rawDate);
      const parsedDay = new Date(bill.rawDate).getUTCDate();
      if (!isNaN(parsedDay)) setDueDayOfMonth(String(parsedDay));
    }
    setPaymentMethod(bill.paymentMethod);
    setFormSuccess(false);
    setIsAddModalOpen(true);
  };

  const handleOpenAddModal = () => {
    setEditingBill(null);
    setBillNameMode("custom");
    setBillName("");
    setAmount("");
    setCategoryMode("standard");
    setCategory("Utilities");
    setCustomCategory("");
    setBillType("periodic");
    setPeriod("month");
    setDueDayOfMonth("5");
    setSpecificDueDate("2026-12-05");
    setFormSuccess(false);
    setIsAddModalOpen(true);
  };

  const getOrdinalSuffix = (day: number) => {
    if (day >= 11 && day <= 13) return "th";
    if (day % 10 === 1) return "st";
    if (day % 10 === 2) return "nd";
    if (day % 10 === 3) return "rd";
    return "th";
  };

  const handleSaveBill = (e: React.FormEvent) => {
    e.preventDefault();
    if (!billName || !amount) return;

    const finalCategory = categoryMode === "custom" && customCategory ? customCategory : category;

    let formattedDueDate = "";
    let resolvedRawDate = specificDueDate;

    if (billType === "periodic") {
      if (period === "month") {
        const dayNum = Math.max(1, Math.min(31, parseInt(dueDayOfMonth, 10) || 1));
        formattedDueDate = `${dayNum}${getOrdinalSuffix(dayNum)} of every month`;
        const now = new Date();
        const year = now.getFullYear();
        const month = now.getMonth();
        const daysInCurrentMonth = new Date(year, month + 1, 0).getDate();
        const clampedDay = Math.min(dayNum, daysInCurrentMonth);
        const target = new Date(Date.UTC(year, month, clampedDay));
        if (target.getTime() < Date.UTC(year, month, now.getDate())) {
          const nextDaysInMonth = new Date(year, month + 2, 0).getDate();
          resolvedRawDate = new Date(Date.UTC(year, month + 1, Math.min(dayNum, nextDaysInMonth)))
            .toISOString()
            .slice(0, 10);
        } else {
          resolvedRawDate = target.toISOString().slice(0, 10);
        }
      } else {
        const d = new Date(specificDueDate);
        const monthName = d.toLocaleString("default", { month: "short" });
        const day = d.getDate();
        formattedDueDate = `${monthName} ${day}${getOrdinalSuffix(day)} every year`;
      }
    } else {
      const d = new Date(specificDueDate);
      formattedDueDate = d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
    }

    if (editingBill) {
      updateBill(editingBill.id, {
        name: billName,
        category: finalCategory,
        amount: parseFloat(amount),
        type: billType,
        period: billType === "periodic" ? period : undefined,
        dueDate: formattedDueDate,
        rawDate: resolvedRawDate,
        paymentMethod,
      });
    } else {
      addBill({
        name: billName,
        category: finalCategory,
        amount: parseFloat(amount),
        type: billType,
        period: billType === "periodic" ? period : undefined,
        dueDate: formattedDueDate,
        rawDate: resolvedRawDate,
        paymentMethod,
        status: "unpaid",
        iconName: billType === "periodic" ? "energy" : "bill",
        iconBg:
          billType === "periodic"
            ? "bg-[#00c957]/15 text-[#00c957]"
            : "bg-sky-500/15 text-sky-400",
      });
    }

    setFormSuccess(true);
    setTimeout(() => {
      setFormSuccess(false);
      setIsAddModalOpen(false);
      setEditingBill(null);
    }, 700);
  };

  return (
    <div className="flex min-h-screen bg-background text-foreground font-sans antialiased">
      <Sidebar />

      <div className="flex-1 pb-16 md:pl-[100px] flex flex-col min-w-0">
        <Header />

        <main className="flex-1 p-4 md:p-8 max-w-[1600px] mx-auto w-full space-y-6 animate-in fade-in-50 duration-500">
          {/* Page Header */}
          <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-white flex items-center gap-2.5">
                <Receipt className="w-6 h-6 text-[#00c957]" />
                Upcoming Bills
              </h1>
              <p className="text-xs text-muted-foreground mt-1">
                Home <span className="text-muted-foreground/40">&gt;</span> Upcoming Bills
                <span className="ml-3 text-[11px] text-[#00c957] font-medium hidden sm:inline">
                  Tip: Double-click any bill to edit it
                </span>
              </p>
            </div>

            <button
              onClick={handleOpenAddModal}
              className="flex items-center gap-2 bg-[#00c957] hover:bg-[#00b04c] text-black font-semibold text-xs px-5 py-2.5 rounded-full transition-all shadow-lg shadow-[#00c957]/20 hover:scale-[1.02] cursor-pointer"
            >
              <Plus className="w-4 h-4 stroke-[2.5]" />
              <span>Add New Bill</span>
            </button>
          </div>

          {/* 4 Summary Stat Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
            {/* Total Upcoming */}
            <div className="bg-black border border-white/[0.08] rounded-3xl p-6 flex flex-col justify-between hover:border-white/20 transition-all shadow-sm">
              <div className="flex items-center justify-between text-muted-foreground text-xs font-medium">
                <span>Total Upcoming</span>
                <Clock className="w-4 h-4 text-[#00c957]" />
              </div>
              <div className="my-3">
                <div className="text-2xl sm:text-3xl font-bold text-white tracking-tight">
                  {formatCurrency(totalUpcoming)}
                </div>
                <div className="flex items-center gap-1.5 text-xs text-[#00c957] mt-1 font-semibold">
                  <span>{bills.filter((b) => b.status !== "paid").length} active schedules</span>
                </div>
              </div>
              <div className="text-[11px] text-muted-foreground">Monthly total obligations</div>
            </div>

            {/* Overdue Highlight Card */}
            <div
              className={`bg-black border rounded-3xl p-6 flex flex-col justify-between transition-all shadow-sm ${
                overdueCount > 0
                  ? "border-rose-500/40 bg-rose-950/20"
                  : "border-white/[0.08] hover:border-white/20"
              }`}
            >
              <div className="flex items-center justify-between text-xs font-semibold text-rose-400">
                <span className="flex items-center gap-1.5">
                  <AlertCircle className="w-4 h-4" />
                  Passed Due Date (Overdue)
                </span>
              </div>
              <div className="my-3">
                <div className="text-2xl sm:text-3xl font-bold text-rose-400 tracking-tight">
                  {overdueCount} {overdueCount === 1 ? "Bill Overdue" : "Bills Overdue"}
                </div>
              </div>
              <div className="text-[11px] text-rose-400/80">Immediate settlement required</div>
            </div>

            {/* Due Soon Highlight Card */}
            <div
              className={`bg-black border rounded-3xl p-6 flex flex-col justify-between transition-all shadow-sm ${
                dueSoonCount > 0
                  ? "border-sky-500/40 bg-sky-950/20"
                  : "border-white/[0.08] hover:border-white/20"
              }`}
            >
              <div className="flex items-center justify-between text-xs font-semibold text-sky-400">
                <span className="flex items-center gap-1.5">
                  <AlertTriangle className="w-4 h-4" />
                  Due Soon (≤ 7 Days)
                </span>
              </div>
              <div className="my-3">
                <div className="text-2xl sm:text-3xl font-bold text-sky-400 tracking-tight">
                  {dueSoonCount} {dueSoonCount === 1 ? "Bill Due Soon" : "Bills Due Soon"}
                </div>
              </div>
              <div className="text-[11px] text-sky-400/80">Action required this week</div>
            </div>

            {/* Periodic Recurring */}
            <div className="bg-black border border-white/[0.08] rounded-3xl p-6 flex flex-col justify-between hover:border-white/20 transition-all shadow-sm">
              <div className="flex items-center justify-between text-muted-foreground text-xs font-medium">
                <span>Periodic (Recurring)</span>
                <RotateCw className="w-4 h-4 text-sky-400" />
              </div>
              <div className="my-3">
                <div className="text-2xl sm:text-3xl font-bold text-sky-400 tracking-tight">
                  {formatCurrency(periodicTotal)}
                </div>
                <div className="flex items-center gap-1.5 text-xs text-muted-foreground mt-1 font-semibold">
                  <span>Monthly &amp; Yearly auto-cycles</span>
                </div>
              </div>
              <div className="text-[11px] text-muted-foreground">Budget auto-allocation active</div>
            </div>
          </div>

          {/* Filter Tabs and Search Bar */}
          <div className="bg-black border border-white/[0.08] rounded-3xl p-4 flex flex-col sm:flex-row items-center justify-between gap-4 shadow-sm">
            <div className="flex items-center gap-1.5 overflow-x-auto w-full sm:w-auto">
              {[
                { id: "all", label: "All Bills", count: bills.length },
                { id: "overdue", label: "Overdue", count: overdueCount },
                { id: "due_soon", label: "Due Soon", count: dueSoonCount },
                { id: "periodic", label: "Periodic", count: bills.filter((b) => b.type === "periodic").length },
                { id: "non-periodic", label: "Non-Periodic", count: bills.filter((b) => b.type === "non-periodic").length },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setActiveTab(tab.id as typeof activeTab)}
                  className={`flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold whitespace-nowrap transition-all cursor-pointer ${
                    activeTab === tab.id
                      ? "bg-[#00c957] text-black shadow-sm shadow-[#00c957]/20"
                      : "text-muted-foreground hover:text-white hover:bg-white/5"
                  }`}
                >
                  <span>{tab.label}</span>
                  <span
                    className={`text-[10px] px-1.5 py-0.5 rounded-full font-bold ${
                      activeTab === tab.id ? "bg-black/20 text-black" : "bg-white/10 text-muted-foreground"
                    }`}
                  >
                    {tab.count}
                  </span>
                </button>
              ))}
            </div>

            <div className="w-full sm:w-72 relative">
              <input
                type="text"
                placeholder="Search bills by name or category..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-[#0a180e] border border-white/[0.08] focus:border-[#00c957] rounded-full pl-10 pr-4 py-2 text-xs text-white placeholder-muted-foreground outline-none transition-colors"
              />
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground pointer-events-none" />
            </div>
          </div>

          {/* Bills List Card */}
          <div className="bg-black border border-white/[0.08] rounded-3xl p-6 shadow-xl">
            <div className="flex items-center justify-between mb-4">
              <div>
                <h2 className="text-base font-bold text-white">Bill Schedules &amp; Commitments</h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Showing {filteredBills.length} bill items • Double-click any row to edit
                </p>
              </div>
            </div>

            {/* Desktop Table Column Header */}
            <div className="hidden md:grid grid-cols-12 items-center text-[11px] font-semibold uppercase tracking-wider text-muted-foreground px-4 py-2.5 border-b border-white/[0.08] mb-3">
              <div className="col-span-5">Bill Name &amp; Details</div>
              <div className="col-span-3 text-left pl-2">Due Date &amp; Dynamic Status</div>
              <div className="col-span-4 text-right pr-2">Amount &amp; Action</div>
            </div>

            {/* Bills List Rows */}
            <div className="space-y-2.5">
              {filteredBills.length === 0 ? (
                <div className="py-12 text-center">
                  <Receipt className="h-12 w-12 text-muted-foreground/40 mx-auto mb-3" />
                  <p className="text-sm font-semibold text-white">No Bills Found</p>
                  <p className="text-xs text-muted-foreground mt-1">
                    No bills match your current filter criteria.
                  </p>
                </div>
              ) : (
                filteredBills.map((bill) => {
                  const Icon = getFinanceIcon(bill.iconName);
                  const isPaid = bill.status === "paid";
                  const calc = calculateDynamicStatus(bill);
                  const isOverdue = !isPaid && calc.status === "overdue";
                  const isDueSoon = !isPaid && calc.status === "due_soon";

                  let rowClasses =
                    "bg-[#0a180e]/70 border-white/[0.06] hover:bg-[#101712] hover:border-white/[0.14]";
                  if (isPaid) {
                    rowClasses = "bg-[#0a180e]/50 border-white/[0.05] opacity-55";
                  } else if (isOverdue) {
                    rowClasses = "border-rose-500/35 bg-rose-950/20";
                  } else if (isDueSoon) {
                    rowClasses = "border-sky-500/35 bg-sky-950/20";
                  }

                  return (
                    <div
                      key={bill.id}
                      onContextMenu={(e) => {
                        e.preventDefault();
                        handleOpenEditModal(bill);
                      }}
                      onDoubleClick={() => handleOpenEditModal(bill)}
                      title="Right-click or double-click to edit this bill"
                      className={`grid grid-cols-1 md:grid-cols-12 items-center p-4 rounded-2xl border gap-4 cursor-pointer select-none transition-all ${rowClasses}`}
                    >
                      {/* Left: Icon, Name, Category, Badges */}
                      <div className="md:col-span-5 flex items-center gap-3.5 min-w-0">
                        <div
                          className={`p-3 rounded-xl shrink-0 border ${
                            isOverdue
                              ? "bg-rose-500/15 text-rose-400 border-rose-500/30"
                              : isDueSoon
                              ? "bg-sky-500/15 text-sky-400 border-sky-500/30"
                              : `${bill.iconBg} border-white/[0.08]`
                          }`}
                        >
                          <Icon className="h-5 w-5 stroke-[2]" />
                        </div>
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2 flex-wrap">
                            <h3
                              className={`text-sm font-semibold truncate ${
                                isPaid
                                  ? "line-through text-muted-foreground"
                                  : isOverdue
                                  ? "text-rose-400 font-extrabold"
                                  : isDueSoon
                                  ? "text-sky-400 font-bold"
                                  : "text-white"
                              }`}
                            >
                              {bill.name}
                            </h3>

                            {bill.type === "periodic" ? (
                              <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-sky-500/15 text-sky-400 border border-sky-500/25">
                                <RotateCw className="h-2.5 w-2.5" />
                                Periodic ({bill.period === "month" ? "Monthly" : "Yearly"})
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white/10 text-muted-foreground border border-white/10">
                                <CalendarDays className="h-2.5 w-2.5" />
                                Non-Periodic
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-muted-foreground flex items-center gap-2 mt-1 truncate">
                            <span className="text-white/80 font-medium">{bill.category}</span>
                            <span>•</span>
                            <span className="truncate">Payment: {bill.paymentMethod}</span>
                          </div>
                        </div>
                      </div>

                      {/* Middle: Due Date */}
                      <div className="md:col-span-3 text-left pl-2">
                        <div className="text-[10px] text-muted-foreground font-semibold uppercase tracking-wider">
                          Due Date
                        </div>
                        <div
                          className={`text-xs font-bold flex items-center gap-1.5 mt-0.5 ${
                            isPaid
                              ? "text-muted-foreground"
                              : isOverdue
                              ? "text-rose-400"
                              : isDueSoon
                              ? "text-sky-400"
                              : "text-white"
                          }`}
                        >
                          <Calendar
                            className={`h-3.5 w-3.5 ${
                              isOverdue
                                ? "text-rose-400"
                                : isDueSoon
                                ? "text-sky-400"
                                : "text-[#00c957]"
                            }`}
                          />
                          <span>{bill.dueDate}</span>
                        </div>

                        <div className="mt-1">
                          {isPaid ? (
                            <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-[#00c957]/15 text-[#00c957]">
                              <CheckCircle2 className="h-3 w-3" />
                              Paid
                            </span>
                          ) : isOverdue ? (
                            <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-rose-500/20 text-rose-400 animate-pulse">
                              <AlertCircle className="h-3 w-3 stroke-[2.5]" />
                              {calc.dynamicLabel}
                            </span>
                          ) : isDueSoon ? (
                            <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-sky-500/20 text-sky-400">
                              <AlertTriangle className="h-3 w-3 stroke-[2.5]" />
                              {calc.dynamicLabel}
                            </span>
                          ) : (
                            <span className="text-[11px] text-muted-foreground">{calc.dynamicLabel}</span>
                          )}
                        </div>
                      </div>

                      {/* Right: Amount & Actions */}
                      <div className="md:col-span-4 flex items-center justify-between md:justify-end gap-3 text-right">
                        <div className="text-right mr-1">
                          <div
                            className={`text-base font-bold ${
                              isPaid
                                ? "text-muted-foreground"
                                : isOverdue
                                ? "text-rose-400"
                                : isDueSoon
                                ? "text-sky-400"
                                : "text-white"
                            }`}
                          >
                            {formatCurrency(bill.amount)}
                          </div>
                          <div className="text-[11px] text-muted-foreground">
                            {bill.type === "periodic" ? (bill.period === "month" ? "/ month" : "/ year") : "one-time"}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5">
                          <button
                            onClick={(e) => {
                              e.stopPropagation();
                              handleOpenEditModal(bill);
                            }}
                            className="p-2 rounded-xl text-muted-foreground hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                            title="Edit Bill (or Double-click)"
                          >
                            <Edit3 className="h-4 w-4" />
                          </button>

                          <button
                            onClick={(e) => handleMarkAsPaid(bill.id, e)}
                            className={`flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-bold transition-all cursor-pointer ${
                              isPaid
                                ? "bg-white/10 text-muted-foreground hover:bg-white/15 hover:text-white"
                                : "bg-[#00c957] hover:bg-[#00b04c] text-black shadow-sm shadow-[#00c957]/20"
                            }`}
                          >
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            <span>{isPaid ? "Paid" : "Mark as Paid"}</span>
                          </button>

                          <button
                            onClick={(e) => handleDeleteBill(bill.id, e)}
                            className="p-2 rounded-xl text-rose-400 hover:bg-rose-500/20 transition-colors cursor-pointer"
                            title="Delete Bill"
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        </main>
      </div>

      {/* ================= ADD / EDIT BILL MODAL ================= */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm animate-in fade-in-0 duration-200">
          <div className="bg-[#050505] border border-white/10 rounded-3xl p-6 max-w-lg w-full max-h-[90vh] overflow-y-auto shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-4 border-b border-white/[0.08]">
              <div>
                <h3 className="text-base font-bold text-white flex items-center gap-2">
                  <Receipt className="h-5 w-5 text-[#00c957]" />
                  {editingBill ? "Edit Bill Schedule" : "Add New Upcoming Bill"}
                </h3>
                <p className="text-xs text-muted-foreground mt-0.5">
                  {editingBill
                    ? `Editing: ${editingBill.name}`
                    : "Configure your bill name, custom category, recurring period, and due date."}
                </p>
              </div>
              <button
                onClick={() => {
                  setIsAddModalOpen(false);
                  setEditingBill(null);
                }}
                className="p-2 rounded-xl text-muted-foreground hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {formSuccess && (
              <div className="p-3 rounded-2xl bg-[#00c957]/15 border border-[#00c957]/30 text-[#00c957] text-xs font-medium flex items-center gap-2">
                <Check className="h-4 w-4 stroke-[3]" />
                <span>{editingBill ? "Bill Updated Successfully!" : "Bill Created Successfully!"}</span>
              </div>
            )}

            <form onSubmit={handleSaveBill} className="space-y-4">
              {/* BILL NAME WITH CUSTOM OPTION */}
              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <label className="text-xs font-semibold text-white">Bill Name</label>
                  <div className="flex items-center gap-1.5 text-[11px]">
                    <button
                      type="button"
                      onClick={() => {
                        setBillNameMode("custom");
                        setBillName("");
                      }}
                      className={`px-2 py-0.5 rounded-full transition-colors cursor-pointer ${
                        billNameMode === "custom"
                          ? "bg-[#00c957]/15 text-[#00c957] font-bold"
                          : "text-muted-foreground hover:text-white"
                      }`}
                    >
                      Custom Name
                    </button>
                    <span className="text-white/20">•</span>
                    <button
                      type="button"
                      onClick={() => {
                        setBillNameMode("preset");
                        setBillName("Electricity & Power Utility");
                      }}
                      className={`px-2 py-0.5 rounded-full transition-colors cursor-pointer ${
                        billNameMode === "preset"
                          ? "bg-[#00c957]/15 text-[#00c957] font-bold"
                          : "text-muted-foreground hover:text-white"
                      }`}
                    >
                      Presets
                    </button>
                  </div>
                </div>

                {billNameMode === "preset" ? (
                  <select
                    value={billName}
                    onChange={(e) => setBillName(e.target.value)}
                    className="w-full bg-[#0a180e] border border-white/[0.08] focus:border-[#00c957] rounded-2xl px-4 py-2.5 text-xs text-white outline-none"
                  >
                    <option value="Electricity & Power Utility">Electricity &amp; Power Utility</option>
                    <option value="Apartment Rent">Apartment Rent</option>
                    <option value="Netflix & Spotify Media Bundle">Netflix &amp; Spotify Media Bundle</option>
                    <option value="High Speed Fiber Internet">High Speed Fiber Internet</option>
                    <option value="Municipal Water & Sanitation">Municipal Water &amp; Sanitation</option>
                    <option value="Car Insurance Comprehensive">Car Insurance Comprehensive</option>
                    <option value="Amazon Prime Annual Membership">Amazon Prime Annual Membership</option>
                    <option value="Gym & Fitness Membership">Gym &amp; Fitness Membership</option>
                  </select>
                ) : (
                  <input
                    type="text"
                    placeholder="Type any custom bill name here..."
                    required
                    value={billName}
                    onChange={(e) => setBillName(e.target.value)}
                    className="w-full bg-[#0a180e] border border-white/[0.08] focus:border-[#00c957] rounded-2xl px-4 py-2.5 text-xs text-white placeholder-muted-foreground outline-none transition-colors"
                  />
                )}
              </div>

              {/* Amount and Category */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-white mb-1.5">
                    Amount ({currencySymbol}) <span className="text-rose-400">*</span>
                  </label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-xs font-bold text-[#00c957]">
                      {currencySymbol}
                    </span>
                    <input
                      type="number"
                      step="0.01"
                      min="1"
                      placeholder="e.g. 500.00"
                      required
                      value={amount}
                      onChange={(e) => setAmount(e.target.value)}
                      className="w-full bg-[#0a180e] border border-white/[0.08] focus:border-[#00c957] rounded-2xl pl-8 pr-4 py-2.5 text-xs text-white placeholder-muted-foreground outline-none transition-colors"
                    />
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold text-white mb-1.5">Category</label>
                  <select
                    value={categoryMode === "custom" ? "custom_choice" : category}
                    onChange={(e) => {
                      if (e.target.value === "custom_choice") {
                        setCategoryMode("custom");
                      } else {
                        setCategoryMode("standard");
                        setCategory(e.target.value);
                      }
                    }}
                    className="w-full bg-[#0a180e] border border-white/[0.08] focus:border-[#00c957] rounded-2xl px-4 py-2.5 text-xs text-white outline-none"
                  >
                    <option value="Utilities">Utilities</option>
                    <option value="Housing">Housing</option>
                    <option value="Entertainment">Entertainment</option>
                    <option value="Insurance">Insurance</option>
                    <option value="Subscription">Subscription</option>
                    <option value="Healthcare">Healthcare</option>
                    <option value="Services">Services</option>
                    <option value="custom_choice">Custom Category...</option>
                  </select>
                </div>
              </div>

              {/* Custom Category Input */}
              {categoryMode === "custom" && (
                <div className="p-3 rounded-2xl bg-[#0a180e] border border-[#00c957]/30 space-y-1 animate-in fade-in-0 duration-200">
                  <label className="block text-[11px] font-semibold text-[#00c957]">
                    Type Custom Category Name
                  </label>
                  <input
                    type="text"
                    placeholder="e.g. Software SaaS, Pet Care, Education, Investments"
                    value={customCategory}
                    onChange={(e) => setCustomCategory(e.target.value)}
                    className="w-full bg-black border border-white/10 focus:border-[#00c957] rounded-xl px-3 py-2 text-xs text-white placeholder-muted-foreground outline-none"
                  />
                </div>
              )}

              {/* BILL TYPE SELECTION: Periodic vs Non-Periodic */}
              <div className="pt-2">
                <label className="block text-xs font-semibold text-white mb-2">Select Bill Type</label>
                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => setBillType("periodic")}
                    className={`flex items-center justify-center gap-2 p-3 rounded-2xl text-xs font-bold border transition-all cursor-pointer ${
                      billType === "periodic"
                        ? "bg-[#00c957] text-black border-[#00c957] shadow-lg shadow-[#00c957]/20"
                        : "bg-[#0a180e] text-muted-foreground border-white/[0.08] hover:text-white"
                    }`}
                  >
                    <RotateCw className="h-4 w-4 stroke-[2.5]" />
                    <span>Periodic Bill</span>
                  </button>

                  <button
                    type="button"
                    onClick={() => setBillType("non-periodic")}
                    className={`flex items-center justify-center gap-2 p-3 rounded-2xl text-xs font-bold border transition-all cursor-pointer ${
                      billType === "non-periodic"
                        ? "bg-[#00c957] text-black border-[#00c957] shadow-lg shadow-[#00c957]/20"
                        : "bg-[#0a180e] text-muted-foreground border-white/[0.08] hover:text-white"
                    }`}
                  >
                    <CalendarDays className="h-4 w-4 stroke-[2.5]" />
                    <span>Non-Periodic Bill</span>
                  </button>
                </div>
              </div>

              {/* PERIODIC BILL OPTIONS */}
              {billType === "periodic" && (
                <div className="p-4 rounded-2xl bg-[#0a180e] border border-white/[0.08] space-y-3.5 animate-in fade-in-0 duration-200">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#00c957] mb-1.5">
                      Select Recurrence Period
                    </label>
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => setPeriod("month")}
                        className={`py-2 px-3 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                          period === "month"
                            ? "bg-[#00c957]/15 border-[#00c957] text-[#00c957] font-bold"
                            : "bg-black border-white/10 text-muted-foreground hover:text-white"
                        }`}
                      >
                        Month (Monthly Bill)
                      </button>
                      <button
                        type="button"
                        onClick={() => setPeriod("year")}
                        className={`py-2 px-3 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                          period === "year"
                            ? "bg-[#00c957]/15 border-[#00c957] text-[#00c957] font-bold"
                            : "bg-black border-white/10 text-muted-foreground hover:text-white"
                        }`}
                      >
                        Year (Yearly Bill)
                      </button>
                    </div>
                  </div>

                  {period === "month" ? (
                    <div>
                      <label className="block text-xs font-semibold text-white mb-1.5">
                        Due Day of Every Month
                      </label>
                      <select
                        value={dueDayOfMonth}
                        onChange={(e) => setDueDayOfMonth(e.target.value)}
                        className="w-full bg-black border border-white/10 focus:border-[#00c957] rounded-xl px-3.5 py-2 text-xs text-white outline-none"
                      >
                        <option value="1">1st of the month</option>
                        <option value="5">5th of the month</option>
                        <option value="10">10th of the month</option>
                        <option value="15">15th of the month</option>
                        <option value="20">20th of the month</option>
                        <option value="25">25th of the month</option>
                        <option value="28">28th of the month</option>
                        <option value="30">Last day of the month</option>
                      </select>
                    </div>
                  ) : (
                    <div>
                      <label className="block text-xs font-semibold text-white mb-1.5">
                        Annual Due Date (Yearly)
                      </label>
                      <input
                        type="date"
                        required
                        value={specificDueDate}
                        onChange={(e) => setSpecificDueDate(e.target.value)}
                        className="w-full bg-black border border-white/10 focus:border-[#00c957] rounded-xl px-3.5 py-2 text-xs text-white outline-none"
                      />
                    </div>
                  )}
                </div>
              )}

              {/* NON-PERIODIC BILL OPTION */}
              {billType === "non-periodic" && (
                <div className="p-4 rounded-2xl bg-sky-950/20 border border-sky-500/30 space-y-2 animate-in fade-in-0 duration-200">
                  <label className="block text-[11px] font-semibold text-sky-400">
                    Select One-Time Due Date
                  </label>
                  <input
                    type="date"
                    required
                    value={specificDueDate}
                    onChange={(e) => setSpecificDueDate(e.target.value)}
                    className="w-full bg-black border border-white/10 focus:border-sky-400 rounded-xl px-3.5 py-2 text-xs text-white outline-none"
                  />
                  <p className="text-[11px] text-muted-foreground">
                    This bill will only be scheduled for payment once on this selected date.
                  </p>
                </div>
              )}

              {/* Payment Method */}
              <div>
                <label className="block text-xs font-semibold text-white mb-1.5">
                  Payment Account
                </label>
                <select
                  value={paymentMethod}
                  onChange={(e) => setPaymentMethod(e.target.value)}
                  className="w-full bg-[#0a180e] border border-white/[0.08] focus:border-[#00c957] rounded-2xl px-4 py-2.5 text-xs text-white outline-none"
                >
                  <option>Visa Platinum (4242)</option>
                  <option>JPMorgan Chase Checking (8832)</option>
                  <option>City Bank Account</option>
                  <option>Cash Reserve</option>
                </select>
              </div>

              {/* Submit Button */}
              <div className="pt-4 border-t border-white/[0.08] flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setIsAddModalOpen(false);
                    setEditingBill(null);
                  }}
                  className="px-4 py-2 rounded-full text-xs font-semibold text-muted-foreground hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex items-center gap-2 bg-[#00c957] hover:bg-[#00b04c] text-black font-bold text-xs px-5 py-2.5 rounded-full transition-all shadow-lg shadow-[#00c957]/20 cursor-pointer"
                >
                  {formSuccess ? (
                    <>
                      <Check className="h-4 w-4 stroke-[3]" />
                      {editingBill ? "Bill Updated!" : "Bill Created Successfully!"}
                    </>
                  ) : (
                    <>
                      <Check className="h-4 w-4 stroke-[3]" />
                      {editingBill ? "Update Bill" : "Save & Schedule Bill"}
                    </>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
