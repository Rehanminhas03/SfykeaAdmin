/** Shared types between admin and partner apps */

export type PartnerApprovalStatus = "pending" | "approved" | "rejected";

export interface SharedPartner {
  id: string;
  firebaseUid: string;
  email: string;
  businessName: string;
  contactPerson: string;
  phone: string;
  cnic: string;
  businessAddress: string;
  areas: string[];
  vehicleCount: number;
  experienceYears: number;
  commissionRate: string;
  status: PartnerApprovalStatus;
  rejectionReason: string;
  appliedAt: string;
  reviewedAt: string;
  reviewedBy: string;
  avatarColor: string;
  initials: string;
}

export type RiderApprovalStatus = "pending" | "approved" | "rejected";

export interface SharedPartnerRider {
  id: string;
  partnerId: string;
  name: string;
  email: string;
  phone: string;
  cnic: string;
  vehicleType: string;
  vehiclePlate: string;
  areas: string[];
  status: RiderApprovalStatus;
  rejectionReason: string;
  submittedAt: string;
  reviewedAt: string;
  reviewedBy: string;
  cnicFrontUrl?: string;
  cnicBackUrl?: string;
  bikeImageUrl?: string;
  appPassword?: string;
  phoneVerified?: boolean;
}
