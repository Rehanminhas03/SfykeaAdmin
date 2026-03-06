"use client";
import { useEffect } from "react";
import MiniStatCard from "@/components/ui/MiniStatCard";
import Badge from "@/components/ui/Badge";
import { Table, TableHeader, TableBody, TableRow, TableHead, TableCell } from "@/components/ui/Table";
import type { FsRiderLog } from "@/lib/firestoreDb";
import type { StatusType } from "@/types";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { fetchRiderLogs } from "@/store/slices/riderLogsSlice";
import SfykeaLoader from "@/components/ui/SfykeaLoader";

const statusMap: Record<string, StatusType> = {
  online: "completed",
  free: "completed",
  "on-job": "in-progress",
  busy: "in-progress",
  offline: "cancelled",
  suspended: "cancelled",
};

export default function RidersActivityClient() {
  const dispatch = useAppDispatch();
  const { items: logs, loading, loaded } = useAppSelector((s) => s.riderLogs);

  useEffect(() => {
    dispatch(fetchRiderLogs());
  }, [dispatch]);

  if (loading && !loaded) return <SfykeaLoader />;

  const online = logs.filter((l) =>
    ["online", "free"].includes((l.status || "").toLowerCase())
  ).length;
  const onJob = logs.filter((l) =>
    ["on-job", "busy"].includes((l.status || "").toLowerCase())
  ).length;
  const totalJobs = logs.reduce((sum, l) => sum + (Number(l.jobsToday) || 0), 0);

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-text-main tracking-tight">Riders Activity</h1>
        <p className="text-sm text-text-muted font-medium mt-1">
          Real-time rider status and daily performance
        </p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MiniStatCard icon="Activity" color="emerald" label="Online Now" value={online} />
        <MiniStatCard icon="CheckCircle" color="blue" label="On Job" value={onJob} />
        <MiniStatCard icon="Clock" color="purple" label="Total Jobs" value={totalJobs} />
        <MiniStatCard icon="Star" color="amber" label="Total Records" value={logs.length} />
      </div>

      <div className="bg-white rounded-2xl border border-border-light shadow-sm overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Rider</TableHead>
              <TableHead>Area</TableHead>
              <TableHead>Status</TableHead>
              <TableHead align="center">Jobs Today</TableHead>
              <TableHead>Last Active</TableHead>
              <TableHead align="right">Earnings</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {logs.length === 0 ? (
              <TableRow>
                <TableCell>
                  <span className="text-text-muted">No activity logs found</span>
                </TableCell>
              </TableRow>
            ) : (
              logs.map((a) => (
                <TableRow key={a.id}>
                  <TableCell>
                    <span className="text-sm font-semibold text-text-main">
                      {a.riderName || "—"}
                    </span>
                  </TableCell>
                  <TableCell>
                    <span className="text-sm text-text-muted">{a.area || "—"}</span>
                  </TableCell>
                  <TableCell>
                    <Badge status={statusMap[(a.status || "").toLowerCase()] || "pending"}>
                      {a.status || "—"}
                    </Badge>
                  </TableCell>
                  <TableCell align="center">
                    <span className="font-bold text-text-main">{a.jobsToday ?? "—"}</span>
                  </TableCell>
                  <TableCell>
                    <span className="text-xs text-text-muted">{a.lastActive || "—"}</span>
                  </TableCell>
                  <TableCell align="right">
                    <span className="font-bold text-emerald-600">
                      {a.earnings ? `AED ${a.earnings}` : "—"}
                    </span>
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
