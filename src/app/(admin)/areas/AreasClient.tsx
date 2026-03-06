"use client";

import { useEffect, useMemo, useState, useCallback } from "react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { fetchBookings } from "@/store/slices/bookingsSlice";
import { getAdminCustomAreas } from "@/app/actions/data";
import { computeAreaStats } from "@/lib/transforms";
import SfykeaLoader from "@/components/ui/SfykeaLoader";
import Button from "@/components/ui/Button";
import MiniStatCard from "@/components/ui/MiniStatCard";
import ProgressBar from "@/components/ui/ProgressBar";
import Badge from "@/components/ui/Badge";
import ConfirmationDialog from "@/components/ui/ConfirmationDialog";
import DetailDrawer, { DrawerSection, DrawerInfoRow } from "@/components/ui/DetailDrawer";
import CreateAreaDialog from "@/components/areas/CreateAreaDialog";
import { iconMap } from "@/lib/constants";
import { cn } from "@/lib/utils";
import type { UIArea } from "@/lib/transforms";
import type { FsBooking } from "@/types";
import { createAreaAction, deleteAreaAction, updateAreaStatusAction } from "./actions";

export default function AreasClient() {
  const dispatch = useAppDispatch();
  const { items: rawBookings, loading: bookingsLoading, loaded: bookingsLoaded } = useAppSelector((s) => s.bookings);

  const [customAreas, setCustomAreas] = useState<Record<string, { name: string; status: string; color: string }>>({});
  const [customAreasLoaded, setCustomAreasLoaded] = useState(false);
  const [activeFilter, setActiveFilter] = useState("All");
  const [selected, setSelected] = useState<UIArea | null>(null);
  const [createDialog, setCreateDialog] = useState(false);
  const [deleteDialog, setDeleteDialog] = useState<{
    isOpen: boolean;
    areaId?: string;
    areaName?: string;
  }>({ isOpen: false });
  const [isDeleting, setIsDeleting] = useState(false);

  useEffect(() => {
    dispatch(fetchBookings());
  }, [dispatch]);

  const loadCustomAreas = useCallback(async () => {
    try {
      const areas = await getAdminCustomAreas();
      setCustomAreas(areas);
      setCustomAreasLoaded(true);
    } catch (error) {
      console.error("Failed to load custom areas:", error);
      setCustomAreasLoaded(true);
    }
  }, []);

  useEffect(() => {
    loadCustomAreas();
  }, [loadCustomAreas]);

  // Derive bookingsByArea from bookings
  const bookingsByArea = useMemo(() => {
    const map = new Map<string, FsBooking[]>();
    for (const b of rawBookings) {
      if (!b.area) continue;
      const arr = map.get(b.area) || [];
      arr.push(b);
      map.set(b.area, arr);
    }
    return map;
  }, [rawBookings]);

  // Compute area stats
  const areas = useMemo(() => {
    return computeAreaStats(bookingsByArea, customAreas);
  }, [bookingsByArea, customAreas]);

  // Compute summary stats
  const areaStats = useMemo(() => {
    const activeCount = areas.filter((a) => a.status === "active").length;
    const totalBookings = areas.reduce((s, a) => s + a.bookings, 0);
    return {
      totalAreas: areas.length,
      activeAreas: activeCount,
      totalBookings: totalBookings.toLocaleString(),
      avgBookings: areas.length > 0 ? Math.round(totalBookings / areas.length) : 0,
    };
  }, [areas]);

  const isInitialLoading = (bookingsLoading && !bookingsLoaded) || !customAreasLoaded;

  if (isInitialLoading) {
    return <SfykeaLoader />;
  }

  const FILTER_TABS = ["All", "Active", "Inactive"];

  const filteredAreas =
    activeFilter === "All"
      ? areas
      : areas.filter((a) => a.status === activeFilter.toLowerCase());

  const maxBookings = Math.max(...areas.map((a) => a.bookings), 1);

  const MapPinIcon = iconMap["MapPin"];
  const UsersIcon = iconMap["Users"];
  const BikeIcon = iconMap["Bike"];
  const EyeIcon = iconMap["Eye"];
  const Trash2Icon = iconMap["Trash2"];

  const handleDeleteClick = (area: UIArea) => {
    setDeleteDialog({
      isOpen: true,
      areaId: area.id,
      areaName: area.name,
    });
  };

  const handleDeleteConfirm = async () => {
    if (!deleteDialog.areaId) return;
    setIsDeleting(true);
    try {
      const result = await deleteAreaAction(deleteDialog.areaId);
      if (result.success) {
        setDeleteDialog({ isOpen: false });
        setSelected(null);
        await loadCustomAreas();
      } else {
        alert(result.error || "Failed to delete area");
      }
    } catch {
      alert("An error occurred while deleting the area");
    } finally {
      setIsDeleting(false);
    }
  };

  const handleToggleStatus = async (area: UIArea) => {
    const newStatus = area.status === "active" ? "inactive" : "active";
    const result = await updateAreaStatusAction(area.id, newStatus);
    if (result.success) {
      await loadCustomAreas();
    } else {
      alert(result.error || "Failed to update area status");
    }
  };

  const handleCreateSave = async (data: {
    name: string;
    status: string;
    color: string;
  }) => {
    const result = await createAreaAction(data);
    if (!result.success) {
      alert(result.error || "Failed to create area");
      return;
    }
    await loadCustomAreas();
  };

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-text-main tracking-tight">
            Areas Management
          </h1>
          <p className="text-sm text-text-muted font-medium mt-1">
            Manage service coverage zones and area performance
          </p>
        </div>
        <Button variant="primary" icon="Plus" onClick={() => setCreateDialog(true)}>
          Add Area
        </Button>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MiniStatCard icon="MapPin" color="blue" label="Total Areas" value={areaStats.totalAreas} />
        <MiniStatCard icon="CheckCircle" color="emerald" label="Active Areas" value={areaStats.activeAreas} />
        <MiniStatCard icon="Calendar" color="purple" label="Total Bookings" value={areaStats.totalBookings} />
        <MiniStatCard icon="BarChart3" color="cyan" label="Avg Bookings" value={areaStats.avgBookings} />
      </div>

      {/* Filter Pills */}
      <div className="flex gap-2">
        {FILTER_TABS.map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveFilter(tab)}
            className={cn(
              "px-4 py-2 rounded-full text-sm font-semibold transition-all cursor-pointer",
              activeFilter === tab
                ? "bg-primary text-white shadow-sm"
                : "bg-white border border-slate-200 text-slate-600 hover:border-primary hover:text-primary"
            )}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Areas Grid */}
      {filteredAreas.length === 0 ? (
        <div className="bg-white rounded-2xl border border-border-light shadow-sm p-12 text-center">
          <div className="size-16 bg-slate-100 rounded-2xl flex items-center justify-center mx-auto mb-4">
            <MapPinIcon size={28} className="text-slate-400" />
          </div>
          <h3 className="font-bold text-text-main mb-1">No areas found</h3>
          <p className="text-sm text-text-muted">
            {activeFilter !== "All"
              ? `No ${activeFilter.toLowerCase()} areas. Try a different filter.`
              : "Click \"Add Area\" to create your first service area."}
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
          {filteredAreas.map((area) => (
            <div
              key={area.id}
              className="bg-white rounded-2xl border border-border-light shadow-sm overflow-hidden hover:shadow-lg transition-shadow group cursor-pointer"
              onClick={() => setSelected(area)}
            >
              {/* Color Banner */}
              <div className={`h-2 bg-gradient-to-r ${area.color}`} />
              <div className="p-6">
                {/* Header */}
                <div className="flex items-start justify-between mb-4">
                  <div className="flex items-center gap-3">
                    <div
                      className={`size-12 rounded-xl bg-gradient-to-br ${area.color} flex items-center justify-center`}
                    >
                      <MapPinIcon size={22} className="text-white" />
                    </div>
                    <div>
                      <h3 className="font-bold text-text-main text-lg">{area.name}</h3>
                      <p className="text-xs text-text-muted">
                        {area.completed} completed of {area.bookings} bookings
                      </p>
                    </div>
                  </div>
                  <button
                    onClick={(e) => { e.stopPropagation(); handleToggleStatus(area); }}
                    className={cn(
                      "px-2 py-1 text-[10px] font-bold rounded-full border cursor-pointer transition-colors",
                      area.status === "active"
                        ? "bg-emerald-50 text-emerald-600 border-emerald-100 hover:bg-emerald-100"
                        : "bg-slate-50 text-slate-500 border-slate-200 hover:bg-slate-100"
                    )}
                  >
                    {area.status === "active" ? "Active" : "Inactive"}
                  </button>
                </div>

                {/* Stats Row */}
                <div className="grid grid-cols-3 gap-4 mb-4">
                  <div className="p-3 bg-slate-50 rounded-lg">
                    <div className="flex items-center gap-1.5 mb-1">
                      <UsersIcon size={14} className="text-slate-400" />
                      <p className="text-[10px] text-slate-400 uppercase font-bold">Customers</p>
                    </div>
                    <p className="text-xl font-black text-text-main">{area.customers}</p>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-lg">
                    <div className="flex items-center gap-1.5 mb-1">
                      <BikeIcon size={14} className="text-slate-400" />
                      <p className="text-[10px] text-slate-400 uppercase font-bold">Riders</p>
                    </div>
                    <p className="text-xl font-black text-text-main">{area.riders}</p>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-lg">
                    <p className="text-[10px] text-slate-400 uppercase font-bold mb-1">Revenue</p>
                    <p className="text-xl font-black text-emerald-600">{area.revenue}</p>
                  </div>
                </div>

                {/* Bookings Progress */}
                <div className="mb-4">
                  <div className="flex items-center justify-between mb-1.5">
                    <span className="text-xs font-medium text-slate-500">Bookings</span>
                    <span className="text-xs font-bold text-text-main">
                      {area.bookings.toLocaleString()}
                    </span>
                  </div>
                  <ProgressBar
                    value={Math.round((area.bookings / maxBookings) * 100)}
                    color={area.status === "active" ? "blue" : "gray"}
                    size="sm"
                  />
                </div>

                {/* Actions */}
                <div className="flex items-center justify-end gap-1 pt-3 border-t border-slate-100 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button
                    onClick={(e) => { e.stopPropagation(); setSelected(area); }}
                    className="size-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-400 hover:text-primary hover:bg-blue-50 transition-colors cursor-pointer"
                  >
                    <EyeIcon size={18} />
                  </button>
                  {area.isCustom && (
                    <button
                      onClick={(e) => { e.stopPropagation(); handleDeleteClick(area); }}
                      className="size-8 rounded-lg bg-slate-100 flex items-center justify-center text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                    >
                      <Trash2Icon size={18} />
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Area Detail Drawer */}
      <DetailDrawer
        isOpen={!!selected}
        onClose={() => setSelected(null)}
        title="Area Details"
        footer={selected?.isCustom ? (
          <button
            onClick={() => { handleDeleteClick(selected); }}
            className="w-full py-2.5 bg-red-50 border border-red-200 text-red-600 rounded-xl font-bold text-sm hover:bg-red-100 transition-colors cursor-pointer"
          >
            Delete Area
          </button>
        ) : undefined}
      >
        {selected && (
          <>
            {/* Area Header */}
            <section>
              <div className="flex items-center gap-4 mb-4">
                <div className={`size-14 rounded-2xl bg-gradient-to-br ${selected.color} flex items-center justify-center shadow-lg`}>
                  <MapPinIcon size={26} className="text-white" />
                </div>
                <div>
                  <h3 className="font-bold text-text-main text-lg">{selected.name}</h3>
                  <div className="flex items-center gap-2 mt-1">
                    <span className={cn(
                      "px-2 py-0.5 text-[10px] font-bold rounded-full border",
                      selected.status === "active"
                        ? "bg-emerald-50 text-emerald-600 border-emerald-100"
                        : "bg-slate-50 text-slate-500 border-slate-200"
                    )}>
                      {selected.status === "active" ? "Active" : "Inactive"}
                    </span>
                    {selected.isCustom && (
                      <span className="px-2 py-0.5 text-[10px] font-bold rounded-full bg-blue-50 text-blue-600 border border-blue-100">
                        Custom
                      </span>
                    )}
                  </div>
                </div>
              </div>
            </section>

            {/* Performance Overview */}
            <DrawerSection title="Performance">
              <div className="grid grid-cols-3 gap-3">
                <div className="bg-slate-50 rounded-xl p-3 text-center">
                  <p className="text-xl font-black text-text-main">{selected.bookings.toLocaleString()}</p>
                  <p className="text-[10px] font-semibold text-slate-400 uppercase mt-1">Total Bookings</p>
                </div>
                <div className="bg-slate-50 rounded-xl p-3 text-center">
                  <p className="text-xl font-black text-emerald-600">{selected.detail.completionRate}</p>
                  <p className="text-[10px] font-semibold text-slate-400 uppercase mt-1">Completion</p>
                </div>
                <div className="bg-slate-50 rounded-xl p-3 text-center">
                  <p className="text-xl font-black text-red-500">{selected.detail.cancelledCount}</p>
                  <p className="text-[10px] font-semibold text-slate-400 uppercase mt-1">Cancelled</p>
                </div>
              </div>
              <div className="bg-slate-50 rounded-xl p-3 mt-3">
                <DrawerInfoRow label="Revenue (est.)" value={<span className="text-emerald-600">{selected.revenue}</span>} />
                <DrawerInfoRow label="Unique Customers" value={selected.customers} />
                <DrawerInfoRow label="Active Riders" value={selected.riders} />
              </div>
            </DrawerSection>

            {/* Top Riders */}
            <DrawerSection title={`Riders in ${selected.name}`}>
              {selected.detail.topRiders.length === 0 ? (
                <p className="text-xs text-text-muted italic">No riders found for this area</p>
              ) : (
                <div className="space-y-2">
                  {selected.detail.topRiders.map((rider, i) => (
                    <div key={`rider-${rider.name}-${i}`} className="flex items-center gap-3 p-2.5 bg-slate-50 rounded-xl">
                      <div className={`size-9 rounded-full bg-gradient-to-br ${rider.avatarColor} flex items-center justify-center text-white text-xs font-bold`}>
                        {rider.initials}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-text-main truncate">{rider.name}</p>
                        <p className="text-[10px] text-text-muted">{rider.jobs} jobs in this area</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </DrawerSection>

            {/* Top Customers */}
            <DrawerSection title={`Top Customers in ${selected.name}`}>
              {selected.detail.topCustomers.length === 0 ? (
                <p className="text-xs text-text-muted italic">No customers found for this area</p>
              ) : (
                <div className="space-y-2">
                  {selected.detail.topCustomers.map((customer, i) => (
                    <div key={`customer-${customer.name}-${i}`} className="flex items-center gap-3 p-2.5 bg-slate-50 rounded-xl">
                      <div className={`size-9 rounded-full bg-gradient-to-br ${customer.avatarColor} flex items-center justify-center text-white text-xs font-bold`}>
                        {customer.initials}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-text-main truncate">{customer.name}</p>
                        <p className="text-[10px] text-text-muted">{customer.bookings} bookings</p>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </DrawerSection>

            {/* Recent Bookings */}
            <DrawerSection title="Recent Bookings">
              {selected.detail.recentBookings.length === 0 ? (
                <p className="text-xs text-text-muted italic">No bookings yet for this area</p>
              ) : (
                <div className="space-y-2">
                  {selected.detail.recentBookings.map((booking) => (
                    <div key={booking.id} className="p-3 bg-slate-50 rounded-xl">
                      <div className="flex items-center justify-between mb-1.5">
                        <p className="text-sm font-semibold text-text-main">{booking.customer}</p>
                        <Badge status={booking.status} />
                      </div>
                      <div className="flex items-center justify-between">
                        <p className="text-xs text-text-muted">{booking.service}</p>
                        <p className="text-xs font-semibold text-emerald-600">{booking.amount}</p>
                      </div>
                      <p className="text-[10px] text-slate-400 mt-1">{booking.date}</p>
                    </div>
                  ))}
                </div>
              )}
            </DrawerSection>
          </>
        )}
      </DetailDrawer>

      {/* Create Area Dialog */}
      <CreateAreaDialog
        isOpen={createDialog}
        onClose={() => setCreateDialog(false)}
        onSave={handleCreateSave}
      />

      {/* Delete Confirmation Dialog */}
      <ConfirmationDialog
        isOpen={deleteDialog.isOpen}
        onClose={() => setDeleteDialog({ isOpen: false })}
        onConfirm={handleDeleteConfirm}
        title="Delete Area"
        message={`Are you sure you want to delete "${deleteDialog.areaName}"? This action cannot be undone.`}
        confirmText="Delete"
        variant="danger"
        isLoading={isDeleting}
      />
    </div>
  );
}
