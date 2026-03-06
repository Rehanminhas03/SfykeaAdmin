"use client";

import { useEffect } from "react";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import MiniStatCard from "@/components/ui/MiniStatCard";
import { iconMap } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { FsSecurityLog } from "@/lib/firestoreDb";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { fetchSecurityLogs } from "@/store/slices/securitySlice";
import SfykeaLoader from "@/components/ui/SfykeaLoader";

const ACTION_STYLES: Record<string, { bg: string; color: string; icon: string }> = {
  login: { bg: "bg-emerald-50", color: "text-emerald-600", icon: "LogIn" },
  logout: { bg: "bg-slate-100", color: "text-slate-500", icon: "LogOut" },
  failed: { bg: "bg-red-50", color: "text-red-500", icon: "AlertTriangle" },
  password: { bg: "bg-amber-50", color: "text-amber-600", icon: "KeyRound" },
  default: { bg: "bg-blue-50", color: "text-blue-600", icon: "Shield" },
};

function getActionStyle(action?: string) {
  const key = (action || "").toLowerCase();
  if (key.includes("login")) return ACTION_STYLES.login;
  if (key.includes("logout")) return ACTION_STYLES.logout;
  if (key.includes("fail") || key.includes("invalid")) return ACTION_STYLES.failed;
  if (key.includes("password")) return ACTION_STYLES.password;
  return ACTION_STYLES.default;
}

export default function SecurityClient() {
  const dispatch = useAppDispatch();
  const { items: logs, loading, loaded } = useAppSelector((s) => s.security);

  useEffect(() => {
    dispatch(fetchSecurityLogs());
  }, [dispatch]);

  if (loading && !loaded) return <SfykeaLoader />;

  const ShieldIcon = iconMap["ShieldCheck"];
  const MapPinIcon = iconMap["MapPin"];
  const GlobeIcon = iconMap["Globe"];

  const todayLogs = logs.filter((l) => {
    const ts = l.timeStamp || l.time || "";
    return ts.startsWith(new Date().toISOString().split("T")[0]);
  });

  const uniqueIPs = new Set(logs.map((l) => l.ip).filter(Boolean));
  const failedLogins = logs.filter((l) =>
    (l.action || l.event || "").toLowerCase().includes("fail")
  ).length;

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-text-main tracking-tight">Security</h1>
          <p className="text-sm text-text-muted font-medium mt-1">Live data from Firebase securityLogs collection</p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="secondary" icon="Download">Export Log</Button>
          <Button variant="primary" icon="Lock">Change Password</Button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MiniStatCard icon="FileText" color="blue" label="Total Log Entries" value={logs.length} />
        <MiniStatCard icon="Eye" color="purple" label="Today&apos;s Events" value={todayLogs.length} />
        <MiniStatCard icon="AlertTriangle" color="red" label="Failed Logins" value={failedLogins} />
        <div className="bg-white p-5 rounded-2xl border border-border-light shadow-sm flex items-center gap-4">
          <div className="size-12 rounded-xl flex items-center justify-center bg-gradient-to-br from-emerald-50 to-emerald-100 text-emerald-600">
            {ShieldIcon && <ShieldIcon size={22} />}
          </div>
          <div>
            <p className="text-xs font-semibold text-text-muted uppercase tracking-wide">Unique IPs</p>
            <p className="text-lg font-black tracking-tight text-emerald-600">{uniqueIPs.size}</p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <Card className="lg:col-span-12">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="font-bold text-text-main text-lg">Security Activity Log</h3>
              <p className="text-sm text-slate-500">Recent security events from Firebase</p>
            </div>
            <Button variant="ghost" size="sm" icon="Eye">View All</Button>
          </div>

          {logs.length === 0 ? (
            <div className="flex flex-col items-center gap-2 py-8 text-slate-400">
              <p className="font-medium">No security logs found in Firebase</p>
              <p className="text-xs">Security events will appear here once they are logged</p>
            </div>
          ) : (
            <div className="space-y-3">
              {logs.slice(0, 20).map((log, i) => {
                const style = getActionStyle(log.action || log.event);
                const EntryIcon = iconMap[style.icon];
                const action = log.action || log.event || "Security Event";
                const timestamp = log.timeStamp || log.time || "—";
                const displayBy = log.by || log.email || "—";

                return (
                  <div key={log.id || i} className="flex items-center gap-4 p-3 rounded-xl border border-slate-100 hover:bg-slate-50 transition-colors">
                    <div className={cn("size-10 rounded-xl flex-shrink-0 flex items-center justify-center", style.bg, style.color)}>
                      {EntryIcon && <EntryIcon size={18} />}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-semibold text-text-main">{action}</p>
                      <p className="text-xs text-slate-400 mt-0.5">By: {displayBy}</p>
                    </div>
                    <div className="text-right flex-shrink-0 space-y-1">
                      {log.ip && (
                        <div className="flex items-center gap-1 justify-end text-xs text-slate-400">
                          {GlobeIcon && <GlobeIcon size={10} />}
                          <span>{log.ip}</span>
                        </div>
                      )}
                      {log.device && (
                        <div className="flex items-center gap-1 justify-end text-xs text-slate-400">
                          {MapPinIcon && <MapPinIcon size={10} />}
                          <span className="truncate max-w-[120px]">{log.device}</span>
                        </div>
                      )}
                      <p className="text-[10px] text-slate-300 font-medium">{timestamp}</p>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </Card>
      </div>

      <Card>
        <h3 className="font-bold text-text-main text-lg mb-1">Security Recommendations</h3>
        <p className="text-sm text-slate-500 mb-6">Improve your account security</p>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {[
            { title: "Strong Password", description: "Use a combination of letters, numbers, and symbols", icon: "KeyRound", status: "completed", statusLabel: "Configured" },
            { title: "Two-Factor Authentication", description: "Add an extra layer of security to your account", icon: "ShieldCheck", status: "completed", statusLabel: "Enabled" },
            { title: "Recovery Email", description: "Set up a backup email for account recovery", icon: "Mail", status: "pending", statusLabel: "Not Set" },
          ].map((rec) => {
            const RecIcon = iconMap[rec.icon];
            return (
              <div key={rec.title} className={cn("p-4 rounded-xl border", rec.status === "completed" ? "bg-emerald-50/50 border-emerald-100" : "bg-amber-50/50 border-amber-100")}>
                <div className="flex items-center justify-between mb-3">
                  <div className={cn("size-10 rounded-xl flex items-center justify-center", rec.status === "completed" ? "bg-emerald-100 text-emerald-600" : "bg-amber-100 text-amber-600")}>
                    {RecIcon && <RecIcon size={18} />}
                  </div>
                  <span className={cn("text-[10px] font-bold px-2 py-0.5 rounded-full", rec.status === "completed" ? "bg-emerald-100 text-emerald-600" : "bg-amber-100 text-amber-600")}>
                    {rec.statusLabel}
                  </span>
                </div>
                <p className="font-semibold text-text-main text-sm">{rec.title}</p>
                <p className="text-xs text-slate-400 mt-1">{rec.description}</p>
              </div>
            );
          })}
        </div>
      </Card>
    </div>
  );
}
