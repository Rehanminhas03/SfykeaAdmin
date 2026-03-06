"use client";
import { useState, useEffect } from "react";
import MiniStatCard from "@/components/ui/MiniStatCard";
import Badge from "@/components/ui/Badge";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import type { FsLeave } from "@/lib/firestoreDb";
import type { StatusType } from "@/types";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { fetchLeaves } from "@/store/slices/leavesSlice";
import SfykeaLoader from "@/components/ui/SfykeaLoader";

const statusMap: Record<string, StatusType> = {
  approved: "completed",
  pending: "pending",
  rejected: "cancelled",
};

function fmtDate(ts?: string) {
  if (!ts) return "—";
  return ts.split("T")[0] || ts.split(".")[0];
}

export default function LeavesClient() {
  const dispatch = useAppDispatch();
  const { items: leaves, loading, loaded } = useAppSelector((s) => s.leaves);

  useEffect(() => {
    dispatch(fetchLeaves());
  }, [dispatch]);

  const [tab, setTab] = useState("all");
  const filtered = leaves.filter(
    (l) => tab === "all" || (l.status || "").toLowerCase() === tab
  );
  const pending = leaves.filter((l) => (l.status || "").toLowerCase() === "pending").length;
  const approved = leaves.filter((l) => (l.status || "").toLowerCase() === "approved").length;
  const rejected = leaves.filter((l) => (l.status || "").toLowerCase() === "rejected").length;

  if (loading && !loaded) return <SfykeaLoader />;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-text-main tracking-tight">Leaves</h1>
          <p className="text-sm text-text-muted font-medium mt-1">Manage rider leave requests</p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MiniStatCard icon="CalendarX" color="amber" label="Pending" value={pending} />
        <MiniStatCard icon="CheckCircle" color="emerald" label="Approved" value={approved} />
        <MiniStatCard icon="XCircle" color="red" label="Rejected" value={rejected} />
        <MiniStatCard icon="Bike" color="purple" label="Total Requests" value={leaves.length} />
      </div>

      <div className="flex gap-2">
        {["all", "pending", "approved", "rejected"].map((t) => (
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
              <TableHead>Type</TableHead>
              <TableHead>From</TableHead>
              <TableHead>To</TableHead>
              <TableHead align="center">Days</TableHead>
              <TableHead>Reason</TableHead>
              <TableHead>Applied</TableHead>
              <TableHead>Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered.length === 0 ? (
              <TableRow>
                <TableCell>
                  <span className="text-text-muted">No leave requests found</span>
                </TableCell>
              </TableRow>
            ) : (
              filtered.map((l) => (
                <TableRow key={l.id}>
                  <TableCell>
                    <span className="text-sm font-semibold text-text-main">{l.riderName || "—"}</span>
                  </TableCell>
                  <TableCell>
                    <span className="text-xs font-semibold px-2 py-1 bg-blue-50 text-blue-600 rounded-full">
                      {l.type || "—"}
                    </span>
                  </TableCell>
                  <TableCell>
                    <span className="text-sm text-text-muted">{fmtDate(l.from)}</span>
                  </TableCell>
                  <TableCell>
                    <span className="text-sm text-text-muted">{fmtDate(l.to)}</span>
                  </TableCell>
                  <TableCell align="center">
                    <span className="font-bold text-text-main">{l.days ?? "—"}</span>
                  </TableCell>
                  <TableCell>
                    <span className="text-sm text-text-muted truncate max-w-[150px] block">
                      {l.reason || "—"}
                    </span>
                  </TableCell>
                  <TableCell>
                    <span className="text-xs text-text-muted">{fmtDate(l.appliedAt)}</span>
                  </TableCell>
                  <TableCell>
                    <Badge status={statusMap[(l.status || "").toLowerCase()] || "pending"}>
                      {l.status || "pending"}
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
