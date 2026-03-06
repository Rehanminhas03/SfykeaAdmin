"use client";

import { useEffect, useMemo, useState } from "react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import SfykeaLoader from "@/components/ui/SfykeaLoader";
import MiniStatCard from "@/components/ui/MiniStatCard";
import { fetchUsers } from "@/store/slices/usersSlice";
import { fetchRiders } from "@/store/slices/ridersSlice";
import { fetchBookings } from "@/store/slices/bookingsSlice";

const TARGETS = ["All Users", "All Riders", "Specific Area", "Specific Partner"];

const HISTORY: Array<{ id: number; title: string; body: string; target: string; sent: string; reach: number | null }> = [
  { id: 1, title: "App Maintenance Notice", body: "App will be down for 30 mins tonight at 2 AM.", target: "All Users", sent: "2025-02-22 11:00", reach: null },
  { id: 2, title: "New Package Available", body: "Check out our new Annual Gold package!", target: "All Users", sent: "2025-02-20 10:00", reach: null },
  { id: 3, title: "Weekend Bonus", body: "Complete 8 jobs this weekend to earn a bonus.", target: "All Riders", sent: "2025-02-15 08:00", reach: null },
];

export default function NotificationsClient() {
  const dispatch = useAppDispatch();
  const usersState = useAppSelector((s) => s.users);
  const ridersState = useAppSelector((s) => s.riders);
  const bookingsState = useAppSelector((s) => s.bookings);

  useEffect(() => {
    dispatch(fetchUsers());
    dispatch(fetchRiders());
    dispatch(fetchBookings());
  }, [dispatch]);

  const isLoading =
    (usersState.loading && !usersState.loaded) ||
    (ridersState.loading && !ridersState.loaded) ||
    (bookingsState.loading && !bookingsState.loaded);

  const totalUsers = usersState.items.length;
  const totalRiders = ridersState.rawRiders.length;

  const areas = useMemo(() => {
    const areaSet = new Set<string>();
    for (const b of bookingsState.items) {
      if (b.area) areaSet.add(b.area);
    }
    for (const r of ridersState.rawRiders) {
      if (Array.isArray(r.assignedAreas)) {
        for (const a of r.assignedAreas) {
          if (a) areaSet.add(a);
        }
      }
    }
    return [...areaSet].sort();
  }, [bookingsState.items, ridersState.rawRiders]);

  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [target, setTarget] = useState("All Users");
  const [area, setArea] = useState("");

  useEffect(() => {
    if (areas.length > 0 && !area) setArea(areas[0]);
  }, [areas, area]);

  if (isLoading) return <SfykeaLoader />;

  const inputClass = "w-full px-4 py-2.5 border border-border-light rounded-xl text-sm text-text-main focus:outline-none focus:border-primary focus:ring-1 focus:ring-primary/20";

  const handleSend = () => {
    if (!title.trim() || !body.trim()) { alert("Please enter title and message"); return; }
    alert("Notification sent to: " + target);
    setTitle(""); setBody("");
  };

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-black text-text-main tracking-tight">Send Notification</h1>
        <p className="text-sm text-text-muted font-medium mt-1">Broadcast push notifications to users and riders</p>
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MiniStatCard icon="Megaphone" color="blue" label="Sent This Month" value={47} />
        <MiniStatCard icon="Users" color="emerald" label="Total Users" value={totalUsers} />
        <MiniStatCard icon="Bike" color="purple" label="Total Riders" value={totalRiders} />
        <MiniStatCard icon="TrendingUp" color="amber" label="Avg Open Rate" value="68%" />
      </div>
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-border-light shadow-sm p-6 space-y-4">
          <h2 className="font-bold text-text-main">Compose Notification</h2>
          <div>
            <label className="block text-xs font-semibold text-text-muted mb-1.5">Target Audience</label>
            <select value={target} onChange={(e) => setTarget(e.target.value)} className={inputClass}>
              {TARGETS.map((t) => <option key={t}>{t}</option>)}
            </select>
          </div>
          {target === "Specific Area" && areas.length > 0 && (
            <div>
              <label className="block text-xs font-semibold text-text-muted mb-1.5">Select Area</label>
              <select value={area} onChange={(e) => setArea(e.target.value)} className={inputClass}>
                {areas.map((a) => <option key={a}>{a}</option>)}
              </select>
            </div>
          )}
          <div>
            <label className="block text-xs font-semibold text-text-muted mb-1.5">Title</label>
            <input type="text" value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Notification title" className={inputClass} />
          </div>
          <div>
            <label className="block text-xs font-semibold text-text-muted mb-1.5">Message</label>
            <textarea value={body} onChange={(e) => setBody(e.target.value)} placeholder="Write your message..." rows={4} className={inputClass + " resize-none"} />
          </div>
          <button onClick={handleSend} className="w-full py-3 bg-primary text-white rounded-xl font-bold text-sm hover:brightness-110 transition-all cursor-pointer shadow-lg shadow-blue-500/20">
            Send Notification
          </button>
        </div>
        <div className="bg-white rounded-2xl border border-border-light shadow-sm p-6">
          <h2 className="font-bold text-text-main mb-4">Recent Notifications</h2>
          <div className="space-y-3">
            {HISTORY.map((n) => (
              <div key={n.id} className="p-3 bg-slate-50 rounded-xl border border-border-light">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-sm font-semibold text-text-main">{n.title}</p>
                    <p className="text-xs text-text-muted mt-0.5">{n.body}</p>
                  </div>
                  <span className="text-[10px] font-bold bg-blue-50 text-blue-600 px-2 py-0.5 rounded-full whitespace-nowrap">{n.target}</span>
                </div>
                <div className="flex items-center gap-3 mt-2 text-[11px] text-text-muted">
                  <span>{n.sent}</span>
                  {n.reach !== null && (
                    <>
                      <span>·</span>
                      <span>{n.reach.toLocaleString()} reached</span>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
