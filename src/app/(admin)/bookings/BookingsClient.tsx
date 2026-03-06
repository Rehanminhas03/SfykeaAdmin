"use client";

import { useEffect, useMemo, useState } from "react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { fetchBookings, invalidateBookings } from "@/store/slices/bookingsSlice";
import { transformBooking, mapBookingStatus, paginationMeta } from "@/lib/transforms";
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
import { useBookingExport } from "@/hooks/useBookingExport";
import { exportAllBookings, searchBookings, deleteBooking, updateBookingStatus } from "./actions";
import ConfirmationDialog from "@/components/ui/ConfirmationDialog";
import EditStatusDialog from "@/components/bookings/EditStatusDialog";
import { Trash2 } from "lucide-react";
import type { UIBooking } from "@/lib/transforms";
import { parseFormattedDate, isSameDay } from "@/lib/transforms";
import type { StatusType } from "@/types";

const PAGE_SIZE = 100;

const FILTER_TABS = [
  { label: "All", value: "all" },
  { label: "Pending", value: "pending" },
  { label: "In Progress", value: "in-progress" },
  { label: "Completed", value: "completed" },
  { label: "Cancelled", value: "cancelled" },
];

export default function BookingsClient() {
  const dispatch = useAppDispatch();
  const { items: rawBookings, loading, loaded } = useAppSelector((s) => s.bookings);

  const [currentPage, setCurrentPage] = useState(1);
  const [activeTab, setActiveTab] = useState("all");
  const [selected, setSelected] = useState<UIBooking | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<UIBooking[]>([]);
  const [selectedDate, setSelectedDate] = useState<string>("");
  const [selectedArea, setSelectedArea] = useState<string>("all");
  const [deleteDialog, setDeleteDialog] = useState<{
    isOpen: boolean;
    bookingId?: string;
    bookingName?: string;
  }>({ isOpen: false });
  const [editDialog, setEditDialog] = useState<{
    isOpen: boolean;
    booking?: UIBooking;
  }>({ isOpen: false });
  const [isDeleting, setIsDeleting] = useState(false);

  const { exportBookings } = useBookingExport();

  useEffect(() => {
    dispatch(fetchBookings());
  }, [dispatch]);

  // Compute stats from ALL bookings
  const stats = useMemo(() => {
    let pending = 0;
    let inProgress = 0;
    let completed = 0;
    for (const b of rawBookings) {
      const s = mapBookingStatus(b.bookingStatus);
      if (s === "pending") pending++;
      else if (s === "in-progress") inProgress++;
      else if (s === "completed") completed++;
    }
    return {
      totalToday: rawBookings.length,
      pending,
      inProgress,
      completed,
    };
  }, [rawBookings]);

  // Sort by timestamp descending
  const sorted = useMemo(() => {
    return [...rawBookings].sort((a, b) => {
      const ta = a.timeStamp || "";
      const tb = b.timeStamp || "";
      return tb.localeCompare(ta);
    });
  }, [rawBookings]);

  // Paginate and transform
  const { uiBookings, pagination } = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    const end = start + PAGE_SIZE;
    const uiBookings = sorted.slice(start, end).map(transformBooking);
    const pagination = paginationMeta(rawBookings.length, currentPage, PAGE_SIZE);
    return { uiBookings, pagination };
  }, [sorted, rawBookings.length, currentPage]);

  // Extract unique areas from current page bookings
  const uniqueAreas = useMemo(() => {
    return Array.from(
      new Set(
        uiBookings
          .map((b) => b.area)
          .filter((area) => area && area !== "\u2014")
      )
    ).sort();
  }, [uiBookings]);

  if (loading && !loaded) {
    return <SfykeaLoader />;
  }

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  const handleExport = () => {
    exportBookings(uiBookings);
  };

  const handleExportAll = async () => {
    try {
      const allData = await exportAllBookings();
      exportBookings(allData);
    } catch (error) {
      console.error("Export failed:", error);
    }
  };

  const handleSearch = async (query: string) => {
    setSearchQuery(query);

    if (!query.trim()) {
      setSearchResults([]);
      return;
    }

    try {
      const results = await searchBookings(query);
      setSearchResults(results);
    } catch (error) {
      console.error("Search failed:", error);
      setSearchResults([]);
    }
  };

  const handleDeleteClick = (booking: UIBooking, e: React.MouseEvent) => {
    e.stopPropagation();
    setDeleteDialog({
      isOpen: true,
      bookingId: booking.id,
      bookingName: `${booking.customer.name} - ${booking.id.slice(0, 10)}`,
    });
  };

  const handleDeleteConfirm = async () => {
    if (!deleteDialog.bookingId) return;

    setIsDeleting(true);
    try {
      const result = await deleteBooking(deleteDialog.bookingId);
      if (result.success) {
        setDeleteDialog({ isOpen: false });
        setSelected(null);
        dispatch(invalidateBookings());
        dispatch(fetchBookings());
      } else {
        alert(result.error || "Failed to delete booking");
      }
    } catch {
      alert("An error occurred while deleting the booking");
    } finally {
      setIsDeleting(false);
    }
  };

  const handleEditClick = (booking: UIBooking, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditDialog({ isOpen: true, booking });
  };

  const handleStatusSave = async (newStatus: string) => {
    if (!editDialog.booking) return;

    const result = await updateBookingStatus(editDialog.booking.id, newStatus);
    if (result.success) {
      setEditDialog({ isOpen: false });
      setSelected(null);
      dispatch(invalidateBookings());
      dispatch(fetchBookings());
    } else {
      alert(result.error || "Failed to update booking status");
    }
  };

  const handleDateChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setSelectedDate(e.target.value);
  };

  const handleAreaChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setSelectedArea(e.target.value);
  };

  const handleClearFilters = () => {
    setSelectedDate("");
    setSelectedArea("all");
    setActiveTab("all");
    setSearchQuery("");
    setSearchResults([]);
  };

  const displayBookings = searchQuery.trim() ? searchResults : uiBookings;

  // Chain filters: status -> date -> area
  let filteredBookings = displayBookings;

  // Filter by status
  if (activeTab !== "all") {
    filteredBookings = filteredBookings.filter((b) => b.status === activeTab);
  }

  // Filter by date
  if (selectedDate) {
    const filterDate = new Date(selectedDate);
    filteredBookings = filteredBookings.filter((b) => {
      const bookingDate = parseFormattedDate(b.scheduledDate);
      return isSameDay(bookingDate, filterDate);
    });
  }

  // Filter by area
  if (selectedArea !== "all") {
    filteredBookings = filteredBookings.filter((b) => b.area === selectedArea);
  }

  const EyeIcon = iconMap["Eye"];
  const PencilIcon = iconMap["Pencil"];
  const MapPinIcon = iconMap["MapPin"];
  const PhoneIcon = iconMap["Phone"];
  const SearchIcon = iconMap["Search"];

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-text-main tracking-tight">Bookings Management</h1>
          <p className="text-sm text-text-muted font-medium mt-1">Track and manage all service bookings</p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="secondary" icon="Download" onClick={handleExport}>
            Export Page
          </Button>
          <Button variant="primary" icon="Database" onClick={handleExportAll}>
            Export All (22K)
          </Button>
        </div>
      </div>

      {/* Stats Grid */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MiniStatCard icon="Calendar" color="blue" label="Total Bookings" value={stats.totalToday} />
        <MiniStatCard icon="Clock" color="amber" label="Pending" value={stats.pending} />
        <MiniStatCard icon="RefreshCw" color="cyan" label="In Progress" value={stats.inProgress} />
        <MiniStatCard icon="CheckCircle" color="emerald" label="Completed" value={stats.completed} />
      </div>

      {/* Search Bar */}
      <div className="bg-white rounded-2xl border border-border-light shadow-sm p-4">
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            {SearchIcon && <SearchIcon className="size-5 text-slate-400" />}
          </div>
          <input
            type="text"
            placeholder="Search by customer name, phone, or booking ID..."
            value={searchQuery}
            onChange={(e) => handleSearch(e.target.value)}
            className="w-full pl-10 pr-4 py-2.5 border border-border-light rounded-lg text-sm font-medium text-text-main bg-white focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20"
          />
          {searchQuery && (
            <button
              onClick={() => handleSearch("")}
              className="absolute inset-y-0 right-0 pr-3 flex items-center text-slate-400 hover:text-text-main"
            >
              <span className="text-sm font-medium">Clear</span>
            </button>
          )}
        </div>
        {searchQuery && (
          <p className="mt-2 text-xs text-slate-500">
            Found {filteredBookings.length} result{filteredBookings.length !== 1 ? 's' : ''}
          </p>
        )}
      </div>

      {/* Active Filters Indicator */}
      {(selectedDate || selectedArea !== "all") && (
        <div className="bg-blue-50 border border-blue-200 rounded-xl p-3 flex items-center gap-2">
          <span className="text-xs font-semibold text-blue-700">Active Filters:</span>
          {selectedDate && (
            <span className="px-2 py-1 bg-white border border-blue-300 rounded text-xs font-medium text-blue-700">
              Date: {new Date(selectedDate).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })}
            </span>
          )}
          {selectedArea !== "all" && (
            <span className="px-2 py-1 bg-white border border-blue-300 rounded text-xs font-medium text-blue-700">
              Area: {selectedArea}
            </span>
          )}
          <button
            onClick={handleClearFilters}
            className="ml-auto text-xs font-semibold text-blue-700 hover:text-blue-900"
          >
            Clear All
          </button>
        </div>
      )}

      {/* Filter Bar */}
      <FilterBar tabs={FILTER_TABS} activeTab={activeTab} onTabChange={setActiveTab}>
        <input
          type="date"
          value={selectedDate}
          onChange={handleDateChange}
          className="px-3 py-2 border border-border-light rounded-lg text-xs font-medium text-text-muted bg-white focus:outline-none focus:border-primary"
        />
        <select
          value={selectedArea}
          onChange={handleAreaChange}
          className="px-3 py-2 border border-border-light rounded-lg text-xs font-medium text-text-muted bg-white focus:outline-none focus:border-primary appearance-none cursor-pointer"
        >
          <option value="all">All Areas</option>
          {uniqueAreas.map((area) => (
            <option key={area} value={area}>
              {area}
            </option>
          ))}
        </select>
        {(selectedDate || selectedArea !== "all") && (
          <button
            onClick={handleClearFilters}
            className="px-3 py-2 text-xs font-medium text-primary hover:text-blue-700 transition-colors"
          >
            Clear Filters
          </button>
        )}
      </FilterBar>

      {/* Data Table */}
      <div className="bg-white rounded-2xl border border-border-light shadow-sm overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Booking ID</TableHead>
              <TableHead>Customer</TableHead>
              <TableHead>Service</TableHead>
              <TableHead>Rider</TableHead>
              <TableHead>Area</TableHead>
              <TableHead>Scheduled</TableHead>
              <TableHead align="right">Amount</TableHead>
              <TableHead>Status</TableHead>
              <TableHead align="center">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredBookings.map((booking) => (
              <TableRow key={booking.id} onClick={() => setSelected(booking)} className="cursor-pointer">
                <TableCell>
                  <span className="text-sm font-bold text-primary">{booking.id.slice(0, 10)}</span>
                </TableCell>
                <TableCell>
                  <div className="flex items-center gap-3">
                    <div className={`size-9 rounded-full bg-gradient-to-br ${booking.customer.avatarColor} flex items-center justify-center text-white text-xs font-bold shadow-sm`}>
                      {booking.customer.initials}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-text-main">{booking.customer.name}</p>
                      <p className="text-xs text-text-muted">{booking.customer.phone}</p>
                    </div>
                  </div>
                </TableCell>
                <TableCell><span className="text-sm font-medium text-text-main">{booking.service}</span></TableCell>
                <TableCell>
                  {booking.rider ? (
                    <div className="flex items-center gap-2">
                      <div className="size-7 rounded-full bg-slate-100 flex items-center justify-center text-[10px] font-bold text-slate-500">{booking.rider.initials}</div>
                      <span className="text-sm font-medium text-text-main">{booking.rider.name}</span>
                    </div>
                  ) : (
                    <span className="text-sm italic text-text-muted">Not Assigned</span>
                  )}
                </TableCell>
                <TableCell><span className="text-sm font-medium text-text-main">{booking.area}</span></TableCell>
                <TableCell>
                  <div>
                    <p className="text-sm font-medium text-text-main">{booking.scheduledDate}</p>
                    <p className="text-xs text-text-muted">{booking.scheduledTime}</p>
                  </div>
                </TableCell>
                <TableCell align="right"><span className="text-sm font-bold text-text-main">{booking.amount}</span></TableCell>
                <TableCell><Badge status={booking.status as StatusType} /></TableCell>
                <TableCell align="center">
                  <div className="flex items-center justify-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={(e) => { e.stopPropagation(); setSelected(booking); }} className="p-1.5 rounded-lg text-slate-400 hover:text-primary hover:bg-blue-50 transition-colors cursor-pointer">
                      <EyeIcon size={16} />
                    </button>
                    <button onClick={(e) => handleEditClick(booking, e)} className="p-1.5 rounded-lg text-slate-400 hover:text-primary hover:bg-blue-50 transition-colors cursor-pointer">
                      <PencilIcon size={16} />
                    </button>
                    <button onClick={(e) => handleDeleteClick(booking, e)} className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer">
                      <Trash2 size={16} />
                    </button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>

        {filteredBookings.length === 0 && (
          <div className="flex flex-col items-center gap-2 py-12">
            {SearchIcon && <SearchIcon className="size-12 text-slate-300" />}
            <p className="text-sm font-medium text-slate-500">
              {searchQuery ? "No bookings found matching your search" : "No bookings found"}
            </p>
          </div>
        )}

        {!searchQuery && filteredBookings.length > 0 && (
          <Pagination
            currentPage={pagination.currentPage}
            totalPages={pagination.totalPages}
            totalItems={pagination.totalItems}
            itemsPerPage={pagination.itemsPerPage}
            onPageChange={handlePageChange}
          />
        )}
      </div>

      {/* Booking Detail Drawer */}
      <DetailDrawer
        isOpen={!!selected}
        onClose={() => setSelected(null)}
        title="Booking Details"
        footer={selected && (
          <div className="space-y-2">
            {selected.status !== "cancelled" && selected.status !== "completed" && (
              <button className="w-full py-2.5 bg-red-50 border border-red-200 text-red-600 rounded-xl font-bold text-sm hover:bg-red-100 transition-colors cursor-pointer">
                Force Cancel Booking
              </button>
            )}
            <button onClick={() => setEditDialog({ isOpen: true, booking: selected })} className="w-full py-2.5 bg-primary text-white rounded-xl font-bold text-sm hover:brightness-110 transition-all cursor-pointer shadow-lg shadow-blue-500/20">
              Edit Booking
            </button>
          </div>
        )}
      >
        {selected && (
          <>
            {/* Customer Info */}
            <section>
              <div className="flex items-center gap-4 mb-4">
                <div className={`size-14 rounded-2xl bg-gradient-to-br ${selected.customer.avatarColor} flex items-center justify-center text-white font-bold text-lg shadow-lg`}>
                  {selected.customer.initials}
                </div>
                <div>
                  <h3 className="text-lg font-bold text-text-main leading-none">{selected.customer.name}</h3>
                  <div className="flex items-center gap-1 mt-1 text-slate-400">
                    {PhoneIcon && <PhoneIcon size={12} />}
                    <span className="text-sm">{selected.customer.phone}</span>
                  </div>
                </div>
              </div>
              <div className="p-3 bg-slate-50 rounded-xl flex items-center gap-2 text-sm text-slate-600">
                {MapPinIcon && <MapPinIcon size={14} className="text-primary flex-shrink-0" />}
                {selected.detail.address}
              </div>
            </section>

            {/* Booking Info */}
            <DrawerSection title="Booking Information">
              <div className="bg-slate-50 rounded-xl p-3">
                <DrawerInfoRow label="Booking ID" value={<span className="text-primary font-bold">{selected.id.slice(0, 10)}</span>} />
                <DrawerInfoRow label="Service" value={selected.service} />
                <DrawerInfoRow label="Area" value={selected.area} />
                <DrawerInfoRow label="Scheduled" value={selected.scheduledDate} />
                <DrawerInfoRow label="Status" value={<Badge status={selected.status as StatusType} />} />
                <DrawerInfoRow label="Rider" value={selected.rider?.name || "Not Assigned"} />
              </div>
            </DrawerSection>

            {/* Vehicle Info */}
            <DrawerSection title="Vehicle Information">
              <div className="bg-slate-50 rounded-xl p-3">
                <DrawerInfoRow label="Car Number" value={selected.detail.carNo} />
                <DrawerInfoRow label="Car Model" value={selected.detail.carModel} />
                <DrawerInfoRow label="Car Type" value={selected.detail.carType} />
                <DrawerInfoRow label="Wash Type" value={selected.detail.washType} />
              </div>
            </DrawerSection>

            {/* Payment Info */}
            <DrawerSection title="Payment Information">
              <div className="bg-slate-50 rounded-xl p-3">
                <DrawerInfoRow label="Total Amount" value={<span className="font-bold text-emerald-600">{selected.detail.totalAmount}</span>} />
                <DrawerInfoRow label="Payment Method" value={selected.detail.paymentMethod} />
                <DrawerInfoRow label="Cash Status" value={selected.detail.cashStatus} />
              </div>
            </DrawerSection>

            {/* Timeline */}
            {selected.detail.timeline.length > 0 && (
              <DrawerSection title="Booking Timeline">
                <div className="space-y-5 relative ml-3">
                  <div className="absolute left-[-13px] top-2 bottom-2 w-0.5 bg-slate-100" />
                  {selected.detail.timeline.map((step, i) => (
                    <div key={i} className="relative pl-6">
                      <div className={cn(
                        "absolute left-[-19px] top-1 size-3.5 rounded-full border-4 border-white",
                        step.status === "completed" ? "bg-emerald-500" : step.status === "active" ? "bg-primary" : "bg-slate-300"
                      )} />
                      <p className={cn("text-xs font-bold", step.status === "upcoming" ? "text-slate-400" : "text-text-main")}>{step.step}</p>
                      <p className={cn("text-[10px]", step.status === "upcoming" ? "text-slate-300" : "text-slate-400")}>{step.time} &bull; {step.detail}</p>
                    </div>
                  ))}
                </div>
              </DrawerSection>
            )}
          </>
        )}
      </DetailDrawer>

      {/* Delete Confirmation Dialog */}
      <ConfirmationDialog
        isOpen={deleteDialog.isOpen}
        onClose={() => setDeleteDialog({ isOpen: false })}
        onConfirm={handleDeleteConfirm}
        title="Delete Booking"
        message={`Are you sure you want to delete booking for ${deleteDialog.bookingName}? This action cannot be undone.`}
        confirmText="Delete"
        variant="danger"
        isLoading={isDeleting}
      />

      {/* Edit Status Dialog */}
      {editDialog.isOpen && editDialog.booking && (
        <EditStatusDialog
          isOpen={editDialog.isOpen}
          booking={editDialog.booking}
          onClose={() => setEditDialog({ isOpen: false })}
          onSave={handleStatusSave}
        />
      )}
    </div>
  );
}
