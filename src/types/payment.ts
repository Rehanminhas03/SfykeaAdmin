import type { StatusType } from "./common";

export interface PaymentTransaction {
  id: string;
  customer: {
    name: string;
    initials: string;
    avatarColor: string;
  };
  service: string;
  amount: string;
  method: string;
  methodIcon: string;
  date: string;
  status: StatusType;
}

export interface PaymentMethod {
  name: string;
  subtitle: string;
  icon: string;
  iconBg: string;
  iconColor: string;
  percentage: number;
  amount: string;
}

export interface RevenueBar {
  day: string;
  height: number;
  isActive?: boolean;
}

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
