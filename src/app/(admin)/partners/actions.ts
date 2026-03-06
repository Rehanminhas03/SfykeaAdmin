"use server";

import { revalidatePath } from "next/cache";
import bcrypt from "bcryptjs";
import type { Partner } from "@/types";
import type { SharedPartnerRider } from "@/types/shared";
import {
  fetchPartners,
  fetchPartnerRiders,
  firestoreAddPartner,
  firestoreUpdatePartner,
  type FsPartner,
} from "@/lib/firestoreDb";
import { avatarColor } from "@/lib/transforms";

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
  };
}

// ── Reads ─────────────────────────────────────────────────

export async function getSharedPartners(): Promise<Partner[]> {
  try {
    const partners = await fetchPartners();
    return partners.map(fsPartnerToPartner);
  } catch (error) {
    console.error("getSharedPartners error:", error);
    return [];
  }
}

export async function getSharedPartnerStats(): Promise<{
  pendingCount: number;
  approvedCount: number;
  rejectedCount: number;
  totalRiders: number;
}> {
  try {
    const [partners, riders] = await Promise.all([fetchPartners(), fetchPartnerRiders()]);
    return {
      pendingCount: partners.filter((p) => p.status === "pending").length,
      approvedCount: partners.filter((p) => p.status === "approved").length,
      rejectedCount: partners.filter((p) => p.status === "rejected").length,
      totalRiders: riders.length,
    };
  } catch {
    return { pendingCount: 0, approvedCount: 0, rejectedCount: 0, totalRiders: 0 };
  }
}

export async function getSharedPartnerRiders(): Promise<(SharedPartnerRider & { partnerName: string })[]> {
  try {
    const [riders, partners] = await Promise.all([fetchPartnerRiders(), fetchPartners()]);
    const partnerMap = new Map(partners.map((p) => [p.id, p.businessName || "Unknown Partner"]));
    return riders.map((r) => ({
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
      partnerName: partnerMap.get(r.partnerId || "") || r.partnerName || "Unknown Partner",
    }));
  } catch {
    return [];
  }
}

// ── Mutations ─────────────────────────────────────────────

export async function approvePartner(partnerId: string) {
  try {
    await firestoreUpdatePartner(partnerId, {
      status: "approved",
      reviewedAt: new Date().toISOString(),
      reviewedBy: "admin",
    });
    revalidatePath("/partners");
    return { success: true, message: "Partner approved successfully" };
  } catch (error) {
    console.error("Approve partner error:", error);
    return { success: false, error: "Failed to approve partner" };
  }
}

export async function rejectPartner(partnerId: string, reason: string) {
  try {
    await firestoreUpdatePartner(partnerId, {
      status: "rejected",
      rejectionReason: reason,
      reviewedAt: new Date().toISOString(),
      reviewedBy: "admin",
    });
    revalidatePath("/partners");
    return { success: true, message: "Partner rejected successfully" };
  } catch (error) {
    console.error("Reject partner error:", error);
    return { success: false, error: "Failed to reject partner" };
  }
}

export async function approveRider(riderId: string) {
  try {
    const { firestoreUpdatePartnerRider } = await import("@/lib/firestoreDb");
    await firestoreUpdatePartnerRider(riderId, {
      status: "approved",
      reviewedAt: new Date().toISOString(),
      reviewedBy: "admin",
    });
    revalidatePath("/partners");
    return { success: true, message: "Rider approved successfully" };
  } catch (error) {
    console.error("Approve rider error:", error);
    return { success: false, error: "Failed to approve rider" };
  }
}

export async function rejectRider(riderId: string, reason: string) {
  try {
    const { firestoreUpdatePartnerRider } = await import("@/lib/firestoreDb");
    await firestoreUpdatePartnerRider(riderId, {
      status: "rejected",
      rejectionReason: reason,
      reviewedAt: new Date().toISOString(),
      reviewedBy: "admin",
    });
    revalidatePath("/partners");
    return { success: true, message: "Rider rejected successfully" };
  } catch (error) {
    console.error("Reject rider error:", error);
    return { success: false, error: "Failed to reject rider" };
  }
}

export async function createPartner(data: {
  email: string;
  password: string;
  businessName: string;
  contactPerson: string;
  phone: string;
  cnic?: string;
  businessAddress?: string;
  areas: string[];
  vehicleCount?: number;
  experienceYears?: number;
  commissionRate?: string;
  imageUrl?: string;
  cnicFrontUrl?: string;
  cnicBackUrl?: string;
}) {
  try {
    const partnerId = `partner_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
    const name = data.businessName;
    const passwordHash = await bcrypt.hash(data.password, 10);
    const partnerData: Omit<FsPartner, "id"> & { passwordHash: string } = {
      email: data.email,
      passwordHash,
      businessName: data.businessName,
      contactPerson: data.contactPerson,
      phone: data.phone,
      cnic: data.cnic || "",
      businessAddress: data.businessAddress || "",
      areas: data.areas,
      vehicleCount: data.vehicleCount || 0,
      experienceYears: data.experienceYears || 0,
      commissionRate: data.commissionRate || "15%",
      status: "approved",
      rejectionReason: "",
      appliedAt: new Date().toISOString(),
      reviewedAt: new Date().toISOString(),
      reviewedBy: "admin",
      avatarColor: avatarColor(name),
      initials: makePartnerInitials(name),
      imageUrl: data.imageUrl || "",
      cnicFrontUrl: data.cnicFrontUrl || "",
      cnicBackUrl: data.cnicBackUrl || "",
    };
    await firestoreAddPartner(partnerId, partnerData);
    revalidatePath("/partners");
    return { success: true, message: "Partner created successfully" };
  } catch (error) {
    console.error("Create partner error:", error);
    return { success: false, error: "Failed to create partner" };
  }
}

export async function resetPartnerPassword(partnerId: string, newPassword: string) {
  try {
    const passwordHash = await bcrypt.hash(newPassword, 10);
    await firestoreUpdatePartner(partnerId, { passwordHash });
    return { success: true, message: "Password reset successfully" };
  } catch (error) {
    console.error("Reset password error:", error);
    return { success: false, error: "Failed to reset password" };
  }
}
