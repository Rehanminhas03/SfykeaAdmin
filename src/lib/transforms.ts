/**
 * Transform layer: converts raw Firestore data into UI-ready shapes.
 * Pure functions with no server-only dependencies — safe to import from client components.
 */

import type {
  FsBooking, FsUser, FsRider,
  StatusType, ColorVariant,
  StatCardData, BookingStatusData,
  PerformingArea, ActivityEntry, Transaction,
  PaginationData, RevenueBar, RevenueChartData,
} from "@/types";

// ─── Constants ────────────────────────────────────────────────

const AVATAR_GRADIENTS = [
  "from-blue-400 to-blue-600",
  "from-purple-400 to-purple-600",
  "from-emerald-400 to-emerald-600",
  "from-cyan-400 to-cyan-600",
  "from-amber-400 to-amber-600",
  "from-rose-400 to-rose-600",
  "from-indigo-400 to-indigo-600",
  "from-teal-400 to-teal-600",
] as const;

// ─── Utility helpers ──────────────────────────────────────────

function hashString(str: string): number {
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    hash = ((hash << 5) - hash + str.charCodeAt(i)) | 0;
  }
  return Math.abs(hash);
}

export function avatarColor(name: string): string {
  return AVATAR_GRADIENTS[hashString(name) % AVATAR_GRADIENTS.length];
}

export function makeInitials(firstName?: string, lastName?: string): string {
  const f = (firstName || "").trim();
  const l = (lastName || "").trim();
  if (f && l) return `${f[0]}${l[0]}`.toUpperCase();
  if (f) return f.slice(0, 2).toUpperCase();
  return "??";
}

function capitalize(s: string): string {
  if (!s) return "";
  return s.charAt(0).toUpperCase() + s.slice(1).toLowerCase();
}

export function fullName(firstName?: string, lastName?: string): string {
  const f = capitalize((firstName || "").trim());
  const l = capitalize((lastName || "").trim());
  return [f, l].filter(Boolean).join(" ") || "Unknown";
}

function isValidTimestamp(value?: string): boolean {
  if (!value) return false;
  return /^\d{4}-\d{2}-\d{2}/.test(value);
}

function parseDDMMYYYY(dateStr?: string): Date | null {
  if (!dateStr) return null;
  const match = dateStr.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!match) return null;
  return new Date(Number(match[3]), Number(match[2]) - 1, Number(match[1]));
}

function parseTimestamp(ts?: string): Date | null {
  if (!ts || !isValidTimestamp(ts)) return null;
  return new Date(ts.replace(" ", "T"));
}

function formatDate(d: Date | null): string {
  if (!d || isNaN(d.getTime())) return "\u2014";
  return d.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
}

function formatTime(d: Date | null): string {
  if (!d || isNaN(d.getTime())) return "\u2014";
  return d.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true });
}

/**
 * Parse formatted date string back to Date object for comparison
 * Handles formats like "Jan 28, 2025" or "January 28, 2025"
 */
export function parseFormattedDate(dateStr: string): Date | null {
  if (!dateStr || dateStr === "\u2014") return null;

  try {
    // Parse "Jan 28, 2025" format
    const date = new Date(dateStr);
    return isNaN(date.getTime()) ? null : date;
  } catch {
    return null;
  }
}

/**
 * Check if two dates are on the same day (ignoring time)
 */
export function isSameDay(date1: Date | null, date2: Date | null): boolean {
  if (!date1 || !date2) return false;

  return (
    date1.getFullYear() === date2.getFullYear() &&
    date1.getMonth() === date2.getMonth() &&
    date1.getDate() === date2.getDate()
  );
}

// ─── Status Mapping ───────────────────────────────────────────

export function mapBookingStatus(raw?: string): StatusType {
  if (!raw) return "pending";
  const normalized = raw.replace(/z\w*$/, "").toLowerCase().trim();
  switch (normalized) {
    case "completed":
    case "done":
      return "completed";
    case "cancelled":
    case "rejected":
      return "cancelled";
    case "accepted":
      return "pending";
    case "on the way":
      return "in-progress";
    default:
      return "pending";
  }
}

// ─── Booking Transform ────────────────────────────────────────

export interface UIBooking {
  id: string;
  customer: { name: string; phone: string; initials: string; avatarColor: string };
  service: string;
  rider: { name: string; initials: string } | null;
  area: string;
  scheduledDate: string;
  scheduledTime: string;
  amount: string;
  status: StatusType;
  detail: {
    address: string;
    carModel: string;
    carType: string;
    carNo: string;
    washType: string;
    riderName: string;
    riderEmail: string;
    bookingDate: string;
    totalAmount: string;
    paymentMethod: string;
    cashStatus: string;
    timeline: Array<{ step: string; time: string; detail: string; status: "completed" | "active" | "upcoming" }>;
  };
}

function buildTimeline(b: FsBooking): UIBooking["detail"]["timeline"] {
  const timeline: UIBooking["detail"]["timeline"] = [];
  const ts = parseTimestamp(b.timeStamp);
  const status = mapBookingStatus(b.bookingStatus);

  timeline.push({
    step: "Booking Placed",
    time: ts ? formatTime(ts) : "\u2014",
    detail: `${b.status === "Cash" ? "Cash" : "Online"} Payment`,
    status: "completed",
  });

  if (status === "cancelled") {
    const cancelTs = parseTimestamp(b.cancelTime);
    timeline.push({
      step: "Cancelled",
      time: cancelTs ? formatTime(cancelTs) : "\u2014",
      detail: b.feedback || "Cancelled",
      status: "completed",
    });
    return timeline;
  }

  const otwTs = parseTimestamp(b.onTheWayTime);
  if (otwTs) {
    timeline.push({ step: "Rider On The Way", time: formatTime(otwTs), detail: b.name || "Rider", status: "completed" });
  }

  const arrTs = parseTimestamp(b.arrivedTime);
  if (arrTs) {
    timeline.push({ step: "Rider Arrived", time: formatTime(arrTs), detail: "At location", status: "completed" });
  }

  const washStartTs = parseTimestamp(b.washStartedTime);
  if (washStartTs) {
    timeline.push({ step: "Wash Started", time: formatTime(washStartTs), detail: b.carModel || "Vehicle", status: status === "completed" ? "completed" : "active" });
  }

  const washTs = parseTimestamp(b.washTime);
  if (washTs) {
    timeline.push({ step: "Wash Completed", time: formatTime(washTs), detail: "Service finished", status: "completed" });
  }

  return timeline;
}

export function transformBooking(b: FsBooking): UIBooking {
  const custName = fullName(b.firstName, b.lastName);
  const bookingDate = parseDDMMYYYY(b.date);
  const ts = parseTimestamp(b.timeStamp);
  const chosenTs = parseTimestamp(b.chosenTime);

  let riderInfo: UIBooking["rider"] = null;
  const riderName = b.riderBoy?.name || b.name || "";
  if (riderName && riderName !== "image" && riderName.length > 1) {
    const parts = riderName.split(" ");
    riderInfo = {
      name: riderName,
      initials: parts.length >= 2 ? `${parts[0][0]}${parts[1][0]}`.toUpperCase() : riderName.slice(0, 2).toUpperCase(),
    };
  }

  return {
    id: b.id,  // Use Firestore document ID (guaranteed unique)
    customer: {
      name: custName,
      phone: b.phone || "\u2014",
      initials: makeInitials(b.firstName, b.lastName),
      avatarColor: avatarColor(custName),
    },
    service: [b.washType, b.waxAdded === "Yes" ? "& Wax" : null].filter(Boolean).join(" ") || b.packageType || "\u2014",
    rider: riderInfo,
    area: b.area || "\u2014",
    scheduledDate: formatDate(bookingDate || ts),
    scheduledTime: chosenTs ? formatTime(chosenTs) : formatTime(ts),
    amount: (() => {
      const raw = b.total || b.carWashPrice;
      const parsed = raw ? parseFloat(raw) : NaN;
      return !isNaN(parsed) && parsed > 0
        ? formatPKR(parsed)
        : formatPKR(estimateServiceCost(b.washType, b.waxAdded === "Yes"));
    })(),
    status: mapBookingStatus(b.bookingStatus),
    detail: {
      address: b.completeAddress || "\u2014",
      carModel: b.carModel || b.model || "\u2014",
      carType: b.carType || "\u2014",
      carNo: b.carNo || "\u2014",
      washType: b.washType || "\u2014",
      riderName: b.riderBoy?.name || b.name || "\u2014",
      riderEmail: b.riderBoy?.email || b.email || "\u2014",
      bookingDate: formatDate(bookingDate),
      totalAmount: (() => {
        const raw = b.total || b.carWashPrice;
        const parsed = raw ? parseFloat(raw) : NaN;
        return !isNaN(parsed) && parsed > 0 ? formatPKR(parsed) : "\u2014";
      })(),
      paymentMethod: b.wallet === "true" ? "Wallet" : b.transfer === "Yes" ? "Bank Transfer" : "Cash",
      cashStatus: b.cashStatus || "\u2014",
      timeline: buildTimeline(b),
    },
  };
}

// ─── Customer Transform ───────────────────────────────────────

export interface UICustomer {
  id: string;
  name: string;
  initials: string;
  avatarColor: string;
  email: string;
  phone: string;
  bookings: number;
  completedBookings: number;
  totalSpent: string;
  lastBookingDate: string;
  lastBookingRelative: string;
  status: "active" | "inactive";
  membershipTier: string;
  membershipBg: string;
  membershipText: string;
  location: string;
  walletBalance: string;
  detail: {
    address: string;
    joinedDate: string;
    avgOrderValue: string;
    preferredService: string;
    preferredPayment: string;
    recentBookings: Array<{ id: string; service: string; date: string; amount: string; status: string }>;
  };
}

export function transformUser(u: FsUser, userBookings: FsBooking[]): UICustomer {
  const name = fullName(u.firstName, u.lastName);
  const regDate = parseTimestamp(u.userRegTime);

  const sorted = [...userBookings].sort((a, b) => {
    const ta = parseTimestamp(a.timeStamp)?.getTime() || 0;
    const tb = parseTimestamp(b.timeStamp)?.getTime() || 0;
    return tb - ta;
  });

  const completedCount = sorted.filter((b) => mapBookingStatus(b.bookingStatus) === "completed").length;

  const lastBookingTs = sorted[0] ? parseTimestamp(sorted[0].timeStamp) : null;
  const now = new Date();
  const daysSince = lastBookingTs ? Math.floor((now.getTime() - lastBookingTs.getTime()) / 86400000) : Infinity;
  const status: "active" | "inactive" = daysSince <= 90 ? "active" : "inactive";

  let membershipTier = "Regular";
  let membershipBg = "bg-slate-100";
  let membershipText = "text-slate-500";
  if (completedCount >= 30) { membershipTier = "Platinum"; membershipBg = "bg-amber-50"; membershipText = "text-amber-600"; }
  else if (completedCount >= 15) { membershipTier = "Gold"; membershipBg = "bg-blue-50"; membershipText = "text-blue-600"; }
  else if (completedCount >= 5) { membershipTier = "Silver"; membershipBg = "bg-purple-50"; membershipText = "text-purple-600"; }

  let lastBookingRelative = "\u2014";
  if (daysSince === 0) lastBookingRelative = "Today";
  else if (daysSince === 1) lastBookingRelative = "Yesterday";
  else if (daysSince < 365) lastBookingRelative = `${daysSince} days ago`;
  else if (daysSince < Infinity) lastBookingRelative = "Over a year ago";

  const washTypeCounts = new Map<string, number>();
  for (const b of sorted) {
    if (b.washType) washTypeCounts.set(b.washType, (washTypeCounts.get(b.washType) || 0) + 1);
  }
  const preferredService = [...washTypeCounts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || "\u2014";

  // Location: most common area from bookings
  const areaCounts = new Map<string, number>();
  for (const b of sorted) {
    if (b.area) areaCounts.set(b.area, (areaCounts.get(b.area) || 0) + 1);
  }
  const location = [...areaCounts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || "\u2014";

  // Preferred payment method from bookings
  const paymentCounts = new Map<string, number>();
  for (const b of sorted) {
    let method = "Cash";
    if (b.wallet === "true") method = "Wallet";
    else if (b.transfer === "Yes") method = "Transfer";
    paymentCounts.set(method, (paymentCounts.get(method) || 0) + 1);
  }
  const preferredPayment = sorted.length > 0
    ? [...paymentCounts.entries()].sort((a, b) => b[1] - a[1])[0]?.[0] || "\u2014"
    : "\u2014";

  const recentBookings = sorted.slice(0, 3).map((b) => ({
    id: (b.bookingId || b.id).slice(0, 10),
    service: b.washType || b.packageType || "\u2014",
    date: formatDate(parseDDMMYYYY(b.date) || parseTimestamp(b.timeStamp)),
    amount: mapBookingStatus(b.bookingStatus) === "completed"
      ? formatPKR(realAmount(b))
      : "\u2014",
    status: mapBookingStatus(b.bookingStatus),
  }));

  const estimatedTotal = sorted
    .filter((b) => mapBookingStatus(b.bookingStatus) === "completed")
    .reduce((sum, b) => sum + realAmount(b), 0);
  const totalSpent = estimatedTotal > 0 ? formatPKR(estimatedTotal) : "\u2014";

  return {
    id: u.id,
    name,
    initials: makeInitials(u.firstName, u.lastName),
    avatarColor: avatarColor(name),
    email: u.email || "\u2014",
    phone: u.phone || "\u2014",
    bookings: sorted.length,
    completedBookings: completedCount,
    totalSpent,
    lastBookingDate: formatDate(lastBookingTs),
    lastBookingRelative,
    status,
    membershipTier,
    membershipBg,
    membershipText,
    location,
    walletBalance: u.wallet && parseFloat(u.wallet) > 0 ? formatPKR(parseFloat(u.wallet)) : "\u2014",
    detail: {
      address: sorted[0]?.completeAddress || "\u2014",
      joinedDate: formatDate(regDate),
      avgOrderValue: completedCount > 0 ? formatPKR(Math.round(estimatedTotal / completedCount)) : "\u2014",
      preferredService,
      preferredPayment,
      recentBookings,
    },
  };
}

// ─── Rider Transform ──────────────────────────────────────────

export interface UIRider {
  id: string;
  name: string;
  phone: string;
  initials: string;
  avatarColor: string;
  statusDotColor: string;
  imageUrl: string | null;
  areas: string[];
  jobs: number;
  completedJobs: number;
  status: "online" | "offline" | "busy" | "suspended";
  riderType: "self" | "partner";
  partnerName?: string;
  detail: {
    email: string;
    password: string;
    joinedDate: string;
    totalEarnings: string;
    completionRate: string;
    recentJobs: Array<{ id: string; service: string; area: string; date: string; amount: string }>;
    town: string;
    city: string;
    address: string;
    cnicFrontUrl: string | null;
    cnicBackUrl: string | null;
    bikeImageUrl: string | null;
  };
}

export function transformRider(r: FsRider, riderBookings: FsBooking[]): UIRider {
  const name = r.riderName || r.email?.split("@")[0] || "Unknown";

  let uiStatus: UIRider["status"] = "offline";
  let statusDotColor = "bg-slate-400";
  const rawStatus = (r.status || "").toLowerCase();
  if (rawStatus === "free" || rawStatus === "active" || rawStatus === "accepted") {
    uiStatus = "online"; statusDotColor = "bg-emerald-500";
  } else if (rawStatus === "busy") {
    uiStatus = "busy"; statusDotColor = "bg-blue-500";
  } else if (rawStatus === "suspended" || rawStatus === "blocked") {
    uiStatus = "suspended"; statusDotColor = "bg-red-500";
  }

  const completedJobs = riderBookings.filter((b) => mapBookingStatus(b.bookingStatus) === "completed");
  const totalJobs = riderBookings.length;
  const completionRate = totalJobs > 0 ? `${Math.round((completedJobs.length / totalJobs) * 100)}%` : "\u2014";

  // Merge: prefer admin-assigned areas, fallback to booking-derived
  const bookingAreas = new Set<string>();
  for (const b of riderBookings) { if (b.area) bookingAreas.add(b.area); }
  const riderAreas = Array.isArray(r.assignedAreas) && r.assignedAreas.length > 0
    ? r.assignedAreas
    : [...bookingAreas];

  const sortedJobs = [...riderBookings].sort((a, b) => {
    const ta = parseTimestamp(a.timeStamp)?.getTime() || 0;
    const tb = parseTimestamp(b.timeStamp)?.getTime() || 0;
    return tb - ta;
  });

  const recentJobs = sortedJobs.slice(0, 3).map((b) => ({
    id: (b.bookingId || b.id).slice(0, 10),
    service: b.washType || "\u2014",
    area: b.area || "\u2014",
    date: formatDate(parseDDMMYYYY(b.date) || parseTimestamp(b.timeStamp)),
    amount: (() => {
      const raw = b.total || b.carWashPrice;
      const parsed = raw ? parseFloat(raw) : NaN;
      return !isNaN(parsed) && parsed > 0
        ? formatPKR(parsed)
        : formatPKR(estimateServiceCost(b.washType, b.waxAdded === "Yes"));
    })(),
  }));

  // Joined date from washStarted field
  const joinedDate = parseTimestamp(r.washStarted);

  // Total earnings from collectionAmount field (will get real data from live Firebase)
  const parsedAmount = r.collectionAmount ? parseFloat(r.collectionAmount) : NaN;
  const totalEarnings = !isNaN(parsedAmount) && parsedAmount > 0 ? formatPKR(parsedAmount) : "\u2014";

  const parts = name.split(" ");
  const ini = parts.length >= 2 ? `${parts[0][0]}${parts[1][0]}`.toUpperCase() : name.slice(0, 2).toUpperCase();

  return {
    id: r.id,
    name,
    phone: r.mobile || "\u2014",
    initials: ini,
    avatarColor: avatarColor(name),
    statusDotColor,
    imageUrl: r.imageUrl || null,
    areas: riderAreas,
    jobs: totalJobs,
    completedJobs: completedJobs.length,
    status: uiStatus,
    riderType: "self" as const,
    detail: {
      email: r.email || "\u2014",
      password: r.password || "\u2014",
      joinedDate: formatDate(joinedDate),
      totalEarnings,
      completionRate,
      recentJobs,
      town: r.town || "",
      city: r.city || "",
      address: r.address || "",
      cnicFrontUrl: (r.cnicFrontUrl as string) || null,
      cnicBackUrl: (r.cnicBackUrl as string) || null,
      bikeImageUrl: (r.bikeImageUrl as string) || null,
    },
  };
}

// ─── Dashboard Computation ────────────────────────────────────

export interface DashboardData {
  statCards: StatCardData[];
  bookingStatus: BookingStatusData;
  topAreas: PerformingArea[];
  recentActivity: ActivityEntry[];
  recentTransactions: Transaction[];
  transactionPagination: PaginationData;
  revenueChart: RevenueChartData;
}

function computeRevenueChartData(bookings: FsBooking[]): RevenueChartData {
  const monthMap = new Map<string, number>();
  for (const b of bookings) {
    const ts = b.timeStamp ? new Date(b.timeStamp.replace(" ", "T")) : null;
    if (!ts || isNaN(ts.getTime())) continue;
    const key = `${ts.getFullYear()}-${String(ts.getMonth() + 1).padStart(2, "0")}`;
    monthMap.set(key, (monthMap.get(key) || 0) + realAmount(b));
  }
  const MONTH_LABELS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const sorted = [...monthMap.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  const last6 = sorted.slice(-6);
  const points = last6.map(([key, value]) => ({
    date: MONTH_LABELS[parseInt(key.split("-")[1], 10) - 1],
    value: Math.round(value),
  }));
  const currentVal = last6[last6.length - 1]?.[1] || 0;
  const prevVal = last6[last6.length - 2]?.[1] || 0;
  const trendPct = prevVal > 0 ? `${Math.abs(((currentVal - prevVal) / prevVal) * 100).toFixed(1)}%` : "\u2014";
  const direction: "up" | "down" = currentVal >= prevVal ? "up" : "down";
  const total = currentVal > 0 ? `PKR ${Math.round(currentVal).toLocaleString()}` : "\u2014";
  return { points: points.length > 0 ? points : [{ date: "\u2014", value: 0 }], total, trend: { direction, percentage: trendPct }, period: "monthly" };
}

export function computeDashboardData(
  bookings: FsBooking[], users: FsUser[], riders: FsRider[],
): DashboardData {
  const totalBookings = bookings.length;
  const now = new Date();
  const curMonth = now.getMonth();
  const curYear = now.getFullYear();
  const prevMonth = curMonth === 0 ? 11 : curMonth - 1;
  const prevYear = curMonth === 0 ? curYear - 1 : curYear;

  // Split bookings by month for trends
  const thisMonthBookings = bookings.filter((b) => {
    const d = b.timeStamp ? new Date(b.timeStamp.replace(" ", "T")) : null;
    return d && !isNaN(d.getTime()) && d.getMonth() === curMonth && d.getFullYear() === curYear;
  });
  const lastMonthBookings = bookings.filter((b) => {
    const d = b.timeStamp ? new Date(b.timeStamp.replace(" ", "T")) : null;
    return d && !isNaN(d.getTime()) && d.getMonth() === prevMonth && d.getFullYear() === prevYear;
  });

  function monthTrend(curVal: number, prevVal: number): { direction: "up" | "down"; percentage: string } {
    if (prevVal === 0) return { direction: "up", percentage: "\u2014" };
    const pct = Math.abs(((curVal - prevVal) / prevVal) * 100).toFixed(1);
    return { direction: curVal >= prevVal ? "up" : "down", percentage: `${pct}%` };
  }

  const statusCounts: Record<StatusType, number> = { completed: 0, pending: 0, "in-progress": 0, cancelled: 0 };
  for (const b of bookings) { statusCounts[mapBookingStatus(b.bookingStatus)]++; }

  // Completion rate trend
  const thisMonthCompleted = thisMonthBookings.filter((b) => mapBookingStatus(b.bookingStatus) === "completed").length;
  const lastMonthCompleted = lastMonthBookings.filter((b) => mapBookingStatus(b.bookingStatus) === "completed").length;
  const thisCompletionRate = thisMonthBookings.length > 0 ? (thisMonthCompleted / thisMonthBookings.length) * 100 : 0;
  const lastCompletionRate = lastMonthBookings.length > 0 ? (lastMonthCompleted / lastMonthBookings.length) * 100 : 0;

  // New customers this month vs last month (by userRegTime)
  const newThisMonth = users.filter((u) => {
    if (!u.userRegTime) return false;
    const d = new Date(u.userRegTime.replace(" ", "T"));
    return !isNaN(d.getTime()) && d.getMonth() === curMonth && d.getFullYear() === curYear;
  }).length;
  const newLastMonth = users.filter((u) => {
    if (!u.userRegTime) return false;
    const d = new Date(u.userRegTime.replace(" ", "T"));
    return !isNaN(d.getTime()) && d.getMonth() === prevMonth && d.getFullYear() === prevYear;
  }).length;

  const statCards: StatCardData[] = [
    { id: "total-bookings", label: "Total Bookings", value: totalBookings.toLocaleString(), trend: monthTrend(thisMonthBookings.length, lastMonthBookings.length), progress: 100, icon: "CalendarDays", color: "blue" },
    { id: "total-customers", label: "Total Customers", value: users.length.toLocaleString(), trend: monthTrend(newThisMonth, newLastMonth), progress: Math.round((users.length / 10000) * 100), icon: "Users", color: "emerald" },
    { id: "active-riders", label: "Active Riders", value: riders.length.toString(), trend: { direction: "up", percentage: "\u2014" }, progress: Math.round((riders.length / 50) * 100), icon: "Bike", color: "cyan" },
    { id: "completion-rate", label: "Completion Rate", value: `${Math.round((statusCounts.completed / (totalBookings || 1)) * 100)}%`, trend: monthTrend(thisCompletionRate, lastCompletionRate), progress: Math.round((statusCounts.completed / (totalBookings || 1)) * 100), icon: "CheckCircle", color: "purple" },
  ];

  const bookingStatusData: BookingStatusData = {
    total: totalBookings > 1000 ? `${(totalBookings / 1000).toFixed(1)}k` : totalBookings.toString(),
    label: "Total Bookings",
    segments: [
      { label: "Completed", value: Math.round((statusCounts.completed / (totalBookings || 1)) * 100), color: "#10B981" },
      { label: "Cancelled", value: Math.round((statusCounts.cancelled / (totalBookings || 1)) * 100), color: "#EF4444" },
      { label: "Pending", value: Math.round((statusCounts.pending / (totalBookings || 1)) * 100), color: "#F59E0B" },
      { label: "In Progress", value: Math.round((statusCounts["in-progress"] / (totalBookings || 1)) * 100), color: "#3B82F6" },
    ],
  };

  // Top areas by real PKR revenue
  const areaRevenue = new Map<string, number>();
  for (const b of bookings) {
    if (b.area) areaRevenue.set(b.area, (areaRevenue.get(b.area) || 0) + realAmount(b));
  }
  const maxRev = Math.max(...areaRevenue.values(), 1);
  const topAreas: PerformingArea[] = [...areaRevenue.entries()]
    .sort((a, b) => b[1] - a[1]).slice(0, 5)
    .map(([name, rev], i) => ({ id: `area-${i}`, name, revenue: `PKR ${Math.round(rev).toLocaleString()}`, progress: Math.round((rev / maxRev) * 100) }));

  const sortedBookings = [...bookings].sort((a, b) => {
    const ta = parseTimestamp(a.timeStamp)?.getTime() || 0;
    const tb = parseTimestamp(b.timeStamp)?.getTime() || 0;
    return tb - ta;
  });

  const iconForStatus: Record<StatusType, string> = { completed: "CheckCircle", cancelled: "AlertTriangle", pending: "Clock", "in-progress": "Play" };
  const colorForStatus: Record<StatusType, ColorVariant> = { completed: "emerald", cancelled: "red", pending: "amber", "in-progress": "blue" };

  const recentActivity: ActivityEntry[] = sortedBookings.slice(0, 8).map((b, i) => {
    const s = mapBookingStatus(b.bookingStatus);
    return {
      id: `act-${i}`,
      icon: iconForStatus[s],
      color: colorForStatus[s],
      description: `<strong>${fullName(b.firstName, b.lastName)}</strong> — ${b.washType || "Booking"} (${s})`,
      meta: formatDate(parseTimestamp(b.timeStamp)),
      location: b.area || undefined,
    };
  });

  const recentTransactions: Transaction[] = sortedBookings.slice(0, 10).map((b) => ({
    id: (b.bookingId || b.id).slice(0, 10),
    customer: { name: fullName(b.firstName, b.lastName), memberType: b.carType || "Customer" },
    serviceType: b.washType || "\u2014",
    amount: (() => {
      const raw = b.total || b.carWashPrice;
      const parsed = raw ? parseFloat(raw) : NaN;
      return !isNaN(parsed) && parsed > 0
        ? formatPKR(parsed)
        : formatPKR(estimateServiceCost(b.washType, b.waxAdded === "Yes"));
    })(),
    status: mapBookingStatus(b.bookingStatus),
    date: formatDate(parseDDMMYYYY(b.date) || parseTimestamp(b.timeStamp)),
  }));

  return {
    statCards,
    bookingStatus: bookingStatusData,
    topAreas,
    recentActivity,
    recentTransactions,
    transactionPagination: { currentPage: 1, totalPages: 1, totalItems: recentTransactions.length, itemsPerPage: 10 },
    revenueChart: computeRevenueChartData(bookings),
  };
}

// ─── Pagination helper ────────────────────────────────────────

export function paginationMeta(totalItems: number, currentPage: number, itemsPerPage: number): PaginationData {
  return { currentPage, totalPages: Math.ceil(totalItems / itemsPerPage), totalItems, itemsPerPage };
}

// ─── Payment Helpers ──────────────────────────────────────────

export function formatPKR(amount: number): string {
  return `₨${amount.toLocaleString("en-PK")}`;
}

export function estimateServiceCost(washType?: string, hasWax?: boolean): number {
  let base = 500;  // Default PKR 500

  if (washType?.toLowerCase().includes("premium")) base = 1200;
  else if (washType?.toLowerCase().includes("standard")) base = 800;
  else if (washType?.toLowerCase().includes("basic")) base = 500;

  if (hasWax) base += 300;  // Wax adds PKR 300

  return base;
}

/** Use real total/carWashPrice from Firestore; fall back to estimate if missing. */
function realAmount(b: FsBooking): number {
  const raw = b.total || b.carWashPrice;
  const parsed = raw ? parseFloat(raw) : NaN;
  return !isNaN(parsed) && parsed > 0
    ? parsed
    : estimateServiceCost(b.washType, b.waxAdded === "Yes");
}

// ─── Payment Transform ────────────────────────────────────────

export interface UIPayment {
  id: string;
  customer: { name: string; initials: string; avatarColor: string };
  service: string;
  amount: string;
  method: "card" | "wallet" | "cash" | "transfer";
  methodIcon: string;
  date: string;
  rawDate: string | null;
  status: StatusType;
  detail: {
    bookingId: string;
    partner: string;
    area: string;
    subtotal: string;
    platformFee: string;
    partnerPayout: string;
    cardLast4?: string;
    walletType?: string;
    transactionRef: string;
  };
}

export function transformBookingToPayment(b: FsBooking): UIPayment {
  const custName = fullName(b.firstName, b.lastName);

  // Determine payment method from booking data
  let method: "card" | "wallet" | "cash" | "transfer" = "cash";
  let methodIcon = "Banknote";

  if (b.wallet === "true") {
    method = "wallet";
    methodIcon = "Wallet";
  } else if (b.transfer === "Yes") {
    method = "transfer";
    methodIcon = "ArrowRightLeft";
  } else if (b.status === "Cash") {
    method = "cash";
    methodIcon = "Banknote";
  }

  const estimatedAmount = realAmount(b);

  return {
    id: b.id,
    customer: {
      name: custName,
      initials: makeInitials(b.firstName, b.lastName),
      avatarColor: avatarColor(custName),
    },
    service: b.washType || "Car Wash",
    amount: formatPKR(estimatedAmount),
    method,
    methodIcon,
    date: formatDate(parseTimestamp(b.timeStamp)),
    rawDate: b.timeStamp ?? null,
    status: mapBookingStatus(b.bookingStatus),
    detail: {
      bookingId: b.id.slice(0, 10),
      partner: b.name || "—",
      area: b.area || "—",
      subtotal: formatPKR(estimatedAmount),
      platformFee: formatPKR(estimatedAmount * 0.15),
      partnerPayout: formatPKR(estimatedAmount * 0.85),
      walletType: b.wallet === "true" ? "Digital Wallet" : undefined,
      transactionRef: b.id.slice(0, 8).toUpperCase(),
    },
  };
}

// ─── Payment Stats ────────────────────────────────────────────

export interface PaymentStats {
  totalRevenue: string;
  revenueTrend: string;
  transactions: string;
  transactionsLabel: string;
  platformFee: string;
  platformFeeLabel: string;
  pendingPayouts: string;
  pendingPayoutsLabel: string;
}

export interface PaymentMethodBreakdown {
  name: string;
  subtitle: string;
  icon: string;
  iconBg: string;
  iconColor: string;
  percentage: number;
  amount: string;
}

export function computePaymentStats(payments: UIPayment[]): {
  stats: PaymentStats;
  methods: PaymentMethodBreakdown[];
} {
  const completed = payments.filter((p) => p.status === "completed");

  // Calculate totals (extract PKR amounts and sum)
  const parseAmt = (p: UIPayment) =>
    parseFloat(p.amount.replace("₨", "").replace(/,/g, "")) || 0;

  const totalRevenue = completed.reduce((sum, p) => sum + parseAmt(p), 0);

  const platformFeeTotal = totalRevenue * 0.15;
  const partnerPayoutTotal = totalRevenue * 0.85;

  // Month-over-month revenue trend
  const now = new Date();
  const thisMonthKey = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}`;
  const prevDate = new Date(now.getFullYear(), now.getMonth() - 1, 1);
  const lastMonthKey = `${prevDate.getFullYear()}-${String(prevDate.getMonth() + 1).padStart(2, "0")}`;
  const toMonthKey = (p: UIPayment): string | null => {
    if (!p.rawDate) return null;
    const d = new Date(p.rawDate.replace(" ", "T"));
    if (isNaN(d.getTime())) return null;
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
  };
  const thisMonthRev = completed.filter(p => toMonthKey(p) === thisMonthKey).reduce((s, p) => s + parseAmt(p), 0);
  const lastMonthRev = completed.filter(p => toMonthKey(p) === lastMonthKey).reduce((s, p) => s + parseAmt(p), 0);
  let revenueTrend = "—";
  if (lastMonthRev > 0) {
    const pct = ((thisMonthRev - lastMonthRev) / lastMonthRev) * 100;
    revenueTrend = `${pct >= 0 ? "↑" : "↓"} ${Math.abs(pct).toFixed(1)}%`;
  }

  // Payment method breakdown
  const methodCounts = {
    card: completed.filter((p) => p.method === "card").length,
    wallet: completed.filter((p) => p.method === "wallet").length,
    cash: completed.filter((p) => p.method === "cash").length,
    transfer: completed.filter((p) => p.method === "transfer").length,
  };

  const totalCompleted = completed.length;

  const methods: PaymentMethodBreakdown[] = [
    {
      name: "Digital Wallet",
      subtitle: "Mobile payments",
      icon: "Wallet",
      iconBg: "bg-purple-50",
      iconColor: "text-purple-600",
      percentage: Math.round((methodCounts.wallet / totalCompleted) * 100) || 0,
      amount: formatPKR(totalRevenue * (methodCounts.wallet / totalCompleted || 0)),
    },
    {
      name: "Cash",
      subtitle: "On delivery",
      icon: "Banknote",
      iconBg: "bg-emerald-50",
      iconColor: "text-emerald-600",
      percentage: Math.round((methodCounts.cash / totalCompleted) * 100) || 0,
      amount: formatPKR(totalRevenue * (methodCounts.cash / totalCompleted || 0)),
    },
    {
      name: "Bank Transfer",
      subtitle: "Direct transfer",
      icon: "ArrowRightLeft",
      iconBg: "bg-blue-50",
      iconColor: "text-blue-600",
      percentage: Math.round((methodCounts.transfer / totalCompleted) * 100) || 0,
      amount: formatPKR(totalRevenue * (methodCounts.transfer / totalCompleted || 0)),
    },
  ];

  return {
    stats: {
      totalRevenue: formatPKR(totalRevenue),
      revenueTrend,
      transactions: completed.length.toLocaleString(),
      transactionsLabel: "Completed",
      platformFee: formatPKR(platformFeeTotal),
      platformFeeLabel: "15% commission",
      pendingPayouts: formatPKR(partnerPayoutTotal),
      pendingPayoutsLabel: "To partners",
    },
    methods,
  };
}

// ─── Revenue Bars ─────────────────────────────────────────────

/** Compute revenue chart bars from bookings (last 6 months). */
export function computeRevenueBars(bookings: FsBooking[]): RevenueBar[] {
  const monthMap = new Map<string, number>();
  for (const b of bookings) {
    const ts = b.timeStamp ? new Date(b.timeStamp.replace(" ", "T")) : null;
    if (!ts || isNaN(ts.getTime())) continue;
    const key = `${ts.getFullYear()}-${String(ts.getMonth() + 1).padStart(2, "0")}`;
    monthMap.set(key, (monthMap.get(key) || 0) + realAmount(b));
  }

  const sorted = [...monthMap.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  const last6 = sorted.slice(-6);
  const maxVal = Math.max(...last6.map(([, v]) => v), 1);
  const DAY_LABELS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

  return last6.map(([key, total], idx) => {
    const monthNum = parseInt(key.split("-")[1], 10) - 1;
    return {
      day: DAY_LABELS[monthNum],
      height: Math.round((total / maxVal) * 100),
      isActive: idx === last6.length - 1,
    };
  });
}

// ─── Area Transform ──────────────────────────────────────────

export interface UIAreaBooking {
  id: string;
  customer: string;
  service: string;
  status: StatusType;
  date: string;
  amount: string;
}

export interface UIAreaRider {
  name: string;
  initials: string;
  avatarColor: string;
  jobs: number;
}

export interface UIAreaCustomer {
  name: string;
  initials: string;
  avatarColor: string;
  bookings: number;
}

export interface UIArea {
  id: string;
  name: string;
  status: "active" | "inactive";
  riders: number;
  customers: number;
  bookings: number;
  completed: number;
  revenue: string;
  color: string;
  isCustom: boolean;
  detail: {
    recentBookings: UIAreaBooking[];
    topRiders: UIAreaRider[];
    topCustomers: UIAreaCustomer[];
    completionRate: string;
    cancelledCount: number;
  };
}

const AREA_COLORS = [
  "from-blue-400 to-blue-600",
  "from-emerald-400 to-emerald-600",
  "from-purple-400 to-purple-600",
  "from-cyan-400 to-cyan-600",
  "from-amber-400 to-amber-600",
  "from-rose-400 to-rose-600",
  "from-indigo-400 to-indigo-600",
  "from-teal-400 to-teal-600",
];

function buildAreaDetail(areaBookings: FsBooking[]): UIArea["detail"] {
  // Recent bookings (sorted by timestamp desc, take 8)
  const sorted = [...areaBookings].sort((a, b) => {
    const ta = a.timeStamp || "";
    const tb = b.timeStamp || "";
    return tb.localeCompare(ta);
  });

  const recentBookings: UIAreaBooking[] = sorted.slice(0, 8).map((b) => ({
    id: b.id,
    customer: fullName(b.firstName, b.lastName),
    service: b.washType || "Car Wash",
    status: mapBookingStatus(b.bookingStatus),
    date: formatDate(parseTimestamp(b.timeStamp)),
    amount: formatPKR(realAmount(b)),
  }));

  // Top riders by job count
  const riderJobMap = new Map<string, { name: string; count: number }>();
  for (const b of areaBookings) {
    const riderName = b.name;
    if (!riderName || riderName === "image" || riderName.length <= 1) continue;
    const key = riderName.toLowerCase();
    const existing = riderJobMap.get(key);
    if (existing) {
      existing.count++;
    } else {
      riderJobMap.set(key, { name: riderName, count: 1 });
    }
  }
  const topRiders: UIAreaRider[] = [...riderJobMap.values()]
    .sort((a, b) => b.count - a.count)
    .slice(0, 5)
    .map((r) => {
      const parts = r.name.split(" ");
      return {
        name: r.name,
        initials: parts.length >= 2
          ? `${parts[0][0]}${parts[1][0]}`.toUpperCase()
          : r.name.slice(0, 2).toUpperCase(),
        avatarColor: avatarColor(r.name),
        jobs: r.count,
      };
    });

  // Top customers by booking count
  const customerMap = new Map<string, { name: string; initials: string; count: number }>();
  for (const b of areaBookings) {
    const custName = fullName(b.firstName, b.lastName);
    if (custName === "Unknown") continue;
    const key = (b.phone || custName).toLowerCase();
    const existing = customerMap.get(key);
    if (existing) {
      existing.count++;
    } else {
      customerMap.set(key, {
        name: custName,
        initials: makeInitials(b.firstName, b.lastName),
        count: 1,
      });
    }
  }
  const topCustomers: UIAreaCustomer[] = [...customerMap.values()]
    .sort((a, b) => b.count - a.count)
    .slice(0, 5)
    .map((c) => ({
      name: c.name,
      initials: c.initials,
      avatarColor: avatarColor(c.name),
      bookings: c.count,
    }));

  const completedCount = areaBookings.filter((b) => mapBookingStatus(b.bookingStatus) === "completed").length;
  const cancelledCount = areaBookings.filter((b) => mapBookingStatus(b.bookingStatus) === "cancelled").length;
  const completionRate = areaBookings.length > 0
    ? `${Math.round((completedCount / areaBookings.length) * 100)}%`
    : "0%";

  return { recentBookings, topRiders, topCustomers, completionRate, cancelledCount };
}

function isNamedArea(area: string): boolean {
  if (!area || area === "—" || area.length < 3) return false;
  if (/^\d+$/.test(area)) return false;
  if (area.includes("+")) return false;
  return true;
}

export function computeAreaStats(
  bookingsByArea: Map<string, FsBooking[]>,
  customAreas: Record<string, { name: string; status: string; color: string }>
): UIArea[] {
  const now = Date.now();
  const ninetyDays = 90 * 24 * 60 * 60 * 1000;
  const areaMap = new Map<string, UIArea>();

  // 1. Add custom areas first (admin-created)
  for (const [id, data] of Object.entries(customAreas)) {
    const areaBookings = bookingsByArea.get(data.name) || [];
    const completedBookings = areaBookings.filter((b) => mapBookingStatus(b.bookingStatus) === "completed");
    const uniqueRiders = new Set(areaBookings.map((b) => b.riderBoy?.email || b.riderId).filter(Boolean));
    const uniqueCustomers = new Set(areaBookings.map((b) => b.phone).filter(Boolean));
    const revenue = completedBookings.reduce((sum, b) => sum + realAmount(b), 0);

    const hasRecentBooking = areaBookings.some((b) => {
      const ts = parseTimestamp(b.timeStamp);
      return ts && (now - ts.getTime()) < ninetyDays;
    });

    areaMap.set(data.name, {
      id,
      name: data.name,
      status: data.status === "active" || hasRecentBooking ? "active" : "inactive",
      riders: uniqueRiders.size,
      customers: uniqueCustomers.size,
      bookings: areaBookings.length,
      completed: completedBookings.length,
      revenue: formatPKR(revenue),
      color: data.color,
      isCustom: true,
      detail: buildAreaDetail(areaBookings),
    });
  }

  // 2. Auto-detect named areas from bookings not already covered by custom areas
  // Normalize by lowercase to merge "Main" and "main" etc.
  const normalizedKeys = new Set(
    [...areaMap.values()].map((a) => a.name.toLowerCase().replace(/\s+/g, " ").trim())
  );

  for (const [areaName, areaBookings] of bookingsByArea) {
    if (!isNamedArea(areaName)) continue;

    const normalizedName = areaName.toLowerCase().replace(/\s+/g, " ").trim();
    if (normalizedKeys.has(normalizedName)) continue;
    normalizedKeys.add(normalizedName);

    const completedBookings = areaBookings.filter((b) => mapBookingStatus(b.bookingStatus) === "completed");
    const uniqueRiders = new Set(areaBookings.map((b) => b.riderBoy?.email || b.riderId).filter(Boolean));
    const uniqueCustomers = new Set(areaBookings.map((b) => b.phone).filter(Boolean));
    const revenue = completedBookings.reduce((sum, b) => sum + realAmount(b), 0);

    const hasRecentBooking = areaBookings.some((b) => {
      const ts = parseTimestamp(b.timeStamp);
      return ts && (now - ts.getTime()) < ninetyDays;
    });

    areaMap.set(areaName, {
      id: `auto-${areaMap.size}-${normalizedName.replace(/\s+/g, "-")}`,
      name: areaName,
      status: hasRecentBooking ? "active" : "inactive",
      riders: uniqueRiders.size,
      customers: uniqueCustomers.size,
      bookings: areaBookings.length,
      completed: completedBookings.length,
      revenue: formatPKR(revenue),
      color: AREA_COLORS[areaMap.size % AREA_COLORS.length],
      isCustom: false,
      detail: buildAreaDetail(areaBookings),
    });
  }

  // Sort by bookings desc
  return [...areaMap.values()].sort((a, b) => b.bookings - a.bookings);
}

// ─── Analytics ──────────────────────────────────────────────

export interface AnalyticsData {
  stats: {
    totalRevenue: string;
    totalBookings: string;
    avgOrderValue: string;
    totalCustomers: string;
  };
  monthlyTrend: { month: string; bookings: number; value: number }[];
  serviceBreakdown: { service: string; count: number; percentage: number; color: string }[];
  topAreas: { name: string; bookings: number; revenue: string }[];
  metrics: {
    peakHour: string;
    peakDay: string;
    completionRate: string;
    cancellationRate: string;
    activeRiders: string;
    riderUtilization: string;
  };
}

const SERVICE_COLORS = [
  "bg-blue-500",
  "bg-emerald-500",
  "bg-purple-500",
  "bg-cyan-500",
  "bg-amber-500",
  "bg-rose-500",
];

const DAY_NAMES = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
const MONTH_NAMES = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];

export function computeAnalytics(
  bookings: FsBooking[],
  users: FsUser[],
  riders: FsRider[]
): AnalyticsData {
  // ── Stats ─────────────────────────────────────────
  const completedBookings = bookings.filter((b) => mapBookingStatus(b.bookingStatus) === "completed");
  const cancelledBookings = bookings.filter((b) => mapBookingStatus(b.bookingStatus) === "cancelled");

  const totalRevenue = completedBookings.reduce(
    (sum, b) => sum + realAmount(b), 0
  );
  const avgOrder = completedBookings.length > 0
    ? Math.round(totalRevenue / completedBookings.length)
    : 0;

  // ── Monthly Trend ─────────────────────────────────
  const monthMap = new Map<string, number>();
  for (const b of bookings) {
    const ts = parseTimestamp(b.timeStamp);
    if (!ts) continue;
    const key = `${ts.getFullYear()}-${String(ts.getMonth() + 1).padStart(2, "0")}`;
    monthMap.set(key, (monthMap.get(key) || 0) + 1);
  }

  const sortedMonths = [...monthMap.entries()].sort((a, b) => a[0].localeCompare(b[0]));
  const last7Months = sortedMonths.slice(-7);
  const maxMonthly = Math.max(...last7Months.map(([, v]) => v), 1);

  const monthlyTrend = last7Months.map(([key, count]) => {
    const [, m] = key.split("-");
    return {
      month: MONTH_NAMES[parseInt(m, 10) - 1],
      bookings: count,
      value: Math.round((count / maxMonthly) * 100),
    };
  });

  // ── Service Breakdown ─────────────────────────────
  const serviceCounts = new Map<string, number>();
  for (const b of bookings) {
    const service = (b.washType || "Other").trim();
    serviceCounts.set(service, (serviceCounts.get(service) || 0) + 1);
  }

  const sortedServices = [...serviceCounts.entries()].sort((a, b) => b[1] - a[1]);
  const topServices = sortedServices.slice(0, 5);
  const othersCount = sortedServices.slice(5).reduce((s, [, c]) => s + c, 0);
  if (othersCount > 0) topServices.push(["Others", othersCount]);

  const serviceBreakdown = topServices.map(([service, count], i) => ({
    service,
    count,
    percentage: Math.round((count / bookings.length) * 100),
    color: SERVICE_COLORS[i % SERVICE_COLORS.length],
  }));

  // ── Top Areas ─────────────────────────────────────
  const areaCounts = new Map<string, { bookings: number; revenue: number }>();
  for (const b of bookings) {
    const area = b.area as string | undefined;
    if (!area || !isNamedArea(area)) continue;
    const existing = areaCounts.get(area) || { bookings: 0, revenue: 0 };
    existing.bookings++;
    if (mapBookingStatus(b.bookingStatus) === "completed") {
      existing.revenue += realAmount(b);
    }
    areaCounts.set(area, existing);
  }

  const topAreas = [...areaCounts.entries()]
    .sort((a, b) => b[1].revenue - a[1].revenue)
    .slice(0, 5)
    .map(([name, data]) => ({
      name,
      bookings: data.bookings,
      revenue: formatPKR(data.revenue),
    }));

  // ── Key Metrics ───────────────────────────────────
  // Peak hour
  const hourCounts = new Map<number, number>();
  for (const b of bookings) {
    const ts = parseTimestamp(b.timeStamp) || parseTimestamp(b.chosenTime);
    if (!ts) continue;
    const hour = ts.getHours();
    hourCounts.set(hour, (hourCounts.get(hour) || 0) + 1);
  }
  let peakHourNum = 14; // default 2 PM
  let peakHourMax = 0;
  for (const [hour, count] of hourCounts) {
    if (count > peakHourMax) { peakHourMax = count; peakHourNum = hour; }
  }
  const fmtHour = (h: number) => {
    const suffix = h >= 12 ? "PM" : "AM";
    const hr = h % 12 || 12;
    return `${hr}:00 ${suffix}`;
  };
  const peakHour = `${fmtHour(peakHourNum)} - ${fmtHour(peakHourNum + 1)}`;

  // Peak day
  const dayCounts = new Map<number, number>();
  for (const b of bookings) {
    const ts = parseTimestamp(b.timeStamp);
    if (!ts) continue;
    const day = ts.getDay();
    dayCounts.set(day, (dayCounts.get(day) || 0) + 1);
  }
  let peakDayNum = 6;
  let peakDayMax = 0;
  for (const [day, count] of dayCounts) {
    if (count > peakDayMax) { peakDayMax = count; peakDayNum = day; }
  }

  // Completion & cancellation rates
  const completionRate = bookings.length > 0
    ? `${Math.round((completedBookings.length / bookings.length) * 100)}%`
    : "0%";
  const cancellationRate = bookings.length > 0
    ? `${Math.round((cancelledBookings.length / bookings.length) * 100)}%`
    : "0%";

  // Active riders
  const activeRiderCount = riders.filter((r) =>
    r.status === "free" || r.status === "busy" || r.status === "active" || r.status === "accepted"
  ).length;

  // Rider utilization
  const avgJobsPerRider = riders.length > 0
    ? Math.round(bookings.length / riders.length)
    : 0;

  return {
    stats: {
      totalRevenue: formatPKR(totalRevenue),
      totalBookings: bookings.length.toLocaleString(),
      avgOrderValue: formatPKR(avgOrder),
      totalCustomers: users.length.toLocaleString(),
    },
    monthlyTrend,
    serviceBreakdown,
    topAreas,
    metrics: {
      peakHour,
      peakDay: DAY_NAMES[peakDayNum],
      completionRate,
      cancellationRate,
      activeRiders: `${activeRiderCount} / ${riders.length}`,
      riderUtilization: `${avgJobsPerRider} jobs/rider`,
    },
  };
}
