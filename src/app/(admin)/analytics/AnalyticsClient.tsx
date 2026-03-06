"use client";

import { useEffect, useMemo, useState } from "react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import SfykeaLoader from "@/components/ui/SfykeaLoader";
import Button from "@/components/ui/Button";
import Card from "@/components/ui/Card";
import MiniStatCard from "@/components/ui/MiniStatCard";
import { iconMap } from "@/lib/constants";
import { cn } from "@/lib/utils";
import { computeAnalytics } from "@/lib/transforms";
import { fetchBookings } from "@/store/slices/bookingsSlice";
import { fetchUsers } from "@/store/slices/usersSlice";
import { fetchRiders } from "@/store/slices/ridersSlice";

export default function AnalyticsClient() {
  const dispatch = useAppDispatch();
  const bookings = useAppSelector((s) => s.bookings);
  const users = useAppSelector((s) => s.users);
  const riders = useAppSelector((s) => s.riders);

  useEffect(() => {
    dispatch(fetchBookings());
    dispatch(fetchUsers());
    dispatch(fetchRiders());
  }, [dispatch]);

  const isLoading =
    (bookings.loading && !bookings.loaded) ||
    (users.loading && !users.loaded) ||
    (riders.loading && !riders.loaded);

  const data = useMemo(
    () => computeAnalytics(bookings.items, users.items, riders.rawRiders),
    [bookings.items, users.items, riders.rawRiders],
  );

  const [period, setPeriod] = useState("90d");

  if (isLoading) return <SfykeaLoader />;

  function handleExport() {
    const today = new Date().toISOString().slice(0, 10);
    const lines: string[] = [
      `Analytics Report`,
      `Generated: ${today}`,
      ``,
      `SUMMARY`,
      `Metric,Value`,
      `Total Revenue,"${data.stats.totalRevenue}"`,
      `Total Bookings,"${data.stats.totalBookings}"`,
      `Avg Order Value,"${data.stats.avgOrderValue}"`,
      `Total Customers,"${data.stats.totalCustomers}"`,
      ``,
      `MONTHLY TREND`,
      `Month,Bookings`,
      ...data.monthlyTrend.map((m) => `"${m.month}",${m.bookings}`),
      ``,
      `TOP AREAS`,
      `Area,Bookings,Revenue`,
      ...data.topAreas.map((a) => `"${a.name}",${a.bookings},"${a.revenue}"`),
      ``,
      `SERVICE BREAKDOWN`,
      `Service,Count,Percentage`,
      ...data.serviceBreakdown.map((s) => `"${s.service}",${s.count},${s.percentage}%`),
      ``,
      `KEY METRICS`,
      `Metric,Value`,
      `Peak Hour,"${data.metrics.peakHour}"`,
      `Peak Day,"${data.metrics.peakDay}"`,
      `Completion Rate,"${data.metrics.completionRate}"`,
      `Cancellation Rate,"${data.metrics.cancellationRate}"`,
      `Active Riders,"${data.metrics.activeRiders}"`,
      `Rider Utilization,"${data.metrics.riderUtilization}"`,
    ];
    const csv = lines.join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const link = document.createElement("a");
    link.setAttribute("href", URL.createObjectURL(blob));
    link.setAttribute("download", `analytics-report-${today}.csv`);
    link.style.visibility = "hidden";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  }

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-text-main tracking-tight">Analytics</h1>
          <p className="text-sm text-text-muted font-medium mt-1">
            Platform performance insights and trends
          </p>
        </div>
        <div className="flex items-center gap-3">
          <div className="flex gap-2">
            {[
              { label: "7D", value: "7d" },
              { label: "30D", value: "30d" },
              { label: "90D", value: "90d" },
            ].map((p) => (
              <button
                key={p.value}
                onClick={() => setPeriod(p.value)}
                className={cn(
                  "px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer",
                  period === p.value
                    ? "bg-primary text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                )}
              >
                {p.label}
              </button>
            ))}
          </div>
          <Button variant="secondary" icon="Download" onClick={handleExport}>Export</Button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MiniStatCard icon="DollarSign" color="emerald" label="Total Revenue" value={data.stats.totalRevenue} />
        <MiniStatCard icon="Calendar" color="blue" label="Total Bookings" value={data.stats.totalBookings} />
        <MiniStatCard icon="TrendingUp" color="purple" label="Avg. Order Value" value={data.stats.avgOrderValue} />
        <MiniStatCard icon="Users" color="cyan" label="Total Customers" value={data.stats.totalCustomers} />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Monthly Booking Trend */}
        <Card className="lg:col-span-8">
          <div className="flex items-center justify-between mb-6">
            <div>
              <h3 className="font-bold text-text-main text-lg">Booking Trend</h3>
              <p className="text-sm text-slate-500">Monthly booking volume</p>
            </div>
          </div>
          <div className="h-56 flex items-end justify-between gap-3 px-2">
            {data.monthlyTrend.map((item, index) => (
              <div key={`${item.month}-${index}`} className="flex-1 flex flex-col items-center gap-2">
                <span className="text-[10px] font-bold text-text-main">
                  {item.bookings.toLocaleString()}
                </span>
                <div
                  className={cn(
                    "w-full rounded-t-lg transition-all",
                    index === data.monthlyTrend.length - 1
                      ? "bg-primary shadow-lg shadow-blue-500/30"
                      : "bg-blue-200 hover:bg-blue-400"
                  )}
                  style={{ height: `${item.value}%` }}
                />
                <span className={cn(
                  "text-[10px] font-medium",
                  index === data.monthlyTrend.length - 1 ? "text-primary font-bold" : "text-slate-400"
                )}>
                  {item.month}
                </span>
              </div>
            ))}
          </div>
        </Card>

        {/* Bookings by Service */}
        <Card className="lg:col-span-4">
          <h3 className="font-bold text-text-main text-lg mb-1">Bookings by Service</h3>
          <p className="text-sm text-slate-500 mb-6">Distribution breakdown</p>
          <div className="space-y-4">
            {data.serviceBreakdown.map((item) => (
              <div key={item.service}>
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-sm font-medium text-slate-600">{item.service}</span>
                  <span className="text-sm font-bold text-text-main">{item.percentage}%</span>
                </div>
                <div className="h-2 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full ${item.color}`}
                    style={{ width: `${item.percentage}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </Card>
      </div>

      {/* Bottom Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Top Areas */}
        <Card className="lg:col-span-7">
          <h3 className="font-bold text-text-main text-lg mb-1">Top Performing Areas</h3>
          <p className="text-sm text-slate-500 mb-6">By booking volume</p>
          {data.topAreas.length === 0 ? (
            <p className="text-sm text-text-muted italic py-4">No named areas found in booking data</p>
          ) : (
            <div className="space-y-3">
              {data.topAreas.map((area, index) => (
                <div key={area.name} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl">
                  <div className="flex items-center gap-3">
                    <span className="size-8 rounded-lg bg-white border border-border-light flex items-center justify-center text-xs font-black text-slate-400">
                      {index + 1}
                    </span>
                    <div>
                      <p className="font-semibold text-text-main text-sm">{area.name}</p>
                      <p className="text-[11px] text-slate-400">{area.bookings.toLocaleString()} bookings</p>
                    </div>
                  </div>
                  <span className="text-sm font-bold text-emerald-600">{area.revenue}</span>
                </div>
              ))}
            </div>
          )}
        </Card>

        {/* Key Metrics */}
        <Card className="lg:col-span-5">
          <h3 className="font-bold text-text-main text-lg mb-1">Key Metrics</h3>
          <p className="text-sm text-slate-500 mb-6">Operational performance</p>
          <div className="grid grid-cols-2 gap-4">
            {[
              { label: "Peak Hour", value: data.metrics.peakHour, icon: "Clock" },
              { label: "Peak Day", value: data.metrics.peakDay, icon: "CalendarDays" },
              { label: "Completion Rate", value: data.metrics.completionRate, icon: "CheckCircle" },
              { label: "Cancellation Rate", value: data.metrics.cancellationRate, icon: "AlertTriangle" },
              { label: "Active Riders", value: data.metrics.activeRiders, icon: "Bike" },
              { label: "Rider Utilization", value: data.metrics.riderUtilization, icon: "Briefcase" },
            ].map((metric) => {
              const MetricIcon = iconMap[metric.icon];
              return (
                <div key={metric.label} className="p-3 bg-slate-50 rounded-xl">
                  <div className="flex items-center gap-2 mb-1">
                    {MetricIcon && <MetricIcon size={14} className="text-slate-400" />}
                    <p className="text-[10px] text-slate-400 uppercase font-bold">{metric.label}</p>
                  </div>
                  <p className="text-lg font-black text-text-main">{metric.value}</p>
                </div>
              );
            })}
          </div>
        </Card>
      </div>
    </div>
  );
}
