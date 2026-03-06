"use client";
import { useState, useEffect } from "react";
import Button from "@/components/ui/Button";
import MiniStatCard from "@/components/ui/MiniStatCard";
import Badge from "@/components/ui/Badge";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import type { FsRiderTransaction } from "@/lib/firestoreDb";
import type { StatusType } from "@/types";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { fetchSalary } from "@/store/slices/salarySlice";
import SfykeaLoader from "@/components/ui/SfykeaLoader";

const statusMap: Record<string, StatusType> = {
  paid: "completed",
  pending: "pending",
};

export default function SalaryClient() {
  const dispatch = useAppDispatch();
  const { items: transactions, loading, loaded } = useAppSelector((s) => s.salary);

  useEffect(() => {
    dispatch(fetchSalary());
  }, [dispatch]);

  const [tab, setTab] = useState("all");
  const filtered = transactions.filter(
    (s) => tab === "all" || (s.status || "").toLowerCase() === tab
  );
  const totalPaid = transactions
    .filter((s) => (s.status || "").toLowerCase() === "paid")
    .reduce((sum, s) => sum + (Number(s.netPay || s.amount) || 0), 0);
  const pendingCount = transactions.filter(
    (s) => (s.status || "").toLowerCase() === "pending"
  ).length;

  if (loading && !loaded) return <SfykeaLoader />;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-text-main tracking-tight">Riders Salary & CA</h1>
          <p className="text-sm text-text-muted font-medium mt-1">
            Manage monthly salary and commission accounts
          </p>
        </div>
        <Button variant="primary" icon="Download">Export Payroll</Button>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MiniStatCard
          icon="Banknote"
          color="emerald"
          label="Total Paid"
          value={`AED ${totalPaid.toLocaleString()}`}
        />
        <MiniStatCard icon="Clock" color="amber" label="Pending" value={pendingCount} />
        <MiniStatCard icon="Bike" color="blue" label="Total Records" value={transactions.length} />
        <MiniStatCard
          icon="DollarSign"
          color="purple"
          label="Paid Records"
          value={transactions.length - pendingCount}
        />
      </div>

      <div className="flex gap-2">
        {["all", "paid", "pending"].map((t) => (
          <button
            key={t}
            onClick={() => setTab(t)}
            className={`px-4 py-2 rounded-full text-sm font-semibold transition-all cursor-pointer ${
              tab === t
                ? "bg-primary text-white shadow-sm"
                : "bg-white border border-slate-200 text-slate-600 hover:border-primary hover:text-primary"
            }`}
          >
            {t.charAt(0).toUpperCase() + t.slice(1)}
          </button>
        ))}
      </div>

      <div className="bg-white rounded-2xl border border-border-light shadow-sm overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Rider</TableHead>
              <TableHead>Month</TableHead>
              <TableHead align="right">Base Salary</TableHead>
              <TableHead align="right">Commission</TableHead>
              <TableHead align="right">Bonuses</TableHead>
              <TableHead align="right">Deductions</TableHead>
              <TableHead align="right">Net Pay</TableHead>
              <TableHead align="center">Jobs</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell>
                  <span className="text-text-muted">No salary records found</span>
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((s) => (
                <TableRow key={s.id}>
                  <TableCell>
                    <span className="text-sm font-semibold text-text-main">
                      {s.riderName || "—"}
                    </span>
                  </TableCell>
                  <TableCell>
                    <span className="text-sm text-text-muted">{s.month || "—"}</span>
                  </TableCell>
                  <TableCell align="right">
                    <span className="text-sm text-text-main">
                      AED {Number(s.baseSalary || 0).toLocaleString()}
                    </span>
                  </TableCell>
                  <TableCell align="right">
                    <span className="text-sm text-emerald-600 font-semibold">
                      +AED {s.commissionEarned ?? 0}
                    </span>
                  </TableCell>
                  <TableCell align="right">
                    <span className="text-sm text-blue-600">+AED {s.bonuses ?? 0}</span>
                  </TableCell>
                  <TableCell align="right">
                    <span className="text-sm text-red-500">
                      {Number(s.deductions) > 0 ? `-AED ${s.deductions}` : "—"}
                    </span>
                  </TableCell>
                  <TableCell align="right">
                    <span className="font-bold text-text-main">
                      AED {Number(s.netPay || s.amount || 0).toLocaleString()}
                    </span>
                  </TableCell>
                  <TableCell align="center">
                    <span className="font-bold text-text-main">{s.jobsCompleted ?? "—"}</span>
                  </TableCell>
                  <TableCell>
                    <Badge status={statusMap[(s.status || "").toLowerCase()] || "pending"}>
                      {s.status || "pending"}
                    </Badge>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
