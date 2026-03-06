/**
 * Database access layer.
 *
 * Currently reads from static JSON files in src/data/firestore/.
 * Upload your Firestore backup data into those JSON files.
 *
 * When Firebase is configured (env vars + package installed), replace
 * the JSON imports with Firestore collection queries.
 */

import type { FsBooking, FsUser, FsRider, FsCar, DbStats } from "@/types";

import bookingsData from "@/data/firestore/bookings.json";
import usersData from "@/data/firestore/users.json";
import ridersData from "@/data/firestore/riders.json";
import carsData from "@/data/firestore/cars.json";

// Cast the JSON imports to typed records
const bookingsMap = bookingsData as Record<string, Omit<FsBooking, "id">>;
const usersMap = usersData as Record<string, Omit<FsUser, "id">>;
const ridersMap = ridersData as Record<string, Omit<FsRider, "id">>;
const carsMap = carsData as Record<string, Omit<FsCar, "id">>;

// ── Collection accessors ──────────────────────────────────

export function getBookings(): FsBooking[] {
  return Object.entries(bookingsMap).map(([id, data]) => ({ id, ...data }));
}

export function getUsers(): FsUser[] {
  return Object.entries(usersMap).map(([id, data]) => ({ id, ...data }));
}

export function getRiders(): FsRider[] {
  return Object.entries(ridersMap).map(([id, data]) => ({ id, ...data }));
}

export function getCars(): FsCar[] {
  return Object.entries(carsMap).map(([id, data]) => ({ id, ...data }));
}

// ── Single document accessors ─────────────────────────────

export function getBookingById(id: string): FsBooking | undefined {
  const data = bookingsMap[id];
  return data ? { id, ...data } : undefined;
}

export function getUserById(id: string): FsUser | undefined {
  const data = usersMap[id];
  return data ? { id, ...data } : undefined;
}

export function getRiderById(id: string): FsRider | undefined {
  const data = ridersMap[id];
  return data ? { id, ...data } : undefined;
}

export function getCarById(id: string): FsCar | undefined {
  const data = carsMap[id];
  return data ? { id, ...data } : undefined;
}

// ── Stats ─────────────────────────────────────────────────

export function getStats(): DbStats {
  return {
    totalBookings: Object.keys(bookingsMap).length,
    totalUsers: Object.keys(usersMap).length,
    totalRiders: Object.keys(ridersMap).length,
    totalCars: Object.keys(carsMap).length,
  };
}

// ── Filtered queries ──────────────────────────────────────

export function getBookingsByStatus(status: string): FsBooking[] {
  return getBookings().filter((b) => b.bookingStatus === status);
}

export function getBookingsByRider(riderId: string): FsBooking[] {
  return getBookings().filter((b) => b.riderId === riderId);
}

export function getUserBookings(phone: string): FsBooking[] {
  return getBookings().filter((b) => b.phone === phone);
}

export function getCarsByUser(userId: string): FsCar[] {
  return getCars().filter((c) => c.userId === userId);
}

// ── Lookup maps (efficient joins) ────────────────────────

export function getRiderLookup(): Map<string, FsRider> {
  const map = new Map<string, FsRider>();
  for (const r of getRiders()) {
    if (r.uid) map.set(r.uid, r);
    map.set(r.id, r);
  }
  return map;
}

export function getBookingsByPhone(): Map<string, FsBooking[]> {
  const map = new Map<string, FsBooking[]>();
  for (const b of getBookings()) {
    if (!b.phone) continue;
    const arr = map.get(b.phone) || [];
    arr.push(b);
    map.set(b.phone, arr);
  }
  return map;
}

export function getBookingsByRiderMap(): Map<string, FsBooking[]> {
  const map = new Map<string, FsBooking[]>();
  for (const b of getBookings()) {
    if (!b.riderId) continue;
    const arr = map.get(b.riderId) || [];
    arr.push(b);
    map.set(b.riderId, arr);
  }
  return map;
}

// ── Area helpers ─────────────────────────────────────────

export function getAllAreas(): string[] {
  const areas = new Set<string>();
  // From bookings
  for (const [, data] of Object.entries(bookingsMap)) {
    const area = data.area as string | undefined;
    if (area) areas.add(area);
  }
  // From existing riders' assigned areas
  for (const [, data] of Object.entries(ridersMap)) {
    if (Array.isArray(data.assignedAreas)) {
      for (const a of data.assignedAreas) if (a) areas.add(a);
    }
  }
  return [...areas].sort();
}

// In-memory store for admin-created areas
const customAreasMap: Record<string, { name: string; status: string; color: string }> = {};

export function getCustomAreas(): Record<string, { name: string; status: string; color: string }> {
  return customAreasMap;
}

export function addArea(id: string, data: { name: string; status: string; color: string }): boolean {
  if (customAreasMap[id]) return false;
  customAreasMap[id] = data;
  return true;
}

export function deleteArea(id: string): boolean {
  if (customAreasMap[id]) {
    delete customAreasMap[id];
    return true;
  }
  return false;
}

export function updateArea(id: string, updates: Partial<{ name: string; status: string; color: string }>): boolean {
  if (customAreasMap[id]) {
    customAreasMap[id] = { ...customAreasMap[id], ...updates };
    return true;
  }
  return false;
}

export function getBookingsByArea(): Map<string, FsBooking[]> {
  const map = new Map<string, FsBooking[]>();
  for (const b of getBookings()) {
    if (!b.area) continue;
    const arr = map.get(b.area) || [];
    arr.push(b);
    map.set(b.area, arr);
  }
  return map;
}

// ── Mutations (in-memory) ────────────────────────────────

/**
 * Delete booking from in-memory data.
 * Note: Changes are lost on server restart. For real persistence,
 * activate Firebase and replace with deleteDoc().
 */
export function deleteBooking(bookingId: string): boolean {
  if (bookingsMap[bookingId]) {
    delete bookingsMap[bookingId];
    return true;
  }
  return false;
}

/**
 * Update booking status in in-memory data.
 * Note: Changes are lost on server restart. For real persistence,
 * activate Firebase and replace with updateDoc().
 */
export function updateBookingStatus(
  bookingId: string,
  newStatus: string
): boolean {
  if (bookingsMap[bookingId]) {
    bookingsMap[bookingId] = {
      ...bookingsMap[bookingId],
      bookingStatus: newStatus,
    };
    return true;
  }
  return false;
}

/**
 * Delete user from in-memory data.
 * Note: Changes are lost on server restart.
 */
export function deleteUser(userId: string): boolean {
  if (usersMap[userId]) {
    delete usersMap[userId];
    return true;
  }
  return false;
}

/**
 * Update user fields in in-memory data.
 * Note: Changes are lost on server restart.
 */
export function updateUser(
  userId: string,
  updates: Partial<Omit<FsUser, "id">>
): boolean {
  if (usersMap[userId]) {
    usersMap[userId] = {
      ...usersMap[userId],
      ...updates,
    };
    return true;
  }
  return false;
}

/**
 * Delete rider from in-memory data.
 * Note: Changes are lost on server restart.
 */
export function deleteRider(riderId: string): boolean {
  if (ridersMap[riderId]) {
    delete ridersMap[riderId];
    return true;
  }
  return false;
}

/**
 * Update rider fields in in-memory data.
 * Note: Changes are lost on server restart.
 */
export function updateRider(
  riderId: string,
  updates: Partial<Omit<FsRider, "id">>
): boolean {
  if (ridersMap[riderId]) {
    ridersMap[riderId] = {
      ...ridersMap[riderId],
      ...updates,
    };
    return true;
  }
  return false;
}

export function addRider(
  riderId: string,
  riderData: Omit<FsRider, "id">
): boolean {
  if (ridersMap[riderId]) return false;
  ridersMap[riderId] = riderData;
  return true;
}
