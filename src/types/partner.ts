export type PartnerStatus = "active" | "pending" | "suspended" | "approved" | "rejected";

export interface Partner {
  id: string;
  name: string;
  contactPerson: string;
  areas: string[];
  riderCount: number;
  bookingCount: number;
  revenue: string;
  commission: string;
  status: PartnerStatus;
  initials: string;
  avatarColor: string;
  /** Only present for partners from shared-db (registered via partner panel) */
  isSharedPartner?: boolean;
  email?: string;
  phone?: string;
  cnic?: string;
  businessAddress?: string;
  appliedAt?: string;
  rejectionReason?: string;
  imageUrl?: string;
  cnicFrontUrl?: string;
  cnicBackUrl?: string;
  phoneVerified?: boolean;
}

export interface PartnerStats {
  totalPartners: number;
  active: number;
  totalRiders: number;
  coveredAreas: number;
  pendingApproval?: number;
}
