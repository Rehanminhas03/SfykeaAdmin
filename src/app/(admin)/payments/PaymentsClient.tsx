"use client";

import { useEffect, useState, useMemo } from "react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import SfykeaLoader from "@/components/ui/SfykeaLoader";
import Button from "@/components/ui/Button";
import MiniStatCard from "@/components/ui/MiniStatCard";
import FilterBar from "@/components/ui/FilterBar";
import Badge from "@/components/ui/Badge";
import Pagination from "@/components/ui/Pagination";
import DetailDrawer, { DrawerSection, DrawerInfoRow } from "@/components/ui/DetailDrawer";
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from "@/components/ui/Table";
import { iconMap } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { exportToCSV } from "@/lib/export";
import {
  transformBookingToPayment,
  computePaymentStats,
  computeRevenueBars,
  paginationMeta,
} from "@/lib/transforms";
import type { UIPayment } from "@/lib/transforms";
import type { StatusType } from "@/types";
import { fetchBookings } from "@/store/slices/bookingsSlice";

const PAGE_SIZE = 200;

const FILTER_TABS = [
  { label: "All", value: "all" },
  { label: "Completed", value: "completed" },
  { label: "Pending", value: "pending" },
  { label: "Cancelled", value: "cancelled" },
];

const STATUS_STYLES: Record<string, { bg: string; text: string; label: string }> = {
  completed: { bg: "bg-emerald-50", text: "text-emerald-600", label: "Completed" },
  pending: { bg: "bg-amber-50", text: "text-amber-600", label: "Pending" },
  cancelled: { bg: "bg-red-50", text: "text-red-600", label: "Cancelled" },
};

export default function PaymentsClient() {
  const dispatch = useAppDispatch();
  const bookingsState = useAppSelector((s) => s.bookings);

  useEffect(() => {
    dispatch(fetchBookings());
  }, [dispatch]);

  const isLoading = bookingsState.loading && !bookingsState.loaded;

  const { transactions, stats, paymentMethods, revenueBars, pagination } = useMemo(() => {
    const allPayments = bookingsState.items.map(transformBookingToPayment);
    const sorted = [...allPayments].sort((a, b) => {
      const dateA = new Date(a.date).getTime();
      const dateB = new Date(b.date).getTime();
      return dateB - dateA;
    });
    const { stats: s, methods } = computePaymentStats(sorted);
    const pagePayments = sorted.slice(0, PAGE_SIZE);
    const bars = computeRevenueBars(bookingsState.items);
    const pg = paginationMeta(allPayments.length, 1, PAGE_SIZE);
    return { transactions: pagePayments, stats: s, paymentMethods: methods, revenueBars: bars, pagination: pg };
  }, [bookingsState.items]);

  const [activeTab, setActiveTab] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [chartPeriod, setChartPeriod] = useState("7d");
  const [selected, setSelected] = useState<UIPayment | null>(null);
  const [showPayoutModal, setShowPayoutModal] = useState(false);

  if (isLoading) return <SfykeaLoader />;

  const filteredTransactions =
    activeTab === "all"
      ? transactions
      : transactions.filter((t) => t.status === activeTab);

  const EyeIcon = iconMap["Eye"];
  const CreditCardIcon = iconMap["CreditCard"];

  const payoutRows = useMemo(() => {
    const map = new Map<string, { bookings: number; total: number }>();
    for (const t of transactions) {
      if (t.status !== "completed") continue;
      const partner = t.detail.partner || "Unknown";
      const amt = parseFloat(t.amount.replace("₨", "").replace(/,/g, "")) || 0;
      const existing = map.get(partner) || { bookings: 0, total: 0 };
      map.set(partner, { bookings: existing.bookings + 1, total: existing.total + amt });
    }
    return [...map.entries()]
      .map(([partner, d]) => ({ partner, bookings: d.bookings, total: d.total, payout: d.total * 0.85 }))
      .sort((a, b) => b.payout - a.payout);
  }, [transactions]);

  const grandPayout = payoutRows.reduce((s, r) => s + r.payout, 0);
  const grandBookings = payoutRows.reduce((s, r) => s + r.bookings, 0);

  function handleExportReport() {
    const today = new Date().toISOString().slice(0, 10);
    exportToCSV(filteredTransactions, [
      { header: "Transaction ID", accessor: (p) => p.detail.transactionRef },
      { header: "Booking ID", accessor: (p) => p.detail.bookingId },
      { header: "Customer", accessor: (p) => p.customer.name },
      { header: "Service", accessor: (p) => p.service },
      { header: "Area", accessor: (p) => p.detail.area },
      { header: "Partner", accessor: (p) => p.detail.partner },
      { header: "Amount", accessor: (p) => p.amount },
      { header: "Platform Fee", accessor: (p) => p.detail.platformFee },
      { header: "Partner Payout", accessor: (p) => p.detail.partnerPayout },
      { header: "Method", accessor: (p) => p.method },
      { header: "Date", accessor: (p) => p.date },
      { header: "Status", accessor: (p) => p.status },
    ], `payments-report-${today}.csv`);
  }

  function handleExportPayout() {
    const today = new Date().toISOString().slice(0, 10);
    exportToCSV(payoutRows, [
      { header: "Partner", accessor: (r) => r.partner },
      { header: "Completed Bookings", accessor: (r) => r.bookings },
      { header: "Total Revenue", accessor: (r) => `PKR ${Math.round(r.total).toLocaleString()}` },
      { header: "Payout (85%)", accessor: (r) => `PKR ${Math.round(r.payout).toLocaleString()}` },
    ], `payout-report-${today}.csv`);
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-text-main tracking-tight">
            Payments & Transactions
          </h1>
          <p className="text-sm text-text-muted font-medium mt-1">
            Monitor revenue, transactions, and payouts
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="secondary" icon="Download" onClick={handleExportReport}>Export Report</Button>
          <Button variant="primary" icon="CreditCard" onClick={() => setShowPayoutModal(true)}>Process Payouts</Button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white p-5 rounded-2xl border border-border-light shadow-sm">
          <div className="flex items-center gap-4">
            <div className="size-12 rounded-xl bg-gradient-to-br from-emerald-50 to-emerald-100 flex items-center justify-center text-emerald-600">
              {iconMap["TrendingUp"] && <iconMap.TrendingUp size={22} />}
            </div>
            <div>
              <p className="text-xs font-semibold text-text-muted uppercase tracking-wide">Total Revenue</p>
              <p className="text-2xl font-black text-text-main tracking-tight">{stats.totalRevenue}</p>
              <span className="text-emerald-600 text-xs font-bold">{stats.revenueTrend}</span>
            </div>
          </div>
        </div>
        <MiniStatCard icon="Receipt" color="blue" label={stats.transactionsLabel} value={stats.transactions} />
        <MiniStatCard icon="Percent" color="purple" label={stats.platformFeeLabel} value={stats.platformFee} />
        <MiniStatCard icon="Clock" color="amber" label={stats.pendingPayoutsLabel} value={stats.pendingPayouts} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-white rounded-2xl border border-border-light shadow-sm p-6">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="font-bold text-text-main text-lg">Revenue Overview</h3>
              <p className="text-sm text-slate-500">Daily transaction volume</p>
            </div>
            <div className="flex gap-2">
              {[
                { label: "7 Days", value: "7d" },
                { label: "30 Days", value: "30d" },
                { label: "90 Days", value: "90d" },
              ].map((period) => (
                <button
                  key={period.value}
                  onClick={() => setChartPeriod(period.value)}
                  className={cn(
                    "px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer",
                    chartPeriod === period.value
                      ? "bg-primary text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  )}
                >
                  {period.label}
                </button>
              ))}
            </div>
          </div>
          <div className="h-64 flex items-end justify-between gap-2 px-4">
            {revenueBars.map((bar) => (
              <div key={bar.day} className="flex-1 flex flex-col items-center gap-2">
                <div
                  className={cn(
                    "w-full rounded-t-lg transition-all",
                    bar.isActive
                      ? "bg-primary shadow-lg shadow-blue-500/30"
                      : "bg-blue-500"
                  )}
                  style={{ height: `${bar.height}%` }}
                />
                <span
                  className={cn(
                    "text-[10px] font-medium",
                    bar.isActive ? "text-primary font-bold" : "text-slate-400"
                  )}
                >
                  {bar.day}
                </span>
              </div>
            ))}
          </div>
        </div>

        <div className="lg:col-span-4 bg-white rounded-2xl border border-border-light shadow-sm p-6">
          <h3 className="font-bold text-text-main text-lg mb-6">Payment Methods</h3>
          <div className="space-y-4">
            {paymentMethods.map((method) => {
              const MethodIcon = iconMap[method.icon];
              return (
                <div key={method.name} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl">
                  <div className="flex items-center gap-3">
                    <div className={`size-10 rounded-lg ${method.iconBg} flex items-center justify-center ${method.iconColor}`}>
                      {MethodIcon && <MethodIcon size={20} />}
                    </div>
                    <div>
                      <p className="font-semibold text-text-main text-sm">{method.name}</p>
                      <p className="text-[11px] text-slate-400">{method.subtitle}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="font-bold text-text-main">{method.percentage}%</p>
                    <p className="text-[10px] text-slate-400">{method.amount}</p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      </div>

      <FilterBar tabs={FILTER_TABS} activeTab={activeTab} onTabChange={setActiveTab}>
        <input
          type="date"
          className="px-3 py-2 border border-border-light rounded-lg text-xs font-medium text-text-muted bg-white focus:outline-none focus:border-primary"
        />
        <select className="px-3 py-2 border border-border-light rounded-lg text-xs font-medium text-text-muted bg-white focus:outline-none focus:border-primary appearance-none cursor-pointer">
          <option>All Methods</option>
          <option>Digital Wallet</option>
          <option>Cash</option>
          <option>Bank Transfer</option>
        </select>
      </FilterBar>

      <div className="bg-white rounded-2xl border border-border-light shadow-sm overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Transaction ID</TableHead>
              <TableHead>Customer</TableHead>
              <TableHead>Service</TableHead>
              <TableHead align="right">Amount</TableHead>
              <TableHead>Method</TableHead>
              <TableHead>Date</TableHead>
              <TableHead>Status</TableHead>
              <TableHead align="center">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredTransactions.map((txn) => {
              const MethodIcon = iconMap[txn.methodIcon];
              return (
                <TableRow key={txn.id} onClick={() => setSelected(txn)} className="cursor-pointer">
                  <TableCell>
                    <span className="text-sm font-bold text-primary">{txn.id.slice(0, 10)}</span>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <div
                        className={`size-9 rounded-full bg-gradient-to-br ${txn.customer.avatarColor} flex items-center justify-center text-white text-xs font-bold shadow-sm`}
                      >
                        {txn.customer.initials}
                      </div>
                      <span className="text-sm font-semibold text-text-main">
                        {txn.customer.name}
                      </span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <span className="text-sm font-medium text-text-main">{txn.service}</span>
                  </TableCell>
                  <TableCell align="right">
                    <span className="text-sm font-bold text-text-main">{txn.amount}</span>
                  </TableCell>
                  <TableCell>
                    <div className="flex items-center gap-2">
                      {MethodIcon && <MethodIcon size={16} className="text-slate-400" />}
                      <span className="text-sm font-medium text-slate-600 capitalize">{txn.method}</span>
                    </div>
                  </TableCell>
                  <TableCell>
                    <span className="text-sm text-text-main">{txn.date}</span>
                  </TableCell>
                  <TableCell>
                    <Badge status={txn.status as StatusType} />
                  </TableCell>
                  <TableCell align="center">
                    <div className="flex items-center justify-center opacity-0 group-hover:opacity-100 transition-opacity">
                      <button onClick={(e) => { e.stopPropagation(); setSelected(txn); }} className="p-1.5 rounded-lg text-slate-400 hover:text-primary hover:bg-blue-50 transition-colors cursor-pointer">
                        <EyeIcon size={16} />
                      </button>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>

        <Pagination
          currentPage={currentPage}
          totalPages={pagination.totalPages}
          totalItems={pagination.totalItems}
          itemsPerPage={pagination.itemsPerPage}
          onPageChange={setCurrentPage}
        />
      </div>

      {showPayoutModal && (
        <div className="fixed inset-0 bg-black/40 z-50 flex items-start justify-center overflow-y-auto py-16 px-4">
          <div className="bg-white rounded-2xl p-6 w-full max-w-2xl shadow-2xl">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-xl font-black text-text-main">Process Payouts</h2>
                <p className="text-sm text-text-muted mt-1">Partner payout breakdown for completed transactions</p>
              </div>
              <button
                onClick={() => setShowPayoutModal(false)}
                className="size-9 rounded-xl bg-slate-100 hover:bg-slate-200 flex items-center justify-center transition-colors cursor-pointer"
              >
                <span className="text-slate-500 font-bold text-lg leading-none">×</span>
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4 mb-6">
              <div className="bg-blue-50 rounded-xl p-4">
                <p className="text-xs font-semibold text-blue-500 uppercase tracking-wide mb-1">Completed Bookings</p>
                <p className="text-2xl font-black text-blue-700">{grandBookings.toLocaleString()}</p>
              </div>
              <div className="bg-emerald-50 rounded-xl p-4">
                <p className="text-xs font-semibold text-emerald-600 uppercase tracking-wide mb-1">Total Payout</p>
                <p className="text-2xl font-black text-emerald-700">PKR {Math.round(grandPayout).toLocaleString()}</p>
              </div>
            </div>

            <div className="border border-border-light rounded-xl overflow-hidden mb-6">
              <table className="w-full">
                <thead className="bg-slate-50 border-b border-border-light">
                  <tr>
                    <th className="text-left px-4 py-3 text-xs font-bold text-text-muted uppercase tracking-wide">Partner</th>
                    <th className="text-right px-4 py-3 text-xs font-bold text-text-muted uppercase tracking-wide">Bookings</th>
                    <th className="text-right px-4 py-3 text-xs font-bold text-text-muted uppercase tracking-wide">Total Revenue</th>
                    <th className="text-right px-4 py-3 text-xs font-bold text-text-muted uppercase tracking-wide">Payout (85%)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-50">
                  {payoutRows.length === 0 ? (
                    <tr>
                      <td colSpan={4} className="text-center py-8 text-sm text-text-muted">No completed transactions found</td>
                    </tr>
                  ) : payoutRows.map((row) => (
                    <tr key={row.partner} className="hover:bg-slate-50 transition-colors">
                      <td className="px-4 py-3 text-sm font-semibold text-text-main">{row.partner}</td>
                      <td className="px-4 py-3 text-sm text-text-main text-right">{row.bookings.toLocaleString()}</td>
                      <td className="px-4 py-3 text-sm text-text-main text-right">PKR {Math.round(row.total).toLocaleString()}</td>
                      <td className="px-4 py-3 text-sm font-bold text-emerald-600 text-right">PKR {Math.round(row.payout).toLocaleString()}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            <div className="flex gap-3 justify-end">
              <Button variant="ghost" onClick={() => setShowPayoutModal(false)}>Close</Button>
              <Button variant="secondary" icon="Download" onClick={handleExportPayout}>Export Payout Report</Button>
            </div>
          </div>
        </div>
      )}

      <DetailDrawer isOpen={!!selected} onClose={() => setSelected(null)} title="Transaction Details"
        footer={selected && (
          <div className="flex gap-2">
            {selected.status === "pending" && (
              <button className="flex-1 py-2.5 bg-red-50 border border-red-200 text-red-600 rounded-xl font-bold text-sm hover:bg-red-100 transition-colors cursor-pointer">Cancel</button>
            )}
            <button className="flex-1 py-2.5 bg-primary text-white rounded-xl font-bold text-sm hover:brightness-110 transition-all cursor-pointer shadow-lg shadow-blue-500/20">
              {selected.status === "cancelled" ? "Issue Refund" : "View Receipt"}
            </button>
          </div>
        )}
      >
        {selected && (() => {
          const statusStyle = STATUS_STYLES[selected.status] || STATUS_STYLES.pending;
          return (
            <>
              <section>
                <div className="flex items-center gap-4 mb-4">
                  <div className={`size-14 rounded-2xl bg-gradient-to-br ${selected.customer.avatarColor} flex items-center justify-center text-white font-bold text-lg shadow-lg`}>{selected.customer.initials}</div>
                  <div>
                    <h3 className="text-lg font-bold text-text-main leading-none">{selected.customer.name}</h3>
                    <p className="text-sm text-slate-400 mt-1">{selected.service}</p>
                    <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase mt-1 ${statusStyle.bg} ${statusStyle.text}`}>
                      {statusStyle.label}
                    </span>
                  </div>
                </div>
              </section>

              <DrawerSection title="Transaction Info">
                <div className="bg-slate-50 rounded-xl p-3">
                  <DrawerInfoRow label="Transaction ID" value={<span className="text-primary font-bold">{selected.id.slice(0, 10)}</span>} />
                  <DrawerInfoRow label="Booking ID" value={<span className="text-primary font-bold">{selected.detail.bookingId}</span>} />
                  <DrawerInfoRow label="Date" value={selected.date} />
                  <DrawerInfoRow label="Partner" value={selected.detail.partner} />
                  <DrawerInfoRow label="Area" value={selected.detail.area} />
                </div>
              </DrawerSection>

              <DrawerSection title="Payment Method">
                <div className="flex items-center gap-3 p-3 bg-slate-50 rounded-xl">
                  {CreditCardIcon && <CreditCardIcon size={20} className="text-slate-400" />}
                  <div>
                    <p className="text-sm font-bold text-text-main capitalize">{selected.method}</p>
                    {selected.detail.cardLast4 && (
                      <p className="text-[11px] text-slate-400">**** **** **** {selected.detail.cardLast4}</p>
                    )}
                    {selected.detail.walletType && (
                      <p className="text-[11px] text-slate-400">{selected.detail.walletType}</p>
                    )}
                  </div>
                </div>
                <p className="text-[10px] text-slate-400 mt-2">Ref: {selected.detail.transactionRef}</p>
              </DrawerSection>

              <DrawerSection title="Amount Breakdown">
                <div className="space-y-2">
                  <div className="flex justify-between items-center p-3 bg-slate-50 rounded-xl">
                    <span className="text-sm text-slate-600">Subtotal</span>
                    <span className="text-sm font-bold text-text-main">{selected.detail.subtotal}</span>
                  </div>
                  <div className="flex justify-between items-center p-3 bg-blue-50 rounded-xl">
                    <span className="text-sm text-blue-700">Platform Fee (15%)</span>
                    <span className="text-sm font-bold text-blue-700">{selected.detail.platformFee}</span>
                  </div>
                  <div className="flex justify-between items-center p-3 bg-emerald-50 rounded-xl">
                    <span className="text-sm text-emerald-700">Partner Payout</span>
                    <span className="text-sm font-bold text-emerald-700">{selected.detail.partnerPayout}</span>
                  </div>
                </div>
              </DrawerSection>
            </>
          );
        })()}
      </DetailDrawer>
    </div>
  );
}
