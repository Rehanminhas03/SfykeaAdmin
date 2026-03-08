"use client";

import { useEffect, useMemo, useState, useCallback } from "react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { fetchPartners, invalidatePartners } from "@/store/slices/partnersSlice";
import { avatarColor } from "@/lib/transforms";
import SfykeaLoader from "@/components/ui/SfykeaLoader";
import Button from "@/components/ui/Button";
import MiniStatCard from "@/components/ui/MiniStatCard";
import FilterBar from "@/components/ui/FilterBar";
import Badge from "@/components/ui/Badge";
import DetailDrawer, { DrawerSection, DrawerInfoRow } from "@/components/ui/DetailDrawer";
import {
  Table, TableHeader, TableBody, TableRow, TableHead, TableCell,
} from "@/components/ui/Table";
import ApproveRejectDialog from "@/components/partners/ApproveRejectDialog";
import CreatePartnerDialog from "@/components/partners/CreatePartnerDialog";
import ImageLightbox from "@/components/ui/ImageLightbox";
import { iconMap } from "@/lib/constants";
import { approvePartner, rejectPartner, approveRider, rejectRider, createPartner, resetPartnerPassword } from "./actions";
import type { StatusType } from "@/types";
import type { Partner } from "@/types/partner";
import type { SharedPartnerRider } from "@/types/shared";
import type { FsPartner, FsPartnerRider } from "@/lib/firestoreDb";

type RiderWithPartner = SharedPartnerRider & { partnerName: string };

// ── Helper ────────────────────────────────────────────────

function makePartnerInitials(name?: string): string {
  const parts = (name || "?").trim().split(/\s+/);
  if (parts.length >= 2) return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  return (name || "?").slice(0, 2).toUpperCase();
}

function fsPartnerToPartner(sp: FsPartner): Partner {
  const name = sp.businessName || "Unknown";
  return {
    id: sp.id,
    name,
    contactPerson: sp.contactPerson || "",
    areas: sp.areas || [],
    riderCount: 0,
    bookingCount: 0,
    revenue: "PKR 0",
    commission: sp.commissionRate ? `${sp.commissionRate}%` : "PKR 0",
    status: sp.status === "approved" ? "active" : (sp.status || "pending"),
    initials: sp.initials || makePartnerInitials(name),
    avatarColor: sp.avatarColor || avatarColor(name),
    isSharedPartner: true,
    email: sp.email,
    phone: sp.phone,
    cnic: sp.cnic,
    businessAddress: sp.businessAddress,
    appliedAt: sp.appliedAt,
    rejectionReason: sp.rejectionReason,
    imageUrl: sp.imageUrl,
    cnicFrontUrl: sp.cnicFrontUrl,
    cnicBackUrl: sp.cnicBackUrl,
    phoneVerified: !!sp.phoneVerified,
  };
}

function fsRiderToRiderWithPartner(r: FsPartnerRider, partnerMap: Map<string, string>): RiderWithPartner {
  return {
    id: r.id,
    partnerId: r.partnerId || "",
    name: r.name || "",
    email: r.email || "",
    phone: r.phone || "",
    cnic: r.cnic || "",
    vehicleType: r.vehicleType || "",
    vehiclePlate: r.vehiclePlate || "",
    areas: r.areas || [],
    status: (r.status as SharedPartnerRider["status"]) || "pending",
    rejectionReason: r.rejectionReason || "",
    submittedAt: r.submittedAt || "",
    reviewedAt: r.reviewedAt || "",
    reviewedBy: r.reviewedBy || "",
    cnicFrontUrl: r.cnicFrontUrl || "",
    cnicBackUrl: r.cnicBackUrl || "",
    bikeImageUrl: r.bikeImageUrl || "",
    appPassword: (r.appPassword as string) || "",
    phoneVerified: !!r.phoneVerified,
    partnerName: partnerMap.get(r.partnerId || "") || r.partnerName || "Unknown Partner",
  };
}

const FILTER_TABS = [
  { label: "All", value: "all" },
  { label: "Approved", value: "approved" },
  { label: "Pending", value: "pending" },
  { label: "Rejected", value: "rejected" },
];

const partnerStatusMap: Record<string, StatusType> = {
  active: "completed",
  approved: "completed",
  pending: "pending",
  suspended: "cancelled",
  rejected: "cancelled",
};

export default function PartnersPage() {
  const dispatch = useAppDispatch();
  const { rawPartners, partnerRiders: fsPartnerRiders, loading, loaded } = useAppSelector((s) => s.partners);

  const [activeTab, setActiveTab] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [selected, setSelected] = useState<Partner | null>(null);
  const [dialog, setDialog] = useState<{ open: boolean; action: "approve" | "reject"; partner: Partner | null }>({
    open: false,
    action: "approve",
    partner: null,
  });
  const [riderDialog, setRiderDialog] = useState<{ open: boolean; action: "approve" | "reject"; rider: RiderWithPartner | null }>({
    open: false,
    action: "approve",
    rider: null,
  });
  const [selectedRider, setSelectedRider] = useState<RiderWithPartner | null>(null);
  const [dialogLoading, setDialogLoading] = useState(false);
  const [createDialog, setCreateDialog] = useState(false);
  const [resetDialog, setResetDialog] = useState<{ open: boolean; partnerId: string; partnerName: string }>({ open: false, partnerId: "", partnerName: "" });
  const [resetPassword, setResetPassword] = useState("");
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);

  useEffect(() => {
    dispatch(fetchPartners());
  }, [dispatch]);

  // Build partnerNameMap
  const partnerNameMap = useMemo(() => {
    return new Map(rawPartners.map((p) => [p.id, p.businessName || "Unknown Partner"]));
  }, [rawPartners]);

  // Transform raw partners to Partner[]
  const partners = useMemo(() => {
    return rawPartners.map(fsPartnerToPartner);
  }, [rawPartners]);

  // Transform partner riders to RiderWithPartner[]
  const riderApplications = useMemo(() => {
    return fsPartnerRiders.map((r) => fsRiderToRiderWithPartner(r, partnerNameMap));
  }, [fsPartnerRiders, partnerNameMap]);

  // Compute stats from transformed data
  const stats = useMemo(() => {
    return {
      pendingCount: partners.filter((p) => p.status === "pending").length,
      approvedCount: partners.filter((p) => p.status === "active" || p.status === "approved").length,
      rejectedCount: partners.filter((p) => p.status === "rejected").length,
      totalRiders: riderApplications.length,
    };
  }, [partners, riderApplications]);

  const refreshData = useCallback(() => {
    dispatch(invalidatePartners());
    dispatch(fetchPartners());
  }, [dispatch]);

  if (loading && !loaded) {
    return <SfykeaLoader />;
  }

  const q = searchQuery.toLowerCase().trim();

  const filteredPartners = partners
    .filter((p) => {
      if (activeTab === "all") return true;
      if (activeTab === "approved") return p.status === "active" || p.status === "approved";
      return p.status === activeTab;
    })
    .filter((p) => {
      if (!q) return true;
      return (
        p.name.toLowerCase().includes(q) ||
        p.id.toLowerCase().includes(q) ||
        (p.contactPerson || "").toLowerCase().includes(q) ||
        (p.email || "").toLowerCase().includes(q) ||
        (p.phone || "").toLowerCase().includes(q) ||
        p.areas.some((a) => a.toLowerCase().includes(q))
      );
    });

  const filteredRiders = riderApplications.filter((r) => {
    if (!q) return true;
    return (
      r.name.toLowerCase().includes(q) ||
      r.id.toLowerCase().includes(q) ||
      r.phone.toLowerCase().includes(q) ||
      r.partnerName.toLowerCase().includes(q) ||
      (r.email || "").toLowerCase().includes(q) ||
      (r.cnic || "").toLowerCase().includes(q) ||
      r.areas.some((a) => a.toLowerCase().includes(q))
    );
  });

  // Compute unique areas from all partners
  const coveredAreas = new Set(partners.flatMap((p) => p.areas)).size;

  // Collect all known areas (from existing partners) for the create dialog
  const allKnownAreas = Array.from(new Set(partners.flatMap((p) => p.areas))).sort();

  const EyeIcon = iconMap["Eye"];
  const PhoneIcon = iconMap["Phone"];
  const MailIcon = iconMap["Mail"];
  const KeyIcon = iconMap["KeyRound"];
  const CheckIcon = iconMap["CheckCircle"];
  const XIcon = iconMap["XCircle"];

  const handleCreatePartner = async (data: Parameters<typeof createPartner>[0]) => {
    const result = await createPartner(data);
    if (result.success) {
      setCreateDialog(false);
      refreshData();
    } else {
      alert(result.error || "Failed to create partner");
    }
  };

  const handleResetPassword = async () => {
    if (!resetPassword.trim() || resetPassword.length < 6) {
      alert("Password must be at least 6 characters");
      return;
    }
    const result = await resetPartnerPassword(resetDialog.partnerId, resetPassword);
    if (result.success) {
      setResetDialog({ open: false, partnerId: "", partnerName: "" });
      setResetPassword("");
      alert("Password reset successfully");
    } else {
      alert(result.error || "Failed to reset password");
    }
  };

  const handleApprove = (partner: Partner) => {
    setDialog({ open: true, action: "approve", partner });
  };

  const handleReject = (partner: Partner) => {
    setDialog({ open: true, action: "reject", partner });
  };

  const handleDialogConfirm = async (reason?: string) => {
    if (!dialog.partner) return;
    setDialogLoading(true);

    const result =
      dialog.action === "approve"
        ? await approvePartner(dialog.partner.id)
        : await rejectPartner(dialog.partner.id, reason || "");

    setDialogLoading(false);

    if (result.success) {
      setDialog({ open: false, action: "approve", partner: null });
      setSelected(null);
      refreshData();
    }
  };

  const handleRiderApprove = (rider: RiderWithPartner) => {
    setRiderDialog({ open: true, action: "approve", rider });
  };

  const handleRiderReject = (rider: RiderWithPartner) => {
    setRiderDialog({ open: true, action: "reject", rider });
  };

  const handleRiderDialogConfirm = async (reason?: string) => {
    if (!riderDialog.rider) return;
    setDialogLoading(true);

    const result =
      riderDialog.action === "approve"
        ? await approveRider(riderDialog.rider.id)
        : await rejectRider(riderDialog.rider.id, reason || "");

    setDialogLoading(false);

    if (result.success) {
      setRiderDialog({ open: false, action: "approve", rider: null });
      refreshData();
    }
  };

  const riderStatusMap: Record<string, StatusType> = {
    pending: "pending",
    approved: "completed",
    rejected: "cancelled",
  };

  const getStatusDisplay = (status: string) => {
    return status.charAt(0).toUpperCase() + status.slice(1);
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-black text-text-main tracking-tight">Partners Management</h1>
          <p className="text-sm text-text-muted font-medium mt-1">Manage partner relationships and approval requests</p>
        </div>
        <div className="flex items-center gap-3">
          <div className="relative">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 pointer-events-none" xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="11" cy="11" r="8"/><path d="m21 21-4.35-4.35"/></svg>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search partners or riders..."
              className="pl-9 pr-4 py-2 text-sm border border-border-light rounded-xl bg-white text-text-main placeholder:text-slate-400 focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/10 w-64 transition-all"
            />
            {searchQuery && (
              <button onClick={() => setSearchQuery("")} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer">
                <svg xmlns="http://www.w3.org/2000/svg" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M18 6 6 18"/><path d="m6 6 12 12"/></svg>
              </button>
            )}
          </div>
          <Button variant="secondary" icon="Download">Export</Button>
          <Button variant="primary" icon="Plus" onClick={() => setCreateDialog(true)}>New Partner</Button>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <MiniStatCard icon="Handshake" color="blue" label="Total Partners" value={partners.length} />
        <MiniStatCard icon="ShieldCheck" color="emerald" label="Approved" value={stats.approvedCount} />
        {stats.pendingCount > 0 ? (
          <MiniStatCard icon="Clock" color="amber" label="Pending Approval" value={stats.pendingCount} />
        ) : (
          <MiniStatCard icon="Bike" color="cyan" label="Total Riders" value={stats.totalRiders} />
        )}
        <MiniStatCard icon="MapPin" color="purple" label="Covered Areas" value={coveredAreas} />
      </div>

      <FilterBar tabs={FILTER_TABS} activeTab={activeTab} onTabChange={setActiveTab}>
        <select className="px-3 py-2 border border-border-light rounded-lg text-xs font-medium text-text-muted bg-white focus:outline-none focus:border-primary appearance-none cursor-pointer">
          <option>All Areas</option>
          <option>Dubai Marina</option>
          <option>JBR</option>
          <option>Downtown Dubai</option>
          <option>Business Bay</option>
          <option>Palm Jumeirah</option>
        </select>
      </FilterBar>

      <div className="bg-white rounded-2xl border border-border-light shadow-sm overflow-hidden">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Partner</TableHead>
              <TableHead>Areas</TableHead>
              <TableHead align="center">Riders</TableHead>
              <TableHead align="center">Bookings</TableHead>
              <TableHead align="right">Revenue</TableHead>
              <TableHead align="right">Commission</TableHead>
              <TableHead>Status</TableHead>
              <TableHead align="center">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filteredPartners.map((partner) => (
              <TableRow key={partner.id} onClick={() => setSelected(partner)} className="cursor-pointer">
                <TableCell>
                  <div className="flex items-center gap-3">
                    <div className={`size-10 rounded-xl overflow-hidden flex-shrink-0 ${!partner.imageUrl ? `bg-gradient-to-br ${partner.avatarColor} flex items-center justify-center text-white text-xs font-bold shadow-sm` : ""}`}>
                      {partner.imageUrl ? (
                        // eslint-disable-next-line @next/next/no-img-element
                        <img src={partner.imageUrl} alt={partner.name} className="w-full h-full object-cover" />
                      ) : partner.initials}
                    </div>
                    <div>
                      <p className="text-sm font-semibold text-text-main">{partner.name}</p>
                      <p className="text-xs text-text-muted">{partner.contactPerson}</p>
                    </div>
                  </div>
                </TableCell>
                <TableCell><span className="text-sm font-medium text-text-main">{partner.areas.join(", ")}</span></TableCell>
                <TableCell align="center"><span className="text-sm font-bold text-text-main">{partner.riderCount}</span></TableCell>
                <TableCell align="center"><span className="text-sm font-bold text-text-main">{partner.bookingCount.toLocaleString()}</span></TableCell>
                <TableCell align="right"><span className="text-sm font-bold text-text-main">{partner.revenue}</span></TableCell>
                <TableCell align="right"><span className="text-sm font-semibold text-emerald-600">{partner.commission}</span></TableCell>
                <TableCell>
                  <Badge status={partnerStatusMap[partner.status] || "pending"}>{getStatusDisplay(partner.status)}</Badge>
                </TableCell>
                <TableCell align="center">
                  <div className="flex items-center justify-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                    <button onClick={(e) => { e.stopPropagation(); setSelected(partner); }} className="p-1.5 rounded-lg text-slate-400 hover:text-primary hover:bg-blue-50 transition-colors cursor-pointer"><EyeIcon size={16} /></button>
                    {partner.status === "pending" && (
                      <>
                        <button onClick={(e) => { e.stopPropagation(); handleApprove(partner); }} className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 transition-colors cursor-pointer" title="Approve">
                          {CheckIcon && <CheckIcon size={16} />}
                        </button>
                        <button onClick={(e) => { e.stopPropagation(); handleReject(partner); }} className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer" title="Reject">
                          {XIcon && <XIcon size={16} />}
                        </button>
                      </>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ))}
            {filteredPartners.length === 0 && (
              <tr>
                <td colSpan={8} className="px-6 py-12 text-center text-sm text-text-muted">
                  No partners found
                </td>
              </tr>
            )}
          </TableBody>
        </Table>
      </div>

      {/* Rider Applications Section */}
      {(riderApplications.length > 0 || q) && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h2 className="text-lg font-bold text-text-main">Rider Applications</h2>
              <p className="text-sm text-text-muted">
                {riderApplications.filter((r) => r.status === "pending").length} pending review
                {q && filteredRiders.length !== riderApplications.length && ` · ${filteredRiders.length} match search`}
              </p>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-border-light shadow-sm overflow-hidden">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Rider</TableHead>
                  <TableHead>Partner</TableHead>
                  <TableHead>Vehicle</TableHead>
                  <TableHead>Areas</TableHead>
                  <TableHead>Submitted</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead align="center">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredRiders.length === 0 && (
                  <tr>
                    <td colSpan={7} className="px-6 py-10 text-center text-sm text-text-muted">
                      No riders match your search
                    </td>
                  </tr>
                )}
                {filteredRiders.map((rider) => (
                  <TableRow key={rider.id} onClick={() => setSelectedRider(rider)} className="cursor-pointer">
                    <TableCell>
                      <div className="flex items-center gap-3">
                        <div className="size-9 rounded-lg bg-slate-100 flex items-center justify-center text-slate-400 overflow-hidden">
                          {rider.cnicFrontUrl ? (
                            <img src={rider.cnicFrontUrl} alt={rider.name} className="w-full h-full object-cover" />
                          ) : (
                            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                          )}
                        </div>
                        <div>
                          <p className="text-sm font-semibold text-text-main">{rider.name}</p>
                          <p className="text-xs text-text-muted">{rider.phone}</p>
                        </div>
                      </div>
                    </TableCell>
                    <TableCell>
                      <span className="text-sm text-text-main">{rider.partnerName}</span>
                    </TableCell>
                    <TableCell>
                      <span className="text-sm text-text-main">{rider.vehicleType || "\u2014"}</span>
                      {rider.vehiclePlate && (
                        <p className="text-xs text-text-muted">{rider.vehiclePlate}</p>
                      )}
                    </TableCell>
                    <TableCell>
                      <span className="text-sm text-text-main">{rider.areas.join(", ") || "\u2014"}</span>
                    </TableCell>
                    <TableCell>
                      <span className="text-xs text-text-muted">
                        {rider.submittedAt ? new Date(rider.submittedAt).toLocaleDateString("en-US", { month: "short", day: "numeric" }) : "\u2014"}
                      </span>
                    </TableCell>
                    <TableCell>
                      <Badge status={riderStatusMap[rider.status] || "pending"}>
                        {getStatusDisplay(rider.status)}
                      </Badge>
                    </TableCell>
                    <TableCell align="center">
                      <div className="flex items-center justify-center gap-1">
                        <button
                          onClick={(e) => { e.stopPropagation(); setSelectedRider(rider); }}
                          className="p-1.5 rounded-lg text-slate-400 hover:text-primary hover:bg-blue-50 transition-colors cursor-pointer"
                          title="View Details"
                        >
                          {EyeIcon && <EyeIcon size={16} />}
                        </button>
                        {rider.status === "pending" && (
                          <>
                            <button
                              onClick={(e) => { e.stopPropagation(); handleRiderApprove(rider); }}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-emerald-600 hover:bg-emerald-50 transition-colors cursor-pointer"
                              title="Approve Rider"
                            >
                              {CheckIcon && <CheckIcon size={16} />}
                            </button>
                            <button
                              onClick={(e) => { e.stopPropagation(); handleRiderReject(rider); }}
                              className="p-1.5 rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors cursor-pointer"
                              title="Reject Rider"
                            >
                              {XIcon && <XIcon size={16} />}
                            </button>
                          </>
                        )}
                        {rider.status === "rejected" && rider.rejectionReason && (
                          <span className="text-xs text-red-500" title={rider.rejectionReason}>Reason given</span>
                        )}
                      </div>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      )}

      <DetailDrawer isOpen={!!selected} onClose={() => setSelected(null)} title="Partner Details"
        footer={selected && (
          <div className="space-y-2">
            {selected.status === "pending" ? (
              <div className="flex gap-2">
                <button
                  onClick={() => handleReject(selected)}
                  className="flex-1 py-2.5 bg-red-50 text-red-600 rounded-xl font-bold text-sm hover:bg-red-100 transition-colors cursor-pointer"
                >
                  Reject
                </button>
                <button
                  onClick={() => handleApprove(selected)}
                  className="flex-1 py-2.5 bg-emerald-600 text-white rounded-xl font-bold text-sm hover:bg-emerald-700 transition-all cursor-pointer shadow-lg shadow-emerald-500/20"
                >
                  Approve
                </button>
              </div>
            ) : null}
            <button
              onClick={() => { setResetDialog({ open: true, partnerId: selected.id, partnerName: selected.name }); setResetPassword(""); }}
              className="w-full py-2.5 bg-slate-100 text-slate-600 rounded-xl font-bold text-sm hover:bg-slate-200 transition-colors cursor-pointer flex items-center justify-center gap-2"
            >
              {KeyIcon && <KeyIcon size={14} />} Reset Password
            </button>
          </div>
        )}
      >
        {selected && (
          <>
            <section>
              <div className="flex items-center gap-4 mb-4">
                <div className={`size-14 rounded-2xl overflow-hidden flex-shrink-0 ${!selected.imageUrl ? `bg-gradient-to-br ${selected.avatarColor} flex items-center justify-center text-white font-bold text-lg shadow-lg` : "shadow-lg"}`}>
                  {selected.imageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={selected.imageUrl} alt={selected.name} className="w-full h-full object-cover cursor-pointer" onClick={() => setLightboxUrl(selected.imageUrl!)} />
                  ) : selected.initials}
                </div>
                <div>
                  <h3 className="text-lg font-bold text-text-main leading-none">{selected.name}</h3>
                  <p className="text-sm text-slate-400 mt-1">{selected.contactPerson}</p>
                  <Badge status={partnerStatusMap[selected.status] || "pending"}>{getStatusDisplay(selected.status)}</Badge>
                </div>
              </div>
              <div className="space-y-2">
                {selected.email && (
                  <div className="flex items-center gap-2 text-sm text-slate-500">
                    {MailIcon && <MailIcon size={14} className="text-slate-400" />}{selected.email}
                  </div>
                )}
                {selected.phone && (
                  <div className="flex items-center gap-2 text-sm text-slate-500">
                    {PhoneIcon && <PhoneIcon size={14} className="text-slate-400" />}{selected.phone}
                  </div>
                )}
              </div>
              {/* Verification Badges */}
              <div className="flex items-center gap-3 mt-3">
                <span className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full ${selected.phoneVerified ? "bg-emerald-50 text-emerald-600" : "bg-red-50 text-red-500"}`}>
                  <span className="material-symbols-outlined text-[14px]">{selected.phoneVerified ? "verified" : "cancel"}</span>
                  Phone {selected.phoneVerified ? "Verified" : "Not Verified"}
                </span>
              </div>
            </section>

            <DrawerSection title="Overview">
              <div className="bg-slate-50 rounded-xl p-3">
                <DrawerInfoRow label="Partner ID" value={<span className="text-primary font-bold">{selected.id}</span>} />
                <DrawerInfoRow label="Login Email" value={<span className="font-mono text-xs">{selected.email || "\u2014"}</span>} />
                {selected.appliedAt && (
                  <DrawerInfoRow label="Applied" value={new Date(selected.appliedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })} />
                )}
                <DrawerInfoRow label="Areas" value={selected.areas.join(", ") || "\u2014"} />
                {selected.cnic && <DrawerInfoRow label="CNIC" value={selected.cnic} />}
                {selected.businessAddress && <DrawerInfoRow label="Address" value={selected.businessAddress} />}
              </div>
            </DrawerSection>

            <DrawerSection title="CNIC Documents">
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <p className="text-[10px] font-semibold text-text-muted mb-1.5">Front</p>
                  {selected.cnicFrontUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={selected.cnicFrontUrl} alt="CNIC Front" className="w-full rounded-xl object-cover max-h-28 cursor-pointer hover:opacity-80 transition-opacity" onClick={() => setLightboxUrl(selected.cnicFrontUrl!)} />
                  ) : (
                    <div className="w-full h-20 bg-slate-100 rounded-xl flex items-center justify-center border border-dashed border-slate-300">
                      <span className="text-[10px] text-slate-400">Not uploaded</span>
                    </div>
                  )}
                </div>
                <div>
                  <p className="text-[10px] font-semibold text-text-muted mb-1.5">Back</p>
                  {selected.cnicBackUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={selected.cnicBackUrl} alt="CNIC Back" className="w-full rounded-xl object-cover max-h-28 cursor-pointer hover:opacity-80 transition-opacity" onClick={() => setLightboxUrl(selected.cnicBackUrl!)} />
                  ) : (
                    <div className="w-full h-20 bg-slate-100 rounded-xl flex items-center justify-center border border-dashed border-slate-300">
                      <span className="text-[10px] text-slate-400">Not uploaded</span>
                    </div>
                  )}
                </div>
              </div>
            </DrawerSection>

            {selected.status === "rejected" && selected.rejectionReason && (
              <DrawerSection title="Rejection Reason">
                <div className="p-3 bg-red-50 border border-red-100 rounded-xl">
                  <p className="text-sm text-red-600">{selected.rejectionReason}</p>
                </div>
              </DrawerSection>
            )}
          </>
        )}
      </DetailDrawer>

      {/* Reset Password Dialog */}
      {resetDialog.open && (
        <div className="fixed inset-0 z-50 flex items-center justify-center">
          <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" onClick={() => setResetDialog({ open: false, partnerId: "", partnerName: "" })} />
          <div className="relative bg-white rounded-2xl shadow-2xl max-w-sm w-full mx-4 p-6">
            <h3 className="text-lg font-bold text-text-main mb-1">Reset Password</h3>
            <p className="text-sm text-text-muted mb-4">Set a new password for <strong>{resetDialog.partnerName}</strong></p>
            <input
              type="password"
              value={resetPassword}
              onChange={(e) => setResetPassword(e.target.value)}
              placeholder="New password (min. 6 characters)"
              className="w-full px-3 py-2 border border-border-light rounded-xl text-sm font-medium text-text-main focus:outline-none focus:border-primary focus:ring-2 focus:ring-primary/20 mb-4"
            />
            <div className="flex gap-3">
              <button
                onClick={() => setResetDialog({ open: false, partnerId: "", partnerName: "" })}
                className="flex-1 py-2.5 bg-slate-100 text-slate-700 rounded-xl font-semibold text-sm hover:bg-slate-200 transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleResetPassword}
                className="flex-1 py-2.5 bg-primary text-white rounded-xl font-semibold text-sm hover:brightness-110 transition-all cursor-pointer shadow-lg shadow-blue-500/20"
              >
                Reset
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Rider Detail Drawer */}
      <DetailDrawer
        isOpen={!!selectedRider}
        onClose={() => setSelectedRider(null)}
        title="Rider Details"
        footer={selectedRider && selectedRider.status === "pending" ? (
          <div className="flex gap-2">
            <button
              onClick={() => { if (selectedRider) { setSelectedRider(null); handleRiderReject(selectedRider); } }}
              className="flex-1 py-2.5 bg-red-50 text-red-600 rounded-xl font-bold text-sm hover:bg-red-100 transition-colors cursor-pointer"
            >
              Reject
            </button>
            <button
              onClick={() => { if (selectedRider) { setSelectedRider(null); handleRiderApprove(selectedRider); } }}
              className="flex-1 py-2.5 bg-emerald-600 text-white rounded-xl font-bold text-sm hover:bg-emerald-700 transition-all cursor-pointer shadow-lg shadow-emerald-500/20"
            >
              Approve
            </button>
          </div>
        ) : undefined}
      >
        {selectedRider && (
          <>
            <section>
              <div className="flex items-center gap-4 mb-4">
                <div className="size-14 rounded-2xl bg-slate-100 flex items-center justify-center text-slate-400 shadow-lg overflow-hidden shrink-0">
                  {selectedRider.bikeImageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={selectedRider.bikeImageUrl} alt={selectedRider.name} className="w-full h-full object-cover cursor-pointer" onClick={() => setLightboxUrl(selectedRider.bikeImageUrl!)} />
                  ) : (
                    <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2"/><circle cx="12" cy="7" r="4"/></svg>
                  )}
                </div>
                <div>
                  <h3 className="text-lg font-bold text-text-main leading-none">{selectedRider.name}</h3>
                  <p className="text-sm text-slate-400 mt-1">{selectedRider.phone}</p>
                  <Badge status={riderStatusMap[selectedRider.status] || "pending"}>{getStatusDisplay(selectedRider.status)}</Badge>
                </div>
              </div>
              {selectedRider.email && (
                <div className="flex items-center gap-2 text-sm text-slate-500 mt-2">
                  {MailIcon && <MailIcon size={14} className="text-slate-400" />}{selectedRider.email}
                </div>
              )}
              <div className="flex items-center gap-3 mt-2">
                <span className={`inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-full ${selectedRider.phoneVerified ? "bg-emerald-50 text-emerald-600" : "bg-red-50 text-red-500"}`}>
                  <span className="material-symbols-outlined text-[14px]">{selectedRider.phoneVerified ? "verified" : "cancel"}</span>
                  Phone {selectedRider.phoneVerified ? "Verified" : "Not Verified"}
                </span>
              </div>
            </section>

            <DrawerSection title="Partner Information">
              <div className="bg-slate-50 rounded-xl p-3">
                <DrawerInfoRow label="Partner" value={<span className="font-semibold text-primary">{selectedRider.partnerName}</span>} />
                <DrawerInfoRow label="Partner ID" value={<span className="font-mono text-xs">{selectedRider.partnerId}</span>} />
              </div>
            </DrawerSection>

            <DrawerSection title="Rider Details">
              <div className="bg-slate-50 rounded-xl p-3">
                <DrawerInfoRow label="Rider ID" value={<span className="text-primary font-bold">{selectedRider.id}</span>} />
                {selectedRider.cnic && <DrawerInfoRow label="CNIC" value={selectedRider.cnic} />}
                <DrawerInfoRow label="Vehicle Type" value={selectedRider.vehicleType || "\u2014"} />
                <DrawerInfoRow label="Vehicle Plate" value={selectedRider.vehiclePlate || "\u2014"} />
                <DrawerInfoRow label="Areas" value={selectedRider.areas.join(", ") || "\u2014"} />
                {selectedRider.submittedAt && (
                  <DrawerInfoRow label="Submitted" value={new Date(selectedRider.submittedAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })} />
                )}
              </div>
            </DrawerSection>

            <DrawerSection title="Documents & Photos">
              <div className="space-y-3">
                {/* Bike / Vehicle Photo */}
                <div>
                  <p className="text-[10px] font-semibold text-text-muted mb-1.5">Bike / Vehicle</p>
                  {selectedRider.bikeImageUrl ? (
                    // eslint-disable-next-line @next/next/no-img-element
                    <img src={selectedRider.bikeImageUrl} alt="Bike" className="w-full rounded-xl object-cover max-h-40 cursor-pointer hover:opacity-80 transition-opacity" onClick={() => setLightboxUrl(selectedRider.bikeImageUrl!)} />
                  ) : (
                    <div className="w-full h-24 bg-slate-100 rounded-xl flex items-center justify-center border border-dashed border-slate-300">
                      <span className="text-xs text-slate-400">No image uploaded</span>
                    </div>
                  )}
                </div>
                {/* CNIC Images */}
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <p className="text-[10px] font-semibold text-text-muted mb-1.5">CNIC Front</p>
                    {selectedRider.cnicFrontUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={selectedRider.cnicFrontUrl} alt="CNIC Front" className="w-full rounded-xl object-cover max-h-28 cursor-pointer hover:opacity-80 transition-opacity" onClick={() => setLightboxUrl(selectedRider.cnicFrontUrl!)} />
                    ) : (
                      <div className="w-full h-20 bg-slate-100 rounded-xl flex items-center justify-center border border-dashed border-slate-300">
                        <span className="text-[10px] text-slate-400">Not uploaded</span>
                      </div>
                    )}
                  </div>
                  <div>
                    <p className="text-[10px] font-semibold text-text-muted mb-1.5">CNIC Back</p>
                    {selectedRider.cnicBackUrl ? (
                      // eslint-disable-next-line @next/next/no-img-element
                      <img src={selectedRider.cnicBackUrl} alt="CNIC Back" className="w-full rounded-xl object-cover max-h-28 cursor-pointer hover:opacity-80 transition-opacity" onClick={() => setLightboxUrl(selectedRider.cnicBackUrl!)} />
                    ) : (
                      <div className="w-full h-20 bg-slate-100 rounded-xl flex items-center justify-center border border-dashed border-slate-300">
                        <span className="text-[10px] text-slate-400">Not uploaded</span>
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </DrawerSection>

            {selectedRider.status === "rejected" && selectedRider.rejectionReason && (
              <DrawerSection title="Rejection Reason">
                <div className="p-3 bg-red-50 border border-red-100 rounded-xl">
                  <p className="text-sm text-red-600">{selectedRider.rejectionReason}</p>
                </div>
              </DrawerSection>
            )}
          </>
        )}
      </DetailDrawer>

      <ApproveRejectDialog
        isOpen={dialog.open}
        onClose={() => setDialog({ open: false, action: "approve", partner: null })}
        onConfirm={handleDialogConfirm}
        partnerName={dialog.partner?.name || ""}
        action={dialog.action}
        isLoading={dialogLoading}
      />

      <ApproveRejectDialog
        isOpen={riderDialog.open}
        onClose={() => setRiderDialog({ open: false, action: "approve", rider: null })}
        onConfirm={handleRiderDialogConfirm}
        partnerName={riderDialog.rider?.name || ""}
        action={riderDialog.action}
        isLoading={dialogLoading}
      />

      <CreatePartnerDialog
        isOpen={createDialog}
        availableAreas={allKnownAreas}
        onClose={() => setCreateDialog(false)}
        onSave={handleCreatePartner}
      />

      <ImageLightbox url={lightboxUrl} onClose={() => setLightboxUrl(null)} />
    </div>
  );
}
