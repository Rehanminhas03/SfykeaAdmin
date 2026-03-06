"use client";

import { useEffect, useMemo } from "react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import SfykeaLoader from "@/components/ui/SfykeaLoader";
import Button from "@/components/ui/Button";
import StatCard from "@/components/dashboard/StatCard";
import RevenueChart from "@/components/dashboard/RevenueChart";
import BookingStatusChart from "@/components/dashboard/BookingStatusChart";
import TopPerformingAreas from "@/components/dashboard/TopPerformingAreas";
import LiveActivityLog from "@/components/dashboard/LiveActivityLog";
import RecentTransactionsTable from "@/components/dashboard/RecentTransactionsTable";
import { fetchBookings } from "@/store/slices/bookingsSlice";
import { fetchUsers } from "@/store/slices/usersSlice";
import { fetchRiders } from "@/store/slices/ridersSlice";
import { computeDashboardData } from "@/lib/transforms";

export default function DashboardClient() {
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

  const dashboard = useMemo(
    () => computeDashboardData(bookings.items, users.items, riders.rawRiders),
    [bookings.items, users.items, riders.rawRiders],
  );

  if (isLoading) return <SfykeaLoader />;

  return (
    <>
      {/* Page Header */}
      <div className="flex items-end justify-between mb-6">
        <div>
          <h2 className="text-2xl font-black text-text-main tracking-tight">
            Executive Dashboard
          </h2>
          <p className="text-text-muted text-sm font-medium mt-1">
            Real-time platform status and performance metrics.
          </p>
        </div>
        <Button variant="secondary" icon="Download">
          Export
        </Button>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5 mb-6">
        {dashboard.statCards.map((card) => (
          <StatCard key={card.id} card={card} />
        ))}
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 mb-6">
        <RevenueChart data={dashboard.revenueChart} />
        <BookingStatusChart data={dashboard.bookingStatus} />
      </div>

      {/* Areas + Activity Row */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 mb-6">
        <div className="lg:col-span-6">
          <TopPerformingAreas areas={dashboard.topAreas} />
        </div>
        <div className="lg:col-span-6">
          <LiveActivityLog entries={dashboard.recentActivity} />
        </div>
      </div>

      {/* Transactions Table */}
      <RecentTransactionsTable
        transactions={dashboard.recentTransactions}
        pagination={dashboard.transactionPagination}
      />
    </>
  );
}
