"use server";

import {
  fetchUsers,
  fetchBookingsByPhone,
  firestoreDeleteUser,
  firestoreUpdateUser,
} from "@/lib/firestoreDb";
import { transformUser } from "@/lib/transforms";
import { revalidatePath } from "next/cache";

export async function exportAllCustomers() {
  const [allUsers, bookingsByPhone] = await Promise.all([
    fetchUsers(),
    fetchBookingsByPhone(),
  ]);

  return allUsers
    .map((u) => {
      const userBookings = u.phone ? (bookingsByPhone.get(u.phone) || []) : [];
      return transformUser(u, userBookings);
    })
    .sort((a, b) => b.bookings - a.bookings);
}

export async function searchCustomers(query: string) {
  if (!query?.trim()) return [];

  const [allUsers, bookingsByPhone] = await Promise.all([
    fetchUsers(),
    fetchBookingsByPhone(),
  ]);
  const lowerQuery = query.toLowerCase().trim();

  return allUsers
    .filter((u) => {
      const name = `${u.firstName || ""} ${u.lastName || ""}`.toLowerCase();
      const email = (u.email || "").toLowerCase();
      const phone = (u.phone || "").toLowerCase();
      return name.includes(lowerQuery) || email.includes(lowerQuery) || phone.includes(lowerQuery);
    })
    .slice(0, 100)
    .map((u) => {
      const userBookings = u.phone ? (bookingsByPhone.get(u.phone) || []) : [];
      return transformUser(u, userBookings);
    });
}

export async function deleteCustomer(customerId: string) {
  try {
    const deleted = await firestoreDeleteUser(customerId);
    if (!deleted) {
      return { success: false, error: "Failed to delete customer" };
    }
    revalidatePath("/customers");
    return { success: true, message: "Customer deleted successfully" };
  } catch (error) {
    console.error("Delete customer error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to delete customer",
    };
  }
}

export async function updateCustomer(
  customerId: string,
  updates: { firstName?: string; lastName?: string; email?: string; phone?: string }
) {
  try {
    const updated = await firestoreUpdateUser(customerId, updates);
    if (!updated) {
      return { success: false, error: "Failed to update customer" };
    }
    revalidatePath("/customers");
    return { success: true, message: "Customer updated successfully" };
  } catch (error) {
    console.error("Update customer error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to update customer",
    };
  }
}
