"use server";

import { revalidatePath } from "next/cache";
import {
  fetchBookings,
  firestoreDeleteBooking,
  firestoreUpdateBookingStatus,
} from "@/lib/firestoreDb";
import { transformBooking } from "@/lib/transforms";

export async function exportAllBookings() {
  const allBookings = await fetchBookings();

  const sorted = [...allBookings].sort((a, b) => {
    const ta = a.timeStamp || "";
    const tb = b.timeStamp || "";
    return tb.localeCompare(ta);
  });

  return sorted.map(transformBooking);
}

export async function searchBookings(query: string) {
  const allBookings = await fetchBookings();

  if (!query || query.trim() === "") {
    const sorted = [...allBookings].sort((a, b) => {
      const ta = a.timeStamp || "";
      const tb = b.timeStamp || "";
      return tb.localeCompare(ta);
    });
    return sorted.slice(0, 100).map(transformBooking);
  }

  const lowerQuery = query.toLowerCase().trim();

  const filtered = allBookings.filter((b) => {
    const fullName = `${b.firstName || ""} ${b.lastName || ""}`.toLowerCase();
    const phone = (b.phone || "").toLowerCase();
    const bookingId = (b.id || "").toLowerCase();
    return (
      fullName.includes(lowerQuery) ||
      phone.includes(lowerQuery) ||
      bookingId.includes(lowerQuery)
    );
  });

  const sorted = filtered.sort((a, b) => {
    const ta = a.timeStamp || "";
    const tb = b.timeStamp || "";
    return tb.localeCompare(ta);
  });

  return sorted.slice(0, 100).map(transformBooking);
}

export async function deleteBooking(bookingId: string) {
  try {
    const deleted = await firestoreDeleteBooking(bookingId);
    if (!deleted) {
      return { success: false, error: "Failed to delete booking" };
    }
    revalidatePath("/bookings");
    return { success: true, message: `Booking ${bookingId.slice(0, 10)} deleted successfully` };
  } catch (error) {
    console.error("Delete booking error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to delete booking",
    };
  }
}

export async function updateBookingStatus(bookingId: string, newStatus: string) {
  try {
    const validStatuses = ["pending", "in-progress", "completed", "cancelled"];
    if (!validStatuses.includes(newStatus)) {
      return { success: false, error: "Invalid status value" };
    }

    const statusMap: Record<string, string> = {
      pending: "Accepted",
      "in-progress": "On the Way",
      completed: "Completed",
      cancelled: "Cancelled",
    };

    const updated = await firestoreUpdateBookingStatus(bookingId, statusMap[newStatus]);
    if (!updated) {
      return { success: false, error: "Failed to update booking" };
    }

    revalidatePath("/bookings");
    return { success: true, message: `Booking status updated to ${newStatus}` };
  } catch (error) {
    console.error("Update booking error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to update booking",
    };
  }
}
