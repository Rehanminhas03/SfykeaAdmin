"use client";

import { useRouter } from "next/navigation";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { markRead, markAllRead } from "@/store/slices/notificationsSlice";
import type { AppNotification, NotificationType } from "@/store/slices/notificationsSlice";
import {
  Handshake, User, CheckCircle, XCircle, Bell, CalendarPlus, ClipboardCheck,
  MessageCircleWarning, AlertTriangle, Bike, CalendarOff, UserPlus,
} from "lucide-react";

function timeAgo(iso: string): string {
  const diff = Date.now() - new Date(iso).getTime();
  const mins = Math.floor(diff / 60_000);
  if (mins < 1) return "just now";
  if (mins < 60) return `${mins}m ago`;
  const hours = Math.floor(mins / 60);
  if (hours < 24) return `${hours}h ago`;
  return `${Math.floor(hours / 24)}d ago`;
}

const typeConfig: Record<NotificationType, { icon: React.ReactNode; color: string }> = {
  "partner-created":  { icon: <Handshake size={16} />, color: "text-blue-500 bg-blue-50" },
  "partner-approved": { icon: <CheckCircle size={16} />, color: "text-emerald-500 bg-emerald-50" },
  "partner-rejected": { icon: <XCircle size={16} />, color: "text-red-500 bg-red-50" },
  "rider-created":    { icon: <User size={16} />, color: "text-violet-500 bg-violet-50" },
  "rider-approved":          { icon: <CheckCircle size={16} />, color: "text-emerald-500 bg-emerald-50" },
  "rider-rejected":          { icon: <XCircle size={16} />, color: "text-red-500 bg-red-50" },
  "booking-created":          { icon: <CalendarPlus size={16} />, color: "text-blue-500 bg-blue-50" },
  "booking-status-changed":   { icon: <ClipboardCheck size={16} />, color: "text-amber-500 bg-amber-50" },
  "complaint-created":        { icon: <MessageCircleWarning size={16} />, color: "text-red-500 bg-red-50" },
  "issue-created":            { icon: <AlertTriangle size={16} />, color: "text-amber-500 bg-amber-50" },
  "rider-complaint-created":  { icon: <Bike size={16} />, color: "text-orange-500 bg-orange-50" },
  "leave-requested":          { icon: <CalendarOff size={16} />, color: "text-violet-500 bg-violet-50" },
  "customer-registered":      { icon: <UserPlus size={16} />, color: "text-teal-500 bg-teal-50" },
};

interface Props {
  onClose: () => void;
}

export default function NotificationPopup({ onClose }: Props) {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const notifications = useAppSelector((s) => s.notifications.items);

  function handleClick(n: AppNotification) {
    dispatch(markRead(n.id));
    if (n.type.startsWith("partner")) {
      router.push("/partners");
    } else if (n.type.startsWith("booking")) {
      router.push("/bookings");
    } else if (n.type === "complaint-created" || n.type === "issue-created" || n.type === "rider-complaint-created") {
      router.push("/call-support");
    } else if (n.type === "leave-requested") {
      router.push("/leaves");
    } else if (n.type === "customer-registered") {
      router.push("/customers");
    } else {
      router.push("/partners");
    }
    onClose();
  }

  return (
    <div className="absolute right-0 top-full mt-2 w-[calc(100vw-2rem)] sm:w-80 bg-white rounded-2xl shadow-2xl border border-border-light z-50 overflow-hidden">
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3 border-b border-border-light">
        <div className="flex items-center gap-2">
          <Bell size={15} className="text-primary" />
          <span className="text-sm font-bold text-text-main">Notifications</span>
          {notifications.filter((n) => !n.read).length > 0 && (
            <span className="text-[10px] font-bold bg-primary text-white px-1.5 py-0.5 rounded-full">
              {notifications.filter((n) => !n.read).length}
            </span>
          )}
        </div>
        {notifications.some((n) => !n.read) && (
          <button
            onClick={() => dispatch(markAllRead())}
            className="text-[11px] font-semibold text-primary hover:underline cursor-pointer"
          >
            Mark all read
          </button>
        )}
      </div>

      {/* List */}
      <div className="max-h-[340px] overflow-y-auto divide-y divide-slate-50">
        {notifications.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 text-slate-400">
            <Bell size={28} className="mb-2 opacity-30" />
            <p className="text-sm font-medium">No notifications yet</p>
            <p className="text-xs mt-0.5 opacity-70">Real-time updates will appear here</p>
          </div>
        ) : (
          notifications.map((n) => {
            const cfg = typeConfig[n.type] ?? { icon: <Bell size={16} />, color: "text-slate-500 bg-slate-50" };
            return (
              <button
                key={n.id}
                onClick={() => handleClick(n)}
                className={`w-full text-left flex items-start gap-3 px-4 py-3 hover:bg-slate-50 transition-colors cursor-pointer ${!n.read ? "border-l-2 border-primary" : ""}`}
              >
                <span className={`mt-0.5 size-7 rounded-lg flex items-center justify-center flex-shrink-0 ${cfg.color}`}>
                  {cfg.icon}
                </span>
                <div className="flex-1 min-w-0">
                  <p className={`text-xs font-semibold truncate ${!n.read ? "text-text-main" : "text-text-muted"}`}>
                    {n.title}
                  </p>
                  <p className="text-[11px] text-text-muted line-clamp-2 mt-0.5">{n.message}</p>
                  <p className="text-[10px] text-slate-400 mt-1">{timeAgo(n.timestamp)}</p>
                </div>
              </button>
            );
          })
        )}
      </div>
    </div>
  );
}
