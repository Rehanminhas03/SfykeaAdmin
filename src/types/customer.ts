export type CustomerStatus = "active" | "inactive";

export interface MembershipTier {
  label: string;
  bg: string;
  text: string;
}

export interface CustomerEntry {
  id: string;
  name: string;
  initials: string;
  avatarColor: string;
  membershipTier: string;
  membershipBg: string;
  membershipText: string;
  email: string;
  phone: string;
  location: string;
  bookings: number;
  totalSpent: string;
  lastBookingDate: string;
  lastBookingRelative: string;
  status: CustomerStatus;
}

export interface CustomerStats {
  totalCustomers: string;
  newThisMonth: string;
  premiumMembers: string;
  repeatRate: string;
}
