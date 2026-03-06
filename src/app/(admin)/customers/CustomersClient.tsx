"use client";

import { useEffect, useMemo, useState } from "react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { fetchUsers } from "@/store/slices/usersSlice";
import { fetchBookings } from "@/store/slices/bookingsSlice";
import { transformUser, paginationMeta } from "@/lib/transforms";
import SfykeaLoader from "@/components/ui/SfykeaLoader";
import Button from "@/components/ui/Button";
import MiniStatCard from "@/components/ui/MiniStatCard";
import FilterBar from "@/components/ui/FilterBar";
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
import { Trash2 } from "lucide-react";
import ConfirmationDialog from "@/components/ui/ConfirmationDialog";
import EditCustomerDialog from "@/components/customers/EditCustomerDialog";
import { useCustomerExport } from "@/hooks/useCustomerExport";
import { exportAllCustomers, searchCustomers, deleteCustomer, updateCustomer } from "./actions";
import type { UICustomer } from "@/lib/transforms";
import type { FsBooking } from "@/types";

const PAGE_SIZE = 100;

const FILTER_TABS = [
  { label: "All", value: "all" },
  { label: "Active", value: "active" },
  { label: "Premium", value: "premium" },
  { label: "Inactive", value: "inactive" },
];

export default function CustomersClient() {
  const dispatch = useAppDispatch();
  const { items: rawUsers, loading: usersLoading, loaded: usersLoaded } = useAppSelector((s) => s.users);
  const { items: rawBookings, loading: bookingsLoading, loaded: bookingsLoaded } = useAppSelector((s) => s.bookings);

  const [currentPage, setCurrentPage] = useState(1);
  const [currentSort, setCurrentSort] = useState("bookings");
  const [activeTab, setActiveTab] = useState("all");
  const [selected, setSelected] = useState<UICustomer | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<UICustomer[]>([]);
  const [deleteDialog, setDeleteDialog] = useState<{ isOpen: boolean; customerId?: string; customerName?: string }>({ isOpen: false });
  const [editDialog, setEditDialog] = useState<{ isOpen: boolean; customer?: UICustomer }>({ isOpen: false });
  const [isDeleting, setIsDeleting] = useState(false);

  const { exportCustomers } = useCustomerExport();

  useEffect(() => {
    dispatch(fetchUsers());
    dispatch(fetchBookings());
  }, [dispatch]);

  // Derive bookingsByPhone from bookings
  const bookingsByPhone = useMemo(() => {
    const map = new Map<string, FsBooking[]>();
    for (const b of rawBookings) {
      if (!b.phone) continue;
      const arr = map.get(b.phone) || [];
      arr.push(b);
      map.set(b.phone, arr);
    }
    return map;
  }, [rawBookings]);

  // Transform all users with their booking data
  const uiCustomers = useMemo(() => {
    return rawUsers.map((u) => {
      const userBookings = u.phone ? (bookingsByPhone.get(u.phone) || []) : [];
      return transformUser(u, userBookings);
    });
  }, [rawUsers, bookingsByPhone]);

  // Sort
  const sortedCustomers = useMemo(() => {
    return [...uiCustomers].sort((a, b) => {
      switch (currentSort) {
        case "name":
          return a.name.localeCompare(b.name);
        case "recent": {
          const dateA = a.lastBookingDate === "\u2014" ? 0 : new Date(a.lastBookingDate).getTime();
          const dateB = b.lastBookingDate === "\u2014" ? 0 : new Date(b.lastBookingDate).getTime();
          return dateB - dateA;
        }
        case "bookings":
        default:
          return b.bookings - a.bookings;
      }
    });
  }, [uiCustomers, currentSort]);

  // Stats from ALL customers
  const stats = useMemo(() => {
    const repeatCount = uiCustomers.filter((c) => c.bookings > 1).length;
    const repeatRate = rawUsers.length > 0 ? `${Math.round((repeatCount / rawUsers.length) * 100)}%` : "0%";

    // Calculate "New This Month" from userRegTime
    const now = new Date();
    const currentMonth = now.getMonth();
    const currentYear = now.getFullYear();
    const newThisMonthCount = rawUsers.filter((u) => {
      if (!u.userRegTime) return false;
      const regDate = new Date(u.userRegTime.replace(" ", "T"));
      return !isNaN(regDate.getTime()) &&
        regDate.getMonth() === currentMonth &&
        regDate.getFullYear() === currentYear;
    }).length;

    return {
      totalCustomers: rawUsers.length.toLocaleString(),
      newThisMonth: newThisMonthCount.toLocaleString(),
      premiumMembers: repeatCount.toLocaleString(),
      repeatRate,
    };
  }, [uiCustomers, rawUsers]);

  // Paginate
  const { pageCustomers, pagination } = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    const pageCustomers = sortedCustomers.slice(start, start + PAGE_SIZE);
    const pagination = paginationMeta(rawUsers.length, currentPage, PAGE_SIZE);
    return { pageCustomers, pagination };
  }, [sortedCustomers, rawUsers.length, currentPage]);

  const isInitialLoading = (usersLoading && !usersLoaded) || (bookingsLoading && !bookingsLoaded);

  if (isInitialLoading) {
    return <SfykeaLoader />;
  }

  const handlePageChange = (page: number) => {
    setCurrentPage(page);
  };

  const handleSortChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setCurrentSort(e.target.value);
    setCurrentPage(1);
  };

  const handleExport = () => {
    exportCustomers(pageCustomers);
  };

  const handleExportAll = async () => {
    try {
      const allData = await exportAllCustomers();
      exportCustomers(allData);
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
      const results = await searchCustomers(query);
      setSearchResults(results);
    } catch (error) {
      console.error("Search failed:", error);
      setSearchResults([]);
    }
  };

  const handleDeleteClick = (customer: UICustomer, e: React.MouseEvent) => {
    e.stopPropagation();
    setDeleteDialog({ isOpen: true, customerId: customer.id, customerName: customer.name });
  };

  const handleDeleteConfirm = async () => {
    if (!deleteDialog.customerId) return;
    setIsDeleting(true);
    try {
      const result = await deleteCustomer(deleteDialog.customerId);
      if (result.success) {
        setDeleteDialog({ isOpen: false });
        setSelected(null);
      } else {
        alert(result.error || "Failed to delete customer");
      }
    } catch {
      alert("An error occurred while deleting the customer");
    } finally {
      setIsDeleting(false);
    }
  };

  const handleEditClick = (customer: UICustomer, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditDialog({ isOpen: true, customer });
  };

  const handleEditSave = async (updates: { firstName: string; lastName: string; email: string; phone: string }) => {
    if (!editDialog.customer) return;
    const result = await updateCustomer(editDialog.customer.id, updates);
    if (result.success) {
      setEditDialog({ isOpen: false });
      setSelected(null);
    } else {
      alert(result.error || "Failed to update customer");
    }
  };

  const displayCustomers = searchQuery.trim() ? searchResults : pageCustomers;

  const filteredCustomers =
    activeTab === "all"
      ? displayCustomers
      : activeTab === "premium"
        ? displayCustomers.filter((c) => c.membershipTier === "Platinum" || c.membershipTier === "Gold")
        : displayCustomers.filter((c) => c.status === activeTab);

  const EyeIcon = iconMap["Eye"];
  const PencilIcon = iconMap["Pencil"];
  const PhoneIcon = iconMap["Phone"];
  const StarIcon = iconMap["Star"];
  const MapPinIcon = iconMap["MapPin"];
  const MailIcon = iconMap["Mail"];
  const SearchIcon = iconMap["Search"];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-text-main tracking-tight">Customers</h1>
          <p className="text-sm text-text-muted font-medium mt-1">
            Manage customer accounts and view history
          </p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="secondary" icon="Download" onClick={handleExport}>
            Export Page
          </Button>
          <Button variant="primary" icon="Database" onClick={handleExportAll}>
            Export All (5K)
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MiniStatCard icon="Users" color="blue" label="Total Customers" value={stats.totalCustomers} />
        <MiniStatCard icon="UserPlus" color="emerald" label="New This Month" value={stats.newThisMonth} />
        <MiniStatCard icon="Star" color="purple" label="Repeat Customers" value={stats.premiumMembers} />
        <MiniStatCard icon="RefreshCw" color="amber" label="Repeat Rate" value={stats.repeatRate} />
      </div>

      {/* Search Bar */}
      <div className="bg-white rounded-2xl border border-border-light shadow-sm p-4">
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            {SearchIcon && <SearchIcon className="size-5 text-slate-400" />}
          </div>
          <input
            type="text"
            placeholder="Search by customer name, email, or phone..."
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
            Found {filteredCustomers.length} result{filteredCustomers.length !== 1 ? 's' : ''}
          </p>
        )}
      </div>

      <FilterBar tabs={FILTER_TABS} activeTab={activeTab} onTabChange={setActiveTab}>
        <select
          value={currentSort}
          onChange={handleSortChange}
          className="px-3 py-2 border border-border-light rounded-lg text-xs font-medium text-text-muted bg-white focus:outline-none focus:border-primary appearance-none cursor-pointer"
        >
          <option value="bookings">Sort by: Bookings</option>
          <option value="name">Sort by: Name</option>
          <option value="recent">Sort by: Recent</option>
        </select>
      </FilterBar>

      <div className="bg-white rounded-2xl border border-border-light shadow-sm overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Customer</TableHead>
              <TableHead>Contact</TableHead>
              <TableHead>Location</TableHead>
              <TableHead>Bookings</TableHead>
              <TableHead>Total Spent</TableHead>
              <TableHead>Last Booking</TableHead>
              <TableHead>Status</TableHead>
              <TableHead align="right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredCustomers.map((customer) => (
              <TableRow key={customer.id} onClick={() => setSelected(customer)} className="cursor-pointer">
                <TableCell>
                  <div className={cn("flex items-center gap-3", customer.status === "inactive" && "opacity-60")}>
                    <div
                      className={`size-10 rounded-full bg-gradient-to-br ${customer.avatarColor} flex items-center justify-center text-white font-bold text-sm`}
                    >
                      {customer.initials}
                    </div>
                    <div>
                      <p className="text-sm font-bold text-text-main">{customer.name}</p>
                      <span
                        className={`inline-flex items-center gap-1 px-1.5 py-0.5 ${customer.membershipBg} ${customer.membershipText} text-[9px] font-bold rounded mt-0.5`}
                      >
                        {customer.membershipTier}
                      </span>
                    </div>
                  </div>
                </TableCell>
                <TableCell>
                  <div>
                    <p className="text-sm text-text-main">{customer.email}</p>
                    <p className="text-[11px] text-slate-400">{customer.phone}</p>
                  </div>
                </TableCell>
                <TableCell>
                  <span className="text-sm text-slate-600">{customer.location}</span>
                </TableCell>
                <TableCell>
                  <span className="text-sm font-bold text-text-main">{customer.bookings}</span>
                </TableCell>
                <TableCell>
                  <span className={cn(
                    "text-sm font-bold",
                    customer.status === "inactive" ? "text-slate-500" : "text-emerald-600"
                  )}>
                    {customer.totalSpent}
                  </span>
                </TableCell>
                <TableCell>
                  <div>
                    <p className="text-sm text-text-main">{customer.lastBookingDate}</p>
                    <p className="text-[10px] text-slate-400">{customer.lastBookingRelative}</p>
                  </div>
                </TableCell>
                <TableCell>
                  <span
                    className={cn(
                      "inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold uppercase border",
                      customer.status === "active"
                        ? "bg-emerald-50 text-emerald-600 border-emerald-100"
                        : "bg-slate-100 text-slate-500 border-slate-200"
                    )}
                  >
                    <span
                      className={cn(
                        "size-1.5 rounded-full",
                        customer.status === "active" ? "bg-emerald-500" : "bg-slate-400"
                      )}
                    />
                    {customer.status === "active" ? "Active" : "Inactive"}
                  </span>
                </TableCell>
                <TableCell align="right">
                  <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={(e) => { e.stopPropagation(); setSelected(customer); }} className="p-1.5 rounded-lg text-slate-400 hover:text-primary hover:bg-blue-50 transition-colors cursor-pointer">
                      <EyeIcon size={16} />
                    </button>
                    <button onClick={(e) => handleEditClick(customer, e)} className="p-1.5 rounded-lg text-slate-400 hover:text-primary hover:bg-blue-50 transition-colors cursor-pointer">
                      <PencilIcon size={16} />
                    </button>
                    <button onClick={(e) => handleDeleteClick(customer, e)} className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer">
                      <Trash2 size={16} />
                    </button>
                  </div>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>

        {filteredCustomers.length === 0 && (
          <div className="flex flex-col items-center gap-2 py-12">
            {SearchIcon && <SearchIcon className="size-12 text-slate-300" />}
            <p className="text-sm font-medium text-slate-500">
              {searchQuery ? "No customers found matching your search" : "No customers found"}
            </p>
          </div>
        )}

        {!searchQuery && filteredCustomers.length > 0 && (
          <Pagination
            currentPage={pagination.currentPage}
            totalPages={pagination.totalPages}
            totalItems={pagination.totalItems}
            itemsPerPage={pagination.itemsPerPage}
            onPageChange={handlePageChange}
          />
        )}
      </div>

      <DetailDrawer isOpen={!!selected} onClose={() => setSelected(null)} title="Customer Details"
        footer={selected && (
          <div className="space-y-2">
            <button
              onClick={() => setEditDialog({ isOpen: true, customer: selected })}
              className="w-full py-2.5 bg-primary text-white rounded-xl font-bold text-sm hover:brightness-110 transition-all cursor-pointer shadow-lg shadow-blue-500/20"
            >
              Edit Customer
            </button>
            <button
              onClick={() => setDeleteDialog({ isOpen: true, customerId: selected.id, customerName: selected.name })}
              className="w-full py-2.5 bg-red-50 border border-red-200 text-red-600 rounded-xl font-bold text-sm hover:bg-red-100 transition-colors cursor-pointer"
            >
              Delete Customer
            </button>
          </div>
        )}
      >
        {selected && (
          <>
            <section>
              <div className="flex items-center gap-4 mb-4">
                <div className={`size-14 rounded-2xl bg-gradient-to-br ${selected.avatarColor} flex items-center justify-center text-white font-bold text-lg shadow-lg`}>{selected.initials}</div>
                <div>
                  <h3 className="text-lg font-bold text-text-main leading-none">{selected.name}</h3>
                  <span className={`inline-flex items-center gap-1 px-2 py-0.5 ${selected.membershipBg} ${selected.membershipText} text-[10px] font-bold rounded mt-1`}>
                    {StarIcon && <StarIcon size={10} />}{selected.membershipTier}
                  </span>
                  <span
                    className={cn(
                      "inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ml-2",
                      selected.status === "active" ? "bg-emerald-50 text-emerald-600" : "bg-slate-100 text-slate-500"
                    )}
                  >
                    <span className={cn("size-1.5 rounded-full", selected.status === "active" ? "bg-emerald-500" : "bg-slate-400")} />
                    {selected.status === "active" ? "Active" : "Inactive"}
                  </span>
                </div>
              </div>
              <div className="space-y-2">
                <div className="flex items-center gap-2 text-sm text-slate-500">
                  {MailIcon && <MailIcon size={14} className="text-slate-400" />}{selected.email}
                </div>
                <div className="flex items-center gap-2 text-sm text-slate-500">
                  {PhoneIcon && <PhoneIcon size={14} className="text-slate-400" />}{selected.phone}
                </div>
                <div className="flex items-center gap-2 text-sm text-slate-500">
                  {MapPinIcon && <MapPinIcon size={14} className="text-slate-400" />}{selected.detail.address}
                </div>
              </div>
            </section>

            <DrawerSection title="Overview">
              <div className="bg-slate-50 rounded-xl p-3">
                <DrawerInfoRow label="Customer ID" value={<span className="text-primary font-bold">{selected.id.slice(0, 12)}</span>} />
                <DrawerInfoRow label="Joined" value={selected.detail.joinedDate} />
                <DrawerInfoRow label="Location" value={selected.location} />
                <DrawerInfoRow label="Total Bookings" value={selected.bookings} />
                <DrawerInfoRow label="Completed" value={selected.completedBookings} />
                <DrawerInfoRow label="Avg. Order Value" value={selected.detail.avgOrderValue} />
                <DrawerInfoRow label="Wallet Balance" value={<span className="font-bold text-emerald-600">{selected.walletBalance}</span>} />
              </div>
            </DrawerSection>

            <DrawerSection title="Preferences">
              <div className="grid grid-cols-2 gap-3">
                <div className="p-3 bg-slate-50 rounded-xl text-center">
                  <p className="text-sm font-black text-text-main mb-1">{selected.detail.preferredService}</p>
                  <p className="text-[10px] text-slate-400 uppercase font-bold">Fav Service</p>
                </div>
                <div className="p-3 bg-slate-50 rounded-xl text-center">
                  <p className="text-sm font-black text-text-main mb-1">{selected.detail.preferredPayment}</p>
                  <p className="text-[10px] text-slate-400 uppercase font-bold">Payment</p>
                </div>
              </div>
            </DrawerSection>

            <DrawerSection title="Spending">
              <div className="flex justify-between items-center bg-emerald-50 p-4 rounded-xl">
                <span className="text-sm font-semibold text-emerald-700">Total Spent</span>
                <span className="text-lg font-black text-emerald-700">{selected.totalSpent}</span>
              </div>
            </DrawerSection>

            {selected.detail.recentBookings.length > 0 && (
              <DrawerSection title="Recent Bookings">
                <div className="space-y-2">
                  {selected.detail.recentBookings.map((b) => (
                    <div key={b.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl">
                      <div>
                        <p className="text-xs font-bold text-primary">{b.id}</p>
                        <p className="text-[11px] text-slate-400">{b.service}</p>
                      </div>
                      <div className="text-right">
                        <p className="text-xs font-bold text-text-main">{b.amount}</p>
                        <p className="text-[10px] text-slate-400">{b.date}</p>
                      </div>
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
        title="Delete Customer"
        message={`Are you sure you want to delete ${deleteDialog.customerName}? This action cannot be undone.`}
        confirmText="Delete"
        variant="danger"
        isLoading={isDeleting}
      />

      {/* Edit Customer Dialog */}
      {editDialog.isOpen && editDialog.customer && (
        <EditCustomerDialog
          isOpen={editDialog.isOpen}
          customer={editDialog.customer}
          onClose={() => setEditDialog({ isOpen: false })}
          onSave={handleEditSave}
        />
      )}
    </div>
  );
}
