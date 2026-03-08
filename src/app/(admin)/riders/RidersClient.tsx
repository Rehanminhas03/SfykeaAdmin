"use client";

import { useEffect, useMemo, useState } from "react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { fetchRiders } from "@/store/slices/ridersSlice";
import { fetchBookings } from "@/store/slices/bookingsSlice";
import { fetchPartners } from "@/store/slices/partnersSlice";
import { transformRider, paginationMeta, avatarColor } from "@/lib/transforms";
import type { UIRider } from "@/lib/transforms";
import SfykeaLoader from "@/components/ui/SfykeaLoader";
import Image from "next/image";
import Button from "@/components/ui/Button";
import MiniStatCard from "@/components/ui/MiniStatCard";
import FilterBar from "@/components/ui/FilterBar";
import Pagination from "@/components/ui/Pagination";
import DetailDrawer, { DrawerSection, DrawerInfoRow } from "@/components/ui/DetailDrawer";
import {
  Table, TableHeader, TableBody, TableRow, TableHead, TableCell,
} from "@/components/ui/Table";
import { iconMap } from "@/lib/constants";
import { Trash2 } from "lucide-react";
import ConfirmationDialog from "@/components/ui/ConfirmationDialog";
import EditRiderDialog from "@/components/riders/EditRiderDialog";
import CreateRiderDialog from "@/components/riders/CreateRiderDialog";
import ImageLightbox from "@/components/ui/ImageLightbox";
import { useRiderExport } from "@/hooks/useRiderExport";
import {
  exportAllRiders,
  searchRiders,
  deleteRiderAction,
  updateRiderAction,
  updateRiderStatusAction,
  createRiderAction,
} from "./actions";
import type { RiderStatus, RiderStats } from "@/types";
import type { FsBooking } from "@/types";

const PAGE_SIZE = 50;

interface ApprovedPartner {
  id: string;
  name: string;
}

const FILTER_TABS = [
  { label: "All", value: "all" },
  { label: "Online", value: "online" },
  { label: "Offline", value: "offline" },
  { label: "Busy", value: "busy" },
  { label: "Suspended", value: "suspended" },
];

const RIDER_STATUS_STYLES: Record<RiderStatus, { bg: string; text: string; dot: string; label: string }> = {
  online: { bg: "bg-emerald-50", text: "text-emerald-600", dot: "bg-emerald-500 animate-pulse", label: "Online" },
  busy: { bg: "bg-blue-50", text: "text-blue-600", dot: "bg-blue-500", label: "Busy" },
  offline: { bg: "bg-slate-100", text: "text-slate-600", dot: "bg-slate-400", label: "Offline" },
  suspended: { bg: "bg-red-50", text: "text-red-600", dot: "bg-red-500", label: "Suspended" },
};

export default function RidersClient() {
  const dispatch = useAppDispatch();
  const { rawRiders, loading: ridersLoading, loaded: ridersLoaded } = useAppSelector((s) => s.riders);
  const { items: rawBookings, loading: bookingsLoading, loaded: bookingsLoaded } = useAppSelector((s) => s.bookings);
  const { rawPartners, partnerRiders: fsPartnerRiders, loading: partnersLoading, loaded: partnersLoaded } = useAppSelector((s) => s.partners);

  const [currentPage, setCurrentPage] = useState(1);
  const [currentSort, setCurrentSort] = useState("jobs");
  const [activeTab, setActiveTab] = useState("all");
  const [selected, setSelected] = useState<UIRider | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState<UIRider[]>([]);
  const [selectedArea, setSelectedArea] = useState("all");
  const [deleteDialog, setDeleteDialog] = useState<{ isOpen: boolean; riderId?: string; riderName?: string }>({ isOpen: false });
  const [editDialog, setEditDialog] = useState<{ isOpen: boolean; rider?: UIRider }>({ isOpen: false });
  const [createDialog, setCreateDialog] = useState(false);
  const [credentialsDialog, setCredentialsDialog] = useState<{ email: string; password: string } | null>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);

  const { exportRiders } = useRiderExport();

  useEffect(() => {
    dispatch(fetchRiders());
    dispatch(fetchBookings());
    dispatch(fetchPartners());
  }, [dispatch]);

  // Build bookingsByRiderMap from bookings
  const bookingsByRider = useMemo(() => {
    const map = new Map<string, FsBooking[]>();
    for (const b of rawBookings) {
      const riderId = b.riderBoy?.email || b.riderId;
      if (!riderId) continue;
      const arr = map.get(riderId) || [];
      arr.push(b);
      map.set(riderId, arr);
    }
    return map;
  }, [rawBookings]);

  // Transform self riders
  const selfRiders = useMemo((): UIRider[] => {
    return rawRiders.map((r) => {
      const riderBookings = bookingsByRider.get(r.email || r.id) || [];
      return transformRider(r, riderBookings);
    });
  }, [rawRiders, bookingsByRider]);

  // Build partnerNameMap
  const partnerNameMap = useMemo(() => {
    return new Map(rawPartners.map((p) => [p.id, p.businessName || "Unknown Partner"]));
  }, [rawPartners]);

  // Convert approved partner riders to UIRider
  const partnerRidersList = useMemo((): UIRider[] => {
    return fsPartnerRiders
      .filter((r) => r.status === "approved")
      .map((r): UIRider => {
        const name = r.name || "Unknown";
        const parts = name.split(" ");
        const ini = parts.length >= 2 ? `${parts[0][0]}${parts[1][0]}`.toUpperCase() : name.slice(0, 2).toUpperCase();
        return {
          id: r.id,
          name,
          phone: r.phone || "\u2014",
          initials: ini,
          avatarColor: avatarColor(name),
          statusDotColor: "bg-emerald-500",
          imageUrl: null,
          areas: r.areas || [],
          jobs: 0,
          completedJobs: 0,
          status: "online",
          riderType: "partner",
          partnerName: r.partnerName || partnerNameMap.get(r.partnerId || "") || "Unknown Partner",
          detail: {
            email: r.email || "\u2014",
            password: "\u2014",
            joinedDate: "\u2014",
            totalEarnings: "\u2014",
            completionRate: "\u2014",
            recentJobs: [],
            town: "",
            city: "",
            address: "",
            cnicFrontUrl: r.cnicFrontUrl || null,
            cnicBackUrl: r.cnicBackUrl || null,
            bikeImageUrl: r.bikeImageUrl || null,
          },
        };
      });
  }, [fsPartnerRiders, partnerNameMap]);

  // Approved partners for the Create Rider dropdown
  const approvedPartners = useMemo((): ApprovedPartner[] => {
    return rawPartners
      .filter((p) => p.status === "approved")
      .map((p) => ({ id: p.id, name: p.businessName || "Unknown" }));
  }, [rawPartners]);

  // Merge self riders + partner riders (deduplicate by ID)
  const uiRiders = useMemo(() => {
    const selfIds = new Set(selfRiders.map((r) => r.id));
    const uniquePartnerRiders = partnerRidersList.filter((r) => !selfIds.has(r.id));
    return [...selfRiders, ...uniquePartnerRiders];
  }, [selfRiders, partnerRidersList]);

  // Merge partner-rider areas into the available areas pool
  const allAvailableAreas = useMemo(() => {
    // Collect all areas from bookings (booking-derived areas for riders)
    const areaSet = new Set<string>();
    for (const r of rawRiders) {
      if (Array.isArray(r.assignedAreas)) {
        for (const a of r.assignedAreas) if (a) areaSet.add(a);
      }
    }
    for (const b of rawBookings) {
      if (b.area) areaSet.add(b.area);
    }
    for (const r of partnerRidersList) {
      for (const a of r.areas) if (a) areaSet.add(a);
    }
    return Array.from(areaSet).sort();
  }, [rawRiders, rawBookings, partnerRidersList]);

  // Sort
  const sortedRiders = useMemo(() => {
    return [...uiRiders].sort((a, b) => {
      switch (currentSort) {
        case "name":
          return a.name.localeCompare(b.name);
        case "recent": {
          const dateA = a.detail.joinedDate === "\u2014" ? 0 : new Date(a.detail.joinedDate).getTime();
          const dateB = b.detail.joinedDate === "\u2014" ? 0 : new Date(b.detail.joinedDate).getTime();
          return dateB - dateA;
        }
        case "jobs":
        default:
          return b.jobs - a.jobs;
      }
    });
  }, [uiRiders, currentSort]);

  // Compute stats from ALL riders
  const stats = useMemo((): RiderStats => {
    const onlineCount = uiRiders.filter((r) => r.status === "online").length;
    const totalJobs = uiRiders.reduce((acc, r) => acc + r.jobs, 0);
    const avgJobs = selfRiders.length > 0 ? Math.round(totalJobs / selfRiders.length) : 0;
    return {
      totalRiders: uiRiders.length,
      onlineNow: onlineCount,
      avgRating: avgJobs,
      totalJobs: totalJobs.toLocaleString(),
    };
  }, [uiRiders, selfRiders.length]);

  // Paginate
  const { pageRiders, pagination } = useMemo(() => {
    const start = (currentPage - 1) * PAGE_SIZE;
    const pageRiders = sortedRiders.slice(start, start + PAGE_SIZE);
    const pagination = paginationMeta(uiRiders.length, currentPage, PAGE_SIZE);
    return { pageRiders, pagination };
  }, [sortedRiders, uiRiders.length, currentPage]);

  const isInitialLoading = (ridersLoading && !ridersLoaded) || (bookingsLoading && !bookingsLoaded) || (partnersLoading && !partnersLoaded);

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
    exportRiders(pageRiders);
  };

  const handleExportAll = async () => {
    try {
      const allData = await exportAllRiders();
      exportRiders(allData);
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
      const results = await searchRiders(query);
      setSearchResults(results);
    } catch (error) {
      console.error("Search failed:", error);
      setSearchResults([]);
    }
  };

  const handleDeleteClick = (rider: UIRider, e: React.MouseEvent) => {
    e.stopPropagation();
    setDeleteDialog({ isOpen: true, riderId: rider.id, riderName: rider.name });
  };

  const handleDeleteConfirm = async () => {
    if (!deleteDialog.riderId) return;
    setIsDeleting(true);
    try {
      const result = await deleteRiderAction(deleteDialog.riderId);
      if (result.success) {
        setDeleteDialog({ isOpen: false });
        setSelected(null);
      } else {
        alert(result.error || "Failed to delete rider");
      }
    } catch {
      alert("An error occurred while deleting the rider");
    } finally {
      setIsDeleting(false);
    }
  };

  const handleEditClick = (rider: UIRider, e: React.MouseEvent) => {
    e.stopPropagation();
    setEditDialog({ isOpen: true, rider });
  };

  const handleEditSave = async (updates: { riderName: string; email: string; mobile: string; areas: string[]; town: string; city: string; address: string }) => {
    if (!editDialog.rider) return;
    const result = await updateRiderAction(editDialog.rider.id, updates);
    if (result.success) {
      setEditDialog({ isOpen: false });
      setSelected(null);
    } else {
      alert(result.error || "Failed to update rider");
    }
  };

  const handleSuspendToggle = async () => {
    if (!selected) return;
    const newStatus = selected.status === "suspended" ? "free" : "suspended";
    const result = await updateRiderStatusAction(selected.id, newStatus);
    if (result.success) {
      setSelected(null);
    } else {
      alert(result.error || "Failed to update rider status");
    }
  };

  const handleAreaChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setSelectedArea(e.target.value);
  };

  const handleCreateSave = async (data: {
    riderName: string;
    email: string;
    mobile: string;
    password: string;
    status: string;
    imageUrl: string;
    areas: string[];
    riderType: "self" | "partner";
    partnerId?: string;
    town: string;
    city: string;
    address: string;
  }) => {
    const result = await createRiderAction(data);
    if (result.success) {
      setCreateDialog(false);
      // Show credentials dialog for partner riders
      if (data.riderType === "partner" && result.appPassword) {
        setCredentialsDialog({ email: data.email || data.mobile, password: result.appPassword });
      }
    } else {
      alert(result.error || "Failed to create rider");
    }
  };

  // Extract unique areas from current page riders
  const uniqueAreas = Array.from(
    new Set(pageRiders.flatMap((r) => r.areas).filter((a) => a && a !== "\u2014"))
  ).sort();

  const displayRiders = searchQuery.trim() ? searchResults : pageRiders;

  // Filter chain: status -> area
  let filteredRiders = activeTab === "all" ? displayRiders : displayRiders.filter((r) => r.status === activeTab);
  if (selectedArea !== "all") {
    filteredRiders = filteredRiders.filter((r) => r.areas.includes(selectedArea));
  }

  const EyeIcon = iconMap["Eye"];
  const PencilIcon = iconMap["Pencil"];
  const PhoneIcon = iconMap["Phone"];
  const MailIcon = iconMap["Mail"];
  const SearchIcon = iconMap["Search"];

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-text-main tracking-tight">Riders Management</h1>
          <p className="text-sm text-text-muted font-medium mt-1">Manage service providers and review applications</p>
        </div>
        <div className="flex items-center gap-3">
          <Button variant="secondary" icon="Download" onClick={handleExport}>
            Export Page
          </Button>
          <Button variant="secondary" icon="Database" onClick={handleExportAll}>
            Export All
          </Button>
          <Button variant="primary" icon="Plus" onClick={() => setCreateDialog(true)}>
            New Rider
          </Button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MiniStatCard icon="Bike" color="blue" label="Total Riders" value={stats.totalRiders} />
        <MiniStatCard icon="Wifi" color="emerald" label="Online Now" value={stats.onlineNow} />
        <MiniStatCard icon="BarChart3" color="purple" label="Avg. Jobs" value={stats.avgRating} />
        <MiniStatCard icon="CheckCircle" color="cyan" label="Total Jobs" value={stats.totalJobs} />
      </div>

      {/* Search Bar */}
      <div className="bg-white rounded-2xl border border-border-light shadow-sm p-4">
        <div className="relative">
          <div className="absolute inset-y-0 left-0 pl-3 flex items-center pointer-events-none">
            {SearchIcon && <SearchIcon className="size-5 text-slate-400" />}
          </div>
          <input
            type="text"
            placeholder="Search by rider name, email, or phone..."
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
            Found {filteredRiders.length} result{filteredRiders.length !== 1 ? "s" : ""}
          </p>
        )}
      </div>

      <FilterBar tabs={FILTER_TABS} activeTab={activeTab} onTabChange={setActiveTab}>
        <select
          value={selectedArea}
          onChange={handleAreaChange}
          className="px-3 py-2 border border-border-light rounded-lg text-xs font-medium text-text-muted bg-white focus:outline-none focus:border-primary appearance-none cursor-pointer"
        >
          <option value="all">All Areas</option>
          {uniqueAreas.map((area) => (
            <option key={area} value={area}>{area}</option>
          ))}
        </select>
        <select
          value={currentSort}
          onChange={handleSortChange}
          className="px-3 py-2 border border-border-light rounded-lg text-xs font-medium text-text-muted bg-white focus:outline-none focus:border-primary appearance-none cursor-pointer"
        >
          <option value="jobs">Sort by: Jobs</option>
          <option value="name">Sort by: Name</option>
          <option value="recent">Sort by: Recent</option>
        </select>
      </FilterBar>

      <div className="bg-white rounded-2xl border border-border-light shadow-sm overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Rider</TableHead>
              <TableHead>Type</TableHead>
              <TableHead>Areas</TableHead>
              <TableHead>Jobs</TableHead>
              <TableHead>Completed</TableHead>
              <TableHead>Completion</TableHead>
              <TableHead>Earnings</TableHead>
              <TableHead>Status</TableHead>
              <TableHead align="right">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredRiders.map((rider) => {
              const statusStyle = RIDER_STATUS_STYLES[rider.status as RiderStatus];
              return (
                <TableRow key={rider.id} onClick={() => setSelected(rider)} className="cursor-pointer">
                  <TableCell>
                    <div className="flex items-center gap-3">
                      <div className="relative">
                        {rider.imageUrl ? (
                          <Image src={rider.imageUrl} alt={rider.name} width={40} height={40} className="size-10 rounded-full object-cover" unoptimized />
                        ) : (
                          <div className={`size-10 rounded-full bg-gradient-to-br ${rider.avatarColor} flex items-center justify-center text-white font-bold text-sm`}>{rider.initials}</div>
                        )}
                        <span className={`absolute -bottom-0.5 -right-0.5 size-3 ${rider.statusDotColor} rounded-full border-2 border-white`} />
                      </div>
                      <div>
                        <p className="text-sm font-bold text-text-main">{rider.name}</p>
                        <p className="text-[10px] text-slate-400">{rider.phone}</p>
                      </div>
                    </div>
                  </TableCell>
                  <TableCell>
                    {rider.riderType === "partner" ? (
                      <span className="inline-flex flex-col gap-0.5">
                        <span className="px-2 py-0.5 bg-blue-100 text-blue-700 text-[10px] font-bold rounded-full">Partner</span>
                        {rider.partnerName && (
                          <span className="text-[9px] text-slate-400 truncate max-w-[80px]">{rider.partnerName}</span>
                        )}
                      </span>
                    ) : (
                      <span className="px-2 py-0.5 bg-slate-100 text-slate-600 text-[10px] font-bold rounded-full">Self</span>
                    )}
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-1 flex-wrap">
                      {rider.areas.length > 0 ? rider.areas.slice(0, 2).map((area) => (
                        <span key={area} className="px-2 py-0.5 bg-blue-50 text-blue-600 text-[10px] font-bold rounded">{area}</span>
                      )) : (
                        <span className="text-xs text-slate-400">&mdash;</span>
                      )}
                      {rider.areas.length > 2 && (
                        <span className="px-2 py-0.5 bg-slate-100 text-slate-500 text-[10px] font-bold rounded">+{rider.areas.length - 2}</span>
                      )}
                    </div>
                  </TableCell>
                  <TableCell><span className="text-sm font-bold text-text-main">{rider.jobs}</span></TableCell>
                  <TableCell><span className="text-sm font-bold text-emerald-600">{rider.completedJobs}</span></TableCell>
                  <TableCell><span className="text-sm font-medium text-text-main">{rider.detail.completionRate}</span></TableCell>
                  <TableCell><span className="text-sm font-bold text-emerald-600">{rider.detail.totalEarnings}</span></TableCell>
                  <TableCell>
                    <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[10px] font-bold uppercase border ${statusStyle.bg} ${statusStyle.text}`}>
                      <span className={`size-1.5 rounded-full ${statusStyle.dot}`} />{statusStyle.label}
                    </span>
                  </TableCell>
                  <TableCell align="right">
                    <div className="flex items-center justify-end gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      <button onClick={(e) => { e.stopPropagation(); setSelected(rider); }} className="p-1.5 rounded-lg text-slate-400 hover:text-primary hover:bg-blue-50 transition-colors cursor-pointer">
                        <EyeIcon size={16} />
                      </button>
                      <button onClick={(e) => handleEditClick(rider, e)} className="p-1.5 rounded-lg text-slate-400 hover:text-primary hover:bg-blue-50 transition-colors cursor-pointer">
                        <PencilIcon size={16} />
                      </button>
                      <button onClick={(e) => handleDeleteClick(rider, e)} className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer">
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>

        {filteredRiders.length === 0 && (
          <div className="flex flex-col items-center gap-2 py-12">
            {SearchIcon && <SearchIcon className="size-12 text-slate-300" />}
            <p className="text-sm font-medium text-slate-500">
              {searchQuery ? "No riders found matching your search" : "No riders found"}
            </p>
          </div>
        )}

        {!searchQuery && filteredRiders.length > 0 && (
          <Pagination
            currentPage={pagination.currentPage}
            totalPages={pagination.totalPages}
            totalItems={pagination.totalItems}
            itemsPerPage={pagination.itemsPerPage}
            onPageChange={handlePageChange}
          />
        )}
      </div>

      <DetailDrawer isOpen={!!selected} onClose={() => setSelected(null)} title="Rider Details"
        footer={selected && (
          <div className="space-y-2">
            <div className="flex gap-2">
              <button
                onClick={handleSuspendToggle}
                className={`flex-1 py-2.5 rounded-xl font-bold text-sm transition-colors cursor-pointer ${
                  selected.status === "suspended"
                    ? "bg-emerald-50 border border-emerald-200 text-emerald-600 hover:bg-emerald-100"
                    : "bg-red-50 border border-red-200 text-red-600 hover:bg-red-100"
                }`}
              >
                {selected.status === "suspended" ? "Activate" : "Suspend"}
              </button>
              <button
                onClick={() => setEditDialog({ isOpen: true, rider: selected })}
                className="flex-1 py-2.5 bg-primary text-white rounded-xl font-bold text-sm hover:brightness-110 transition-all cursor-pointer shadow-lg shadow-blue-500/20"
              >
                Edit Rider
              </button>
            </div>
            <button
              onClick={() => setDeleteDialog({ isOpen: true, riderId: selected.id, riderName: selected.name })}
              className="w-full py-2.5 bg-red-50 border border-red-200 text-red-600 rounded-xl font-bold text-sm hover:bg-red-100 transition-colors cursor-pointer"
            >
              Delete Rider
            </button>
          </div>
        )}
      >
        {selected && (() => {
          const statusStyle = RIDER_STATUS_STYLES[selected.status as RiderStatus];
          return (
            <>
              <section>
                <div className="flex items-center gap-4 mb-4">
                  <div className="relative">
                    {selected.imageUrl ? (
                      <Image src={selected.imageUrl} alt={selected.name} width={56} height={56} className="size-14 rounded-2xl object-cover shadow-lg" unoptimized />
                    ) : (
                      <div className={`size-14 rounded-2xl bg-gradient-to-br ${selected.avatarColor} flex items-center justify-center text-white font-bold text-lg shadow-lg`}>{selected.initials}</div>
                    )}
                    <span className={`absolute -bottom-0.5 -right-0.5 size-4 ${selected.statusDotColor} rounded-full border-3 border-white`} />
                  </div>
                  <div>
                    <h3 className="text-lg font-bold text-text-main leading-none">{selected.name}</h3>
                    <div className="flex items-center gap-1 mt-1 text-slate-400">
                      {PhoneIcon && <PhoneIcon size={12} />}
                      <span className="text-sm">{selected.phone}</span>
                    </div>
                    <span className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full text-[10px] font-bold uppercase mt-1 ${statusStyle.bg} ${statusStyle.text}`}>
                      <span className={`size-1.5 rounded-full ${statusStyle.dot}`} />{statusStyle.label}
                    </span>
                  </div>
                </div>
                {selected.detail.email && selected.detail.email !== "\u2014" && (
                  <div className="flex items-center gap-2 text-sm text-slate-500">
                    {MailIcon && <MailIcon size={14} className="text-slate-400" />}{selected.detail.email}
                  </div>
                )}
              </section>

              <DrawerSection title="Overview">
                <div className="bg-slate-50 rounded-xl p-3">
                  <DrawerInfoRow label="Rider ID" value={<span className="text-primary font-bold">{selected.id.slice(0, 12)}</span>} />
                  <DrawerInfoRow label="Password" value={<span className="font-mono text-sm">{selected.detail.password}</span>} />
                  <DrawerInfoRow label="Joined" value={selected.detail.joinedDate} />
                  <DrawerInfoRow label="Areas" value={selected.areas.join(", ") || "\u2014"} />
                </div>
              </DrawerSection>

              {(selected.detail.town || selected.detail.city || selected.detail.address) && (
                <DrawerSection title="Location">
                  <div className="bg-slate-50 rounded-xl p-3">
                    <DrawerInfoRow label="Town" value={selected.detail.town || "\u2014"} />
                    <DrawerInfoRow label="City" value={selected.detail.city || "\u2014"} />
                    <DrawerInfoRow label="Address" value={selected.detail.address || "\u2014"} />
                  </div>
                </DrawerSection>
              )}

              <DrawerSection title="Performance">
                <div className="grid grid-cols-3 gap-3">
                  <div className="p-3 bg-slate-50 rounded-xl text-center">
                    <p className="text-lg font-black text-text-main mb-1">{selected.jobs}</p>
                    <p className="text-[10px] text-slate-400 uppercase font-bold">Total Jobs</p>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-xl text-center">
                    <p className="text-lg font-black text-emerald-600 mb-1">{selected.completedJobs}</p>
                    <p className="text-[10px] text-slate-400 uppercase font-bold">Completed</p>
                  </div>
                  <div className="p-3 bg-slate-50 rounded-xl text-center">
                    <p className="text-lg font-black text-text-main mb-1">{selected.detail.completionRate}</p>
                    <p className="text-[10px] text-slate-400 uppercase font-bold">Completion</p>
                  </div>
                </div>
              </DrawerSection>

              <DrawerSection title="Earnings">
                <div className="flex justify-between items-center bg-emerald-50 p-4 rounded-xl">
                  <span className="text-sm font-semibold text-emerald-700">Total Earnings</span>
                  <span className="text-lg font-black text-emerald-700">{selected.detail.totalEarnings}</span>
                </div>
              </DrawerSection>

              {(selected.detail.cnicFrontUrl || selected.detail.cnicBackUrl || selected.detail.bikeImageUrl) && (
                <DrawerSection title="Uploaded Documents">
                  <div className="space-y-3">
                    {selected.detail.bikeImageUrl && (
                      <div>
                        <p className="text-[10px] text-slate-400 uppercase font-bold mb-1.5">Vehicle Photo</p>
                        <div className="rounded-xl overflow-hidden border border-border-light cursor-pointer" onClick={() => setLightboxUrl(selected.detail.bikeImageUrl!)}>
                          <img src={selected.detail.bikeImageUrl} alt="Vehicle" className="w-full max-h-40 object-cover hover:opacity-80 transition-opacity" />
                        </div>
                      </div>
                    )}
                    {(selected.detail.cnicFrontUrl || selected.detail.cnicBackUrl) && (
                      <div className="grid grid-cols-2 gap-3">
                        {selected.detail.cnicFrontUrl && (
                          <div>
                            <p className="text-[10px] text-slate-400 uppercase font-bold mb-1.5">CNIC Front</p>
                            <div className="rounded-lg overflow-hidden border border-border-light cursor-pointer" onClick={() => setLightboxUrl(selected.detail.cnicFrontUrl!)}>
                              <img src={selected.detail.cnicFrontUrl} alt="CNIC Front" className="w-full max-h-28 object-cover hover:opacity-80 transition-opacity" />
                            </div>
                          </div>
                        )}
                        {selected.detail.cnicBackUrl && (
                          <div>
                            <p className="text-[10px] text-slate-400 uppercase font-bold mb-1.5">CNIC Back</p>
                            <div className="rounded-lg overflow-hidden border border-border-light cursor-pointer" onClick={() => setLightboxUrl(selected.detail.cnicBackUrl!)}>
                              <img src={selected.detail.cnicBackUrl} alt="CNIC Back" className="w-full max-h-28 object-cover hover:opacity-80 transition-opacity" />
                            </div>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </DrawerSection>
              )}

              {selected.detail.recentJobs.length > 0 && (
                <DrawerSection title="Recent Jobs">
                  <div className="space-y-2">
                    {selected.detail.recentJobs.map((j) => (
                      <div key={j.id} className="flex items-center justify-between p-3 bg-slate-50 rounded-xl">
                        <div>
                          <p className="text-xs font-bold text-primary">{j.id}</p>
                          <p className="text-[11px] text-slate-400">{j.service} &bull; {j.area}</p>
                        </div>
                        <div className="text-right">
                          <p className="text-xs font-bold text-text-main">{j.amount}</p>
                          <p className="text-[10px] text-slate-400">{j.date}</p>
                        </div>
                      </div>
                    ))}
                  </div>
                </DrawerSection>
              )}
            </>
          );
        })()}
      </DetailDrawer>

      {/* Delete Confirmation Dialog */}
      <ConfirmationDialog
        isOpen={deleteDialog.isOpen}
        onClose={() => setDeleteDialog({ isOpen: false })}
        onConfirm={handleDeleteConfirm}
        title="Delete Rider"
        message={`Are you sure you want to delete ${deleteDialog.riderName}? This action cannot be undone.`}
        confirmText="Delete"
        variant="danger"
        isLoading={isDeleting}
      />

      {/* Edit Rider Dialog */}
      {editDialog.isOpen && editDialog.rider && (
        <EditRiderDialog
          isOpen={editDialog.isOpen}
          rider={editDialog.rider}
          availableAreas={allAvailableAreas}
          onClose={() => setEditDialog({ isOpen: false })}
          onSave={handleEditSave}
        />
      )}

      {/* Create Rider Dialog */}
      <CreateRiderDialog
        isOpen={createDialog}
        availableAreas={allAvailableAreas}
        approvedPartners={approvedPartners}
        onClose={() => setCreateDialog(false)}
        onSave={handleCreateSave}
      />

      {/* Credentials Dialog — shown after partner rider creation */}
      {credentialsDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" />
          <div className="relative bg-white rounded-2xl max-w-md w-full mx-4 p-8 text-center">
            <div className="w-16 h-16 bg-emerald-100 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="material-symbols-outlined text-emerald-600 text-3xl">check_circle</span>
            </div>
            <h2 className="text-xl font-bold text-slate-800 mb-2">Rider Created Successfully!</h2>
            <p className="text-slate-500 text-sm mb-4">
              Share these login credentials with the rider so they can access the app.
            </p>
            <div className="bg-slate-50 border border-border-light rounded-xl p-4 mb-6 text-left space-y-3">
              <p className="text-[10px] font-bold text-slate-400 uppercase tracking-widest mb-2">App Login Credentials</p>
              <div>
                <p className="text-[10px] font-semibold text-slate-400 uppercase mb-0.5">Email / Phone</p>
                <p className="text-sm font-mono font-semibold text-text-main">{credentialsDialog.email}</p>
              </div>
              <div>
                <p className="text-[10px] font-semibold text-slate-400 uppercase mb-0.5">Password</p>
                <div className="flex items-center gap-2">
                  <p className="text-sm font-mono font-semibold text-primary">{credentialsDialog.password}</p>
                  <button
                    type="button"
                    onClick={() => navigator.clipboard?.writeText(credentialsDialog.password)}
                    className="text-slate-400 hover:text-primary transition-colors"
                    title="Copy password"
                  >
                    <span className="material-symbols-outlined text-[16px]">content_copy</span>
                  </button>
                </div>
              </div>
            </div>
            <button
              onClick={() => setCredentialsDialog(null)}
              className="bg-primary text-white px-6 py-2.5 rounded-lg font-semibold hover:bg-primary/90 transition-colors w-full"
            >
              Done
            </button>
          </div>
        </div>
      )}

      <ImageLightbox url={lightboxUrl} onClose={() => setLightboxUrl(null)} />
    </div>
  );
}
