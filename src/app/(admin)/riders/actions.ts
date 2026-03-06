"use server";

import {
  fetchRiders,
  fetchBookingsByRiderMap,
  fetchPartnerById,
  firestoreDeleteRider,
  firestoreUpdateRider,
  firestoreAddRider,
  firestoreAddPartnerRider,
} from "@/lib/firestoreDb";
import { transformRider } from "@/lib/transforms";
import { revalidatePath } from "next/cache";

function generateAppPassword(): string {
  const chars = "ABCDEFGHJKMNPQRSTUVWXYZabcdefghjkmnpqrstuvwxyz23456789";
  return Array.from({ length: 8 }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
}

export async function exportAllRiders() {
  const [allRiders, bookingsByRider] = await Promise.all([
    fetchRiders(),
    fetchBookingsByRiderMap(),
  ]);

  return allRiders
    .map((r) => {
      const riderBookings = bookingsByRider.get(r.email || r.id) || [];
      return transformRider(r, riderBookings);
    })
    .sort((a, b) => b.jobs - a.jobs);
}

export async function searchRiders(query: string) {
  if (!query?.trim()) return [];

  const [allRiders, bookingsByRider] = await Promise.all([
    fetchRiders(),
    fetchBookingsByRiderMap(),
  ]);
  const lowerQuery = query.toLowerCase().trim();

  return allRiders
    .filter((r) => {
      const name = (r.riderName || "").toLowerCase();
      const email = (r.email || "").toLowerCase();
      const phone = (r.mobile || "").toLowerCase();
      return (
        name.includes(lowerQuery) ||
        email.includes(lowerQuery) ||
        phone.includes(lowerQuery)
      );
    })
    .map((r) => {
      const riderBookings = bookingsByRider.get(r.email || r.id) || [];
      return transformRider(r, riderBookings);
    });
}

export async function deleteRiderAction(riderId: string) {
  try {
    const deleted = await firestoreDeleteRider(riderId);
    if (!deleted) {
      return { success: false, error: "Failed to delete rider" };
    }
    revalidatePath("/riders");
    return { success: true, message: "Rider deleted successfully" };
  } catch (error) {
    console.error("Delete rider error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to delete rider",
    };
  }
}

export async function updateRiderAction(
  riderId: string,
  updates: { riderName?: string; email?: string; mobile?: string; areas?: string[]; town?: string; city?: string; address?: string }
) {
  try {
    const { areas, town, city, address, ...riderUpdates } = updates;
    const dbUpdates: Record<string, unknown> = { ...riderUpdates };
    if (areas) {
      dbUpdates.assignedAreas = areas;
    }
    if (town !== undefined) dbUpdates.town = town;
    if (city !== undefined) dbUpdates.city = city;
    if (address !== undefined) dbUpdates.address = address;

    const updated = await firestoreUpdateRider(riderId, dbUpdates);
    if (!updated) {
      return { success: false, error: "Failed to update rider" };
    }

    revalidatePath("/riders");
    return { success: true, message: "Rider updated successfully" };
  } catch (error) {
    console.error("Update rider error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to update rider",
    };
  }
}

export async function createRiderAction(riderData: {
  riderName: string;
  email: string;
  mobile: string;
  password: string;
  status?: string;
  imageUrl?: string;
  areas?: string[];
  riderType?: "self" | "partner";
  partnerId?: string;
  town?: string;
  city?: string;
  address?: string;
}) {
  const isPartner = riderData.riderType === "partner";

  if (isPartner) {
    try {
      if (!riderData.riderName?.trim() || !riderData.mobile?.trim() || !riderData.partnerId) {
        return { success: false, error: "Name, phone, and partner are required" };
      }

      const appPassword = riderData.password?.trim() || generateAppPassword();
      const partner = await fetchPartnerById(riderData.partnerId);
      const partnerName = partner?.businessName || "Unknown Partner";
      const now = new Date().toISOString();
      const riderId = `pr_${Date.now()}`;

      // Write to partnerRiders collection
      const added = await firestoreAddPartnerRider(riderId, {
        partnerId: riderData.partnerId,
        partnerName,
        name: riderData.riderName.trim(),
        email: riderData.email?.trim() || "",
        phone: riderData.mobile.trim(),
        areas: riderData.areas || [],
        appPassword,
        town: riderData.town || "",
        city: riderData.city || "",
        address: riderData.address || "",
        status: "approved",
        submittedAt: now,
      });
      if (!added) return { success: false, error: "Failed to create partner rider" };

      // Also write to riders collection (for app login access)
      await firestoreAddRider(riderId, {
        riderId,
        partnerId: riderData.partnerId,
        partnerName,
        riderName: riderData.riderName.trim(),
        email: riderData.email?.trim() || "",
        mobile: riderData.mobile.trim(),
        password: appPassword,
        status: "free",
        statusBeta: "offline",
        uid: "",
        imageUrl: riderData.imageUrl || "",
        assignedAreas: riderData.areas || [],
        town: riderData.town || "",
        city: riderData.city || "",
        address: riderData.address || "",
        riderType: "partner",
        collectionAmount: 0,
        basicSalary: 0,
        basicSalaryUser: "notUsed",
        totalSalary: 0,
        totalSalaryDone: "notUsed",
        riderEarning: 0,
        finesTotal: 0,
        finesTotalDone: "notUsed",
        week1: 0, week2: 0, week3: 0, week4: 0,
        week1Done: "notUsed", week2Done: "notUsed", week3Done: "notUsed", week4Done: "notUsed",
        new: "Yes",
        accVerified: false,
        washStarted: now.replace("T", " ").replace("Z", ""),
        createdAt: now,
      }).catch((err) => console.error("addRiderRecord (riders collection) error:", err));

      revalidatePath("/riders");
      return { success: true, message: "Partner rider created successfully", appPassword };
    } catch (error) {
      console.error("Create partner rider error:", error);
      return { success: false, error: error instanceof Error ? error.message : "Failed to create partner rider" };
    }
  }

  // Self rider — write to Firestore
  try {
    if (
      !riderData.riderName?.trim() ||
      !riderData.email?.trim() ||
      !riderData.mobile?.trim() ||
      !riderData.password?.trim()
    ) {
      return { success: false, error: "Name, email, phone, and password are required" };
    }

    const riderId = riderData.email.trim();
    const added = await firestoreAddRider(riderId, {
      email: riderData.email.trim(),
      riderName: riderData.riderName.trim(),
      mobile: riderData.mobile.trim(),
      password: riderData.password.trim(),
      status: riderData.status || "free",
      statusBeta: "offline",
      uid: "",
      imageUrl: riderData.imageUrl || "",
      washStarted: new Date().toISOString().replace("T", " ").replace("Z", ""),
      collectionAmount: 0,
      basicSalary: 0,
      basicSalaryUser: "notUsed",
      totalSalary: 0,
      totalSalaryDone: "notUsed",
      riderEarning: 0,
      finesTotal: 0,
      finesTotalDone: "notUsed",
      week1: 0, week2: 0, week3: 0, week4: 0,
      week1Done: "notUsed", week2Done: "notUsed", week3Done: "notUsed", week4Done: "notUsed",
      new: "Yes",
      accVerified: false,
      assignedAreas: riderData.areas || [],
      town: riderData.town || "",
      city: riderData.city || "",
      address: riderData.address || "",
    });

    if (!added) {
      return { success: false, error: "Failed to create rider" };
    }

    revalidatePath("/riders");
    return { success: true, message: "Rider created successfully" };
  } catch (error) {
    console.error("Create rider error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to create rider",
    };
  }
}

export async function updateRiderStatusAction(riderId: string, newStatus: string) {
  try {
    const validStatuses = ["free", "busy", "offline", "suspended"];
    if (!validStatuses.includes(newStatus)) {
      return { success: false, error: "Invalid status value" };
    }

    const updated = await firestoreUpdateRider(riderId, { status: newStatus });
    if (!updated) {
      return { success: false, error: "Failed to update rider status" };
    }

    revalidatePath("/riders");
    return { success: true, message: `Rider status updated to ${newStatus}` };
  } catch (error) {
    console.error("Update rider status error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to update rider status",
    };
  }
}
