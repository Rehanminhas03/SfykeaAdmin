/**
 * Async Firestore data access layer.
 *
 * Reads live data from the Firestore project `sfykea`.
 * Falls back to empty arrays if Firestore is not configured.
 *
 * Collection names match the actual Firestore structure:
 *   Bookings, Users, Cars, Packages (capitalised)
 *   riders, complaints, issues, riderComplaints, promos, banners (lowercase)
 */

import {
  collection,
  collectionGroup,
  getDoc,
  getDocs,
  doc,
  query,
  orderBy,
  limit,
  where,
  updateDoc,
  deleteDoc,
  setDoc,
  addDoc,
  Timestamp,
  GeoPoint,
  DocumentReference,
} from "firebase/firestore/lite";
import { firestore } from "./firebase";
import type { FsBooking, FsUser, FsRider, FsCar } from "@/types";

// ── Firestore serialization sanitizer ────────────────────
// Converts Firestore-specific class instances (Timestamp, DocumentReference,
// GeoPoint) to plain JSON-serializable values so Next.js can safely pass
// data from Server Components to Client Components without stack overflow.

function sanitizeValue(value: unknown, depth = 0, seen = new WeakSet()): unknown {
  if (depth > 20) return null;
  if (value === null || value === undefined) return value;
  if (typeof value !== "object") return value;
  // Use instanceof — never accesses property getters on SDK objects,
  // avoiding the Map.set stack-overflow from the full Firestore SDK's
  // LRU cache / WebChannel machinery when processing large result sets.
  if (value instanceof Timestamp) {
    try { return value.toDate().toISOString(); } catch { return null; }
  }
  if (value instanceof DocumentReference) return value.path;
  if (value instanceof GeoPoint) return { lat: value.latitude, lng: value.longitude };
  // Array → recurse
  if (Array.isArray(value)) {
    if (seen.has(value)) return null;
    seen.add(value);
    return value.map((item) => sanitizeValue(item, depth + 1, seen));
  }
  // Only recurse into plain objects ({} / Object.create(null)).
  // Any unrecognised SDK class instance gets discarded rather than enumerated.
  const proto = Object.getPrototypeOf(value);
  if (proto !== Object.prototype && proto !== null) return null;
  if (seen.has(value as object)) return null;
  seen.add(value as object);
  const result: Record<string, unknown> = {};
  for (const [k, val] of Object.entries(value as Record<string, unknown>)) {
    result[k] = sanitizeValue(val, depth + 1, seen);
  }
  return result;
}

function sanitizeDoc(data: Record<string, unknown>): Record<string, unknown> {
  const result: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(data)) result[k] = sanitizeValue(v);
  return result;
}

// ── Core collections ──────────────────────────────────────

/** Fetch all bookings ordered by timeStamp descending. */
export async function fetchBookings(): Promise<FsBooking[]> {
  if (!firestore) return [];
  try {
    const q = query(
      collection(firestore, "Bookings"),
      orderBy("timeStamp", "desc")
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...sanitizeDoc(d.data()) } as FsBooking));
  } catch (err) {
    console.error("fetchBookings error:", err);
    return [];
  }
}

/** Fetch all users. */
export async function fetchUsers(): Promise<FsUser[]> {
  if (!firestore) return [];
  try {
    const snap = await getDocs(collection(firestore, "Users"));
    return snap.docs.map((d) => ({ id: d.id, ...sanitizeDoc(d.data()) } as FsUser));
  } catch (err) {
    console.error("fetchUsers error:", err);
    return [];
  }
}

/** Fetch riders, capped to limitN documents (default 500). */
export async function fetchRiders(limitN = 500): Promise<FsRider[]> {
  if (!firestore) return [];
  try {
    const q = query(collection(firestore, "riders"), limit(limitN));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...sanitizeDoc(d.data()) } as FsRider));
  } catch (err) {
    console.error("fetchRiders error:", err);
    return [];
  }
}

/** Fetch all cars. */
export async function fetchCars(): Promise<FsCar[]> {
  if (!firestore) return [];
  try {
    const snap = await getDocs(collection(firestore, "Cars"));
    return snap.docs.map((d) => ({ id: d.id, ...sanitizeDoc(d.data()) } as FsCar));
  } catch (err) {
    console.error("fetchCars error:", err);
    return [];
  }
}

// ── Derived helpers ───────────────────────────────────────

/** Map rider email (or riderId) → bookings. */
export async function fetchBookingsByRiderMap(): Promise<Map<string, FsBooking[]>> {
  const map = new Map<string, FsBooking[]>();
  for (const b of await fetchBookings()) {
    // riderBoy.email is the indexed field in the actual Firestore schema
    const riderKey = b.riderBoy?.email || b.riderId;
    if (!riderKey) continue;
    const arr = map.get(riderKey) || [];
    arr.push(b);
    map.set(riderKey, arr);
  }
  return map;
}

/** Map phone → bookings. */
export async function fetchBookingsByPhone(): Promise<Map<string, FsBooking[]>> {
  const map = new Map<string, FsBooking[]>();
  for (const b of await fetchBookings()) {
    if (!b.phone) continue;
    const arr = map.get(b.phone) || [];
    arr.push(b);
    map.set(b.phone, arr);
  }
  return map;
}

/** Map area → bookings. */
export async function fetchBookingsByArea(): Promise<Map<string, FsBooking[]>> {
  const map = new Map<string, FsBooking[]>();
  for (const b of await fetchBookings()) {
    if (!b.area) continue;
    const arr = map.get(b.area) || [];
    arr.push(b);
    map.set(b.area, arr);
  }
  return map;
}

/** Unique sorted list of all service areas from bookings and riders. */
export async function fetchAllAreas(): Promise<string[]> {
  const areas = new Set<string>();
  const [bookings, riders] = await Promise.all([
    fetchBookings(),
    fetchRiders(),
  ]);
  for (const b of bookings) if (b.area) areas.add(b.area);
  for (const r of riders) {
    if (Array.isArray(r.assignedAreas)) {
      for (const a of r.assignedAreas) if (a) areas.add(a);
    }
  }
  return [...areas].sort();
}

// ── Support collections ───────────────────────────────────

export interface FsComplaint {
  id: string;
  docId?: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  subject?: string;
  complaint?: string;
  reply?: string;
  status?: string;
  statusAlpha?: string;
  statusBeta?: string;
  support?: string;
  callButton?: string;
  customerResponse?: string;
  customerResponseButton?: string;
  timeStamp?: string;
  userId?: string;
}

export interface FsIssue {
  id: string;
  docId?: string;
  firstName?: string;
  lastName?: string;
  phone?: string;
  subject?: string;
  issues?: string;
  reply?: string;
  status?: string;
  statusAlpha?: string;
  statusBeta?: string;
  support?: string;
  callButton?: string;
  customerResponse?: string;
  customerResponseButton?: string;
  timeStamp?: string;
  userId?: string;
}

export interface FsRiderComplaint {
  id: string;
  docId?: string;
  firstName?: string;
  phone?: string;
  subject?: string;
  complaint?: string;
  reply?: string;
  status?: string;
  timeStamp?: string;
  userId?: string;
}

/** Fetch all user complaints. */
export async function fetchComplaints(): Promise<FsComplaint[]> {
  if (!firestore) return [];
  try {
    const snap = await getDocs(collection(firestore, "complaints"));
    return snap.docs.map((d) => ({ id: d.id, ...sanitizeDoc(d.data()) } as FsComplaint));
  } catch (err) { console.error("fetchComplaints error:", err); return []; }
}

/** Fetch all user issues. */
export async function fetchIssues(): Promise<FsIssue[]> {
  if (!firestore) return [];
  try {
    const snap = await getDocs(collection(firestore, "issues"));
    return snap.docs.map((d) => ({ id: d.id, ...sanitizeDoc(d.data()) } as FsIssue));
  } catch (err) { console.error("fetchIssues error:", err); return []; }
}

/** Fetch all rider complaints. */
export async function fetchRiderComplaints(): Promise<FsRiderComplaint[]> {
  if (!firestore) return [];
  try {
    const snap = await getDocs(collection(firestore, "riderComplaints"));
    return snap.docs.map((d) => ({ id: d.id, ...sanitizeDoc(d.data()) } as FsRiderComplaint));
  } catch (err) { console.error("fetchRiderComplaints error:", err); return []; }
}

// ── Promo / banner / package collections ─────────────────

export type PromoCategory = "basic" | "advanced" | "premium" | "wax" | "general";

export const PROMO_CATEGORY_COLLECTIONS: Record<PromoCategory, string> = {
  basic:    "basicWashPromos",
  advanced: "advancedWashPromos",
  premium:  "premiumWashPromos",
  wax:      "wax promos",
  general:  "promos",
};

export interface FsPromo {
  id: string;
  code?: string;
  title?: string;
  discount?: string | number;
  discountRate?: number;
  discountType?: string;
  details?: string;
  expiryDate?: string;
  expiry?: string;
  active?: boolean;
  status?: string;
  usageLimit?: number;
  usedCount?: number;
  usage?: number;
  new?: string;
  adminId?: string;
  timeStamp?: string;
  promoCategory?: PromoCategory;
  [key: string]: unknown;
}

export interface FsBanner {
  id: string;
  title?: string;
  banner?: string;
  imageUrl?: string;
  targetScreen?: string;
  status?: string;
  createdAt?: string;
  [key: string]: unknown;
}

export type PackageCategory = "basic" | "premium" | "washwax" | "wash";

export const PACKAGE_CATEGORY_COLLECTIONS: Record<PackageCategory, string> = {
  basic:   "basicWashPrices",
  premium: "premiumWashPrices",
  washwax: "wash&waxPrices",
  wash:    "washPrices",
};

export interface FsPackage {
  id: string;
  name?: string;
  price?: number | string;
  duration?: string;
  features?: string[];
  status?: string;
  category?: PackageCategory; // which Firestore collection it lives in
  [key: string]: unknown;
}

export async function fetchPackages(): Promise<FsPackage[]> {
  if (!firestore) { console.error("fetchPackages: firestore not initialised"); return []; }
  try {
    const entries = Object.entries(PACKAGE_CATEGORY_COLLECTIONS) as [PackageCategory, string][];
    const snaps = await Promise.all(
      entries.map(([cat, col]) =>
        getDocs(collection(firestore!, col)).catch((err) => {
          console.error(`fetchPackages: failed to read "${col}" (${cat}):`, err);
          return null;
        })
      )
    );
    const result = snaps.flatMap((snap, i) =>
      snap ? snap.docs.map((d) => {
        const raw = sanitizeDoc(d.data());
        return {
          id: d.id,
          ...raw,
          // Map carName → name if name is absent (wash-price docs use carName)
          name: (raw.name as string) || (raw.carName as string) || undefined,
          category: entries[i][0],
        } as FsPackage;
      }) : []
    );
    console.log(`fetchPackages: loaded ${result.length} packages from`, entries.map(([c, col]) => `${col}(${c})`));
    return result;
  } catch (err) { console.error("fetchPackages error:", err); return []; }
}

export async function fetchPromos(): Promise<FsPromo[]> {
  if (!firestore) { console.error("fetchPromos: firestore not initialised"); return []; }
  try {
    const entries = Object.entries(PROMO_CATEGORY_COLLECTIONS) as [PromoCategory, string][];
    const snaps = await Promise.all(
      entries.map(([cat, col]) =>
        getDocs(collection(firestore!, col)).catch((err) => {
          console.error(`fetchPromos: failed to read "${col}" (${cat}):`, err);
          return null;
        })
      )
    );
    const result = snaps.flatMap((snap, i) =>
      snap ? snap.docs.map((d) => {
        const raw = sanitizeDoc(d.data());
        return {
          id: d.id,
          ...raw,
          // Normalise fields: Firebase uses title/active/discountRate/usage/expiry
          code: (raw.code as string) || (raw.title as string) || undefined,
          status: raw.status as string ?? (raw.active === true ? "active" : raw.active === false ? "inactive" : undefined),
          discount: (raw.discount as number) ?? (raw.discountRate as number) ?? undefined,
          usedCount: (raw.usedCount as number) ?? (raw.usage as number) ?? undefined,
          expiryDate: (raw.expiryDate as string) || (raw.expiry as string) || undefined,
          details: (raw.details as string) || undefined,
          promoCategory: entries[i][0],
        } as FsPromo;
      }) : []
    );
    console.log(`fetchPromos: loaded ${result.length} promos from`, entries.map(([c, col]) => `${col}(${c})`));
    return result;
  } catch (err) { console.error("fetchPromos error:", err); return []; }
}

export async function fetchBanners(): Promise<FsBanner[]> {
  if (!firestore) return [];
  try {
    const snap = await getDocs(collection(firestore, "banners"));
    return snap.docs.map((d) => {
      const raw = sanitizeDoc(d.data());
      // Normalise: Firebase uses "banner" for image URL, "false"/"true" strings for status
      const statusRaw = raw.status as string ?? "";
      let status = statusRaw;
      if (statusRaw === "true") status = "active";
      else if (statusRaw === "false") status = "inactive";
      return {
        id: d.id,
        ...raw,
        title: (raw.title as string) || d.id,
        imageUrl: (raw.imageUrl as string) || (raw.banner as string) || undefined,
        status,
      } as FsBanner;
    });
  } catch (err) { console.error("fetchBanners error:", err); return []; }
}

// ── Mutations ─────────────────────────────────────────────

export async function firestoreUpdateBookingStatus(
  bookingId: string,
  status: string
): Promise<boolean> {
  if (!firestore) return false;
  await updateDoc(doc(firestore, "Bookings", bookingId), {
    bookingStatus: status,
  });
  return true;
}

export async function firestoreDeleteBooking(bookingId: string): Promise<boolean> {
  if (!firestore) return false;
  await deleteDoc(doc(firestore, "Bookings", bookingId));
  return true;
}

export async function firestoreDeleteUser(userId: string): Promise<boolean> {
  if (!firestore) return false;
  await deleteDoc(doc(firestore, "Users", userId));
  return true;
}

export async function firestoreUpdateUser(
  userId: string,
  updates: object
): Promise<boolean> {
  if (!firestore) return false;
  await updateDoc(doc(firestore, "Users", userId), updates);
  return true;
}

export async function firestoreDeleteRider(riderId: string): Promise<boolean> {
  if (!firestore) return false;
  await deleteDoc(doc(firestore, "riders", riderId));
  return true;
}

export async function firestoreUpdateRider(
  riderId: string,
  updates: object
): Promise<boolean> {
  if (!firestore) return false;
  await updateDoc(doc(firestore, "riders", riderId), updates);
  return true;
}

export async function firestoreAddRider(
  riderId: string,
  data: object
): Promise<boolean> {
  if (!firestore) return false;
  await setDoc(doc(firestore, "riders", riderId), data);
  return true;
}

/** Update a complaint's reply and status. */
export async function firestoreUpdateComplaint(
  complaintId: string,
  updates: { reply?: string; status?: string }
): Promise<boolean> {
  if (!firestore) return false;
  await updateDoc(doc(firestore, "complaints", complaintId), updates);
  return true;
}

/** Update an issue's reply and status. */
export async function firestoreUpdateIssue(
  issueId: string,
  updates: { reply?: string; status?: string }
): Promise<boolean> {
  if (!firestore) return false;
  await updateDoc(doc(firestore, "issues", issueId), updates);
  return true;
}

/** Update a rider complaint's reply and status. */
export async function firestoreUpdateRiderComplaint(
  complaintId: string,
  updates: { reply?: string; status?: string }
): Promise<boolean> {
  if (!firestore) return false;
  await updateDoc(doc(firestore, "riderComplaints", complaintId), updates);
  return true;
}

// ── AdminLogs sub-collection types ───────────────────────

export interface FsLeave {
  id: string;
  riderName?: string;
  riderId?: string;
  type?: string;
  from?: string;
  to?: string;
  days?: number | string;
  reason?: string;
  appliedAt?: string;
  status?: string;
  [key: string]: unknown;
}

export interface FsRiderLog {
  id: string;
  riderName?: string;
  riderId?: string;
  area?: string;
  status?: string;
  jobsToday?: number | string;
  hoursOnline?: number | string;
  lastActive?: string;
  earnings?: string | number;
  rating?: number | string;
  [key: string]: unknown;
}

export interface FsRiderProduct {
  id: string;
  name?: string;
  category?: string;
  sku?: string;
  stock?: number | string;
  minStock?: number | string;
  unitPrice?: number | string;
  supplier?: string;
  lastRestocked?: string;
  status?: string;
  [key: string]: unknown;
}

export interface FsRiderTransaction {
  id: string;
  riderName?: string;
  riderId?: string;
  month?: string;
  baseSalary?: number | string;
  commissionEarned?: number | string;
  bonuses?: number | string;
  deductions?: number | string;
  netPay?: number | string;
  amount?: number | string;
  jobsCompleted?: number | string;
  status?: string;
  [key: string]: unknown;
}

export interface FsSupportLog {
  id: string;
  action?: string;
  by?: string;
  time?: string;
  timeStamp?: string;
  [key: string]: unknown;
}

export interface FsWashPrice {
  id: string;
  carName?: string;
  price?: number | string;
  [key: string]: unknown;
}

// ── AdminLogs sub-collection fetch functions ─────────────

export async function fetchLeaves(): Promise<FsLeave[]> {
  if (!firestore) return [];
  try {
    const snap = await getDocs(collectionGroup(firestore, "leaves"));
    return snap.docs.map((d) => ({ id: d.id, ...sanitizeDoc(d.data()) } as FsLeave));
  } catch (err) { console.error("fetchLeaves error:", err); return []; }
}

export async function fetchRiderLogs(): Promise<FsRiderLog[]> {
  if (!firestore) return [];
  try {
    const snap = await getDocs(collectionGroup(firestore, "riderLogs"));
    return snap.docs.map((d) => ({ id: d.id, ...sanitizeDoc(d.data()) } as FsRiderLog));
  } catch (err) { console.error("fetchRiderLogs error:", err); return []; }
}

export async function fetchRiderProducts(): Promise<FsRiderProduct[]> {
  if (!firestore) return [];
  try {
    const snap = await getDocs(collectionGroup(firestore, "riderProducts"));
    return snap.docs.map((d) => ({ id: d.id, ...sanitizeDoc(d.data()) } as FsRiderProduct));
  } catch (err) { console.error("fetchRiderProducts error:", err); return []; }
}

export async function fetchRidersTransactions(): Promise<FsRiderTransaction[]> {
  if (!firestore) return [];
  try {
    const snap = await getDocs(collectionGroup(firestore, "ridersTransactions"));
    return snap.docs.map((d) => ({ id: d.id, ...sanitizeDoc(d.data()) } as FsRiderTransaction));
  } catch (err) { console.error("fetchRidersTransactions error:", err); return []; }
}

export async function fetchSupportLogs(): Promise<FsSupportLog[]> {
  if (!firestore) return [];
  try {
    const snap = await getDocs(collectionGroup(firestore, "supportLogs"));
    return snap.docs.map((d) => ({ id: d.id, ...sanitizeDoc(d.data()) } as FsSupportLog));
  } catch (err) { console.error("fetchSupportLogs error:", err); return []; }
}

// ── Pricing collection fetch functions ───────────────────

async function fetchPriceCol(name: string): Promise<FsWashPrice[]> {
  if (!firestore) return [];
  try {
    const snap = await getDocs(collection(firestore, name));
    return snap.docs.map((d) => ({ id: d.id, ...sanitizeDoc(d.data()) } as FsWashPrice));
  } catch (err) { console.error(`fetchPriceCol(${name}) error:`, err); return []; }
}

/** Fetch all wash pricing collections grouped by category. */
export async function fetchAllWashPrices(): Promise<Array<{ category: string; items: FsWashPrice[] }>> {
  const categories = ["basicWashPrices", "advancedWashPrices", "washPrices", "wash&waxPrices"];
  return Promise.all(
    categories.map(async (cat) => ({
      category: cat,
      items: await fetchPriceCol(cat),
    }))
  );
}

// ── AppData collection ────────────────────────────────────

export interface FsAppDataDoc {
  id: string;
  [key: string]: unknown;
}

/** Fetch all documents in the AppData collection. */
export async function fetchAppDataCollection(): Promise<FsAppDataDoc[]> {
  if (!firestore) return [];
  try {
    const snap = await getDocs(collection(firestore, "AppData"));
    return snap.docs.map((d) => ({ id: d.id, ...sanitizeDoc(d.data()) } as FsAppDataDoc));
  } catch (err) { console.error("fetchAppDataCollection error:", err); return []; }
}

// ── Security logs (collectionGroup) ──────────────────────

export interface FsSecurityLog {
  id: string;
  action?: string;
  event?: string;
  by?: string;
  email?: string;
  ip?: string;
  device?: string;
  timeStamp?: string;
  time?: string;
  [key: string]: unknown;
}

/** Fetch all security logs via collectionGroup query. */
export async function fetchSecurityLogs(): Promise<FsSecurityLog[]> {
  if (!firestore) return [];
  try {
    const snap = await getDocs(collectionGroup(firestore, "securityLogs"));
    return snap.docs.map((d) => ({ id: d.id, ...sanitizeDoc(d.data()) } as FsSecurityLog));
  } catch (err) { console.error("fetchSecurityLogs error:", err); return []; }
}

// ── Partner types ─────────────────────────────────────────

export interface FsPartner {
  id: string;
  email?: string;
  businessName?: string;
  contactPerson?: string;
  phone?: string;
  cnic?: string;
  businessAddress?: string;
  areas?: string[];
  vehicleCount?: number | string;
  experienceYears?: number | string;
  commissionRate?: string;
  status?: "pending" | "approved" | "rejected";
  rejectionReason?: string;
  appliedAt?: string;
  reviewedAt?: string;
  reviewedBy?: string;
  avatarColor?: string;
  initials?: string;
  imageUrl?: string;
  cnicFrontUrl?: string;
  cnicBackUrl?: string;
  passwordHash?: string;
  phoneVerified?: boolean;
  [key: string]: unknown;
}

export interface FsPartnerRider {
  id: string;
  partnerId?: string;
  partnerName?: string;
  name?: string;
  email?: string;
  phone?: string;
  cnic?: string;
  vehicleType?: string;
  vehiclePlate?: string;
  areas?: string[];
  status?: "pending" | "approved" | "rejected";
  rejectionReason?: string;
  submittedAt?: string;
  reviewedAt?: string;
  reviewedBy?: string;
  cnicFrontUrl?: string;
  cnicBackUrl?: string;
  bikeImageUrl?: string;
  appPassword?: string;
  phoneVerified?: boolean;
  [key: string]: unknown;
}

// ── Partner fetch functions ───────────────────────────────

export async function fetchPartners(): Promise<FsPartner[]> {
  if (!firestore) return [];
  try {
    const snap = await getDocs(collection(firestore, "partners"));
    return snap.docs.map((d) => ({ id: d.id, ...sanitizeDoc(d.data()) } as FsPartner));
  } catch (err) { console.error("fetchPartners error:", err); return []; }
}

export async function fetchPartnerById(partnerId: string): Promise<FsPartner | null> {
  if (!firestore) return null;
  try {
    const snap = await getDoc(doc(firestore, "partners", partnerId));
    return snap.exists() ? ({ id: snap.id, ...sanitizeDoc(snap.data()) } as FsPartner) : null;
  } catch (err) { console.error("fetchPartnerById error:", err); return null; }
}

export async function fetchPartnerRiders(): Promise<FsPartnerRider[]> {
  if (!firestore) return [];
  try {
    const snap = await getDocs(collection(firestore, "partnerRiders"));
    return snap.docs.map((d) => ({ id: d.id, ...sanitizeDoc(d.data()) } as FsPartnerRider));
  } catch (err) { console.error("fetchPartnerRiders error:", err); return []; }
}

export async function fetchPartnerRidersByPartner(partnerId: string): Promise<FsPartnerRider[]> {
  if (!firestore) return [];
  try {
    const q = query(collection(firestore, "partnerRiders"), where("partnerId", "==", partnerId));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...sanitizeDoc(d.data()) } as FsPartnerRider));
  } catch (err) { console.error("fetchPartnerRidersByPartner error:", err); return []; }
}

// ── Partner mutation functions ────────────────────────────

export async function firestoreAddPartner(partnerId: string, data: Omit<FsPartner, "id">): Promise<boolean> {
  if (!firestore) return false;
  await setDoc(doc(firestore, "partners", partnerId), data);
  return true;
}

export async function firestoreUpdatePartner(partnerId: string, updates: Partial<FsPartner>): Promise<boolean> {
  if (!firestore) return false;
  await updateDoc(doc(firestore, "partners", partnerId), updates as object);
  return true;
}

export async function firestoreDeletePartner(partnerId: string): Promise<boolean> {
  if (!firestore) return false;
  await deleteDoc(doc(firestore, "partners", partnerId));
  return true;
}

export async function firestoreAddPartnerRider(riderId: string, data: Omit<FsPartnerRider, "id">): Promise<boolean> {
  if (!firestore) return false;
  await setDoc(doc(firestore, "partnerRiders", riderId), data);
  return true;
}

export async function firestoreUpdatePartnerRider(riderId: string, updates: Partial<FsPartnerRider>): Promise<boolean> {
  if (!firestore) return false;
  await updateDoc(doc(firestore, "partnerRiders", riderId), updates as object);
  return true;
}

// ── Wash Price mutations ───────────────────────────────────────────────────

export async function firestoreAddWashPrice(
  category: string,
  data: Record<string, unknown>
): Promise<string | null> {
  if (!firestore) return null;
  const ref = await addDoc(collection(firestore, category), data);
  return ref.id;
}

export async function firestoreUpdateWashPrice(
  category: string,
  id: string,
  updates: Record<string, unknown>
): Promise<boolean> {
  if (!firestore) return false;
  await updateDoc(doc(firestore, category, id), updates);
  return true;
}

export async function firestoreDeleteWashPrice(
  category: string,
  id: string
): Promise<boolean> {
  if (!firestore) return false;
  await deleteDoc(doc(firestore, category, id));
  return true;
}

// ── Package mutations ──────────────────────────────────────────────────────

function resolvePackageCollection(category?: string): string {
  return PACKAGE_CATEGORY_COLLECTIONS[(category as PackageCategory) ?? "basic"]
    ?? "basicWashPrices";
}

export async function firestoreAddPackage(
  data: Omit<FsPackage, "id">
): Promise<string | null> {
  if (!firestore) return null;
  const col = resolvePackageCollection(data.category as string);
  const { category: _cat, ...payload } = data as Record<string, unknown>;
  void _cat;
  const ref = await addDoc(collection(firestore, col), payload);
  return ref.id;
}

export async function firestoreUpdatePackage(
  id: string,
  updates: Partial<FsPackage>
): Promise<boolean> {
  if (!firestore) return false;
  const col = resolvePackageCollection(updates.category as string);
  const { category: _cat, ...payload } = updates as Record<string, unknown>;
  void _cat;
  await updateDoc(doc(firestore, col, id), payload as object);
  return true;
}

export async function firestoreDeletePackage(id: string, category?: string): Promise<boolean> {
  if (!firestore) return false;
  const col = resolvePackageCollection(category);
  await deleteDoc(doc(firestore, col, id));
  return true;
}

// ── Promo mutations ───────────────────────────────────────────────────────

function resolvePromoCollection(category?: string): string {
  return PROMO_CATEGORY_COLLECTIONS[(category as PromoCategory) ?? "general"]
    ?? "promos";
}

export async function firestoreAddPromo(
  data: Omit<FsPromo, "id">
): Promise<string | null> {
  if (!firestore) return null;
  const col = resolvePromoCollection(data.promoCategory as string);
  const { promoCategory: _cat, code: _code, status: _status, discount: _disc, usedCount: _uc, expiryDate: _exp, ...rest } = data as Record<string, unknown>;
  void _cat;
  // Write in the native Firebase field format
  const payload: Record<string, unknown> = {
    ...rest,
    title: _code || rest.title,
    active: _status === "active" ? true : _status === "inactive" ? false : true,
    discountRate: Number(_disc) || Number(rest.discountRate) || 0,
    usage: Number(_uc) || Number(rest.usage) || 0,
    expiry: _exp || rest.expiry || null,
  };
  const ref = await addDoc(collection(firestore, col), payload);
  return ref.id;
}

export async function firestoreUpdatePromo(
  id: string,
  updates: Partial<FsPromo>
): Promise<boolean> {
  if (!firestore) return false;
  const col = resolvePromoCollection(updates.promoCategory as string);
  const { promoCategory: _cat, code: _code, status: _status, discount: _disc, usedCount: _uc, expiryDate: _exp, ...rest } = updates as Record<string, unknown>;
  void _cat;
  const payload: Record<string, unknown> = { ...rest };
  if (_code !== undefined) payload.title = _code;
  if (_status !== undefined) payload.active = _status === "active";
  if (_disc !== undefined) payload.discountRate = Number(_disc) || 0;
  if (_uc !== undefined) payload.usage = Number(_uc) || 0;
  if (_exp !== undefined) payload.expiry = _exp;
  await updateDoc(doc(firestore, col, id), payload as object);
  return true;
}

export async function firestoreDeletePromo(id: string, promoCategory?: string): Promise<boolean> {
  if (!firestore) return false;
  const col = resolvePromoCollection(promoCategory);
  await deleteDoc(doc(firestore, col, id));
  return true;
}

// ── Banner mutations ──────────────────────────────────────────────────────

export async function firestoreAddBanner(
  data: Omit<FsBanner, "id">
): Promise<string | null> {
  if (!firestore) return null;
  const { imageUrl: _img, title: _title, ...rest } = data as Record<string, unknown>;
  const payload: Record<string, unknown> = {
    ...rest,
    banner: _img || rest.banner || "",
    status: data.status === "active" ? "true" : "false",
  };
  const ref = await addDoc(collection(firestore, "banners"), payload);
  return ref.id;
}

export async function firestoreUpdateBanner(
  id: string,
  updates: Partial<FsBanner>
): Promise<boolean> {
  if (!firestore) return false;
  const { imageUrl: _img, title: _title, ...rest } = updates as Record<string, unknown>;
  const payload: Record<string, unknown> = { ...rest };
  if (_img !== undefined) payload.banner = _img;
  if (updates.status !== undefined) payload.status = updates.status === "active" ? "true" : "false";
  await updateDoc(doc(firestore, "banners", id), payload as object);
  return true;
}

export async function firestoreDeleteBanner(id: string): Promise<boolean> {
  if (!firestore) return false;
  await deleteDoc(doc(firestore, "banners", id));
  return true;
}
