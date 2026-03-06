import type { StatusType } from "./common";

export interface BookingRider {
  name: string;
  initials: string;
}

export interface BookingCustomer {
  name: string;
  phone: string;
  initials: string;
  avatarColor: string;
}

export interface Booking {
  id: string;
  customer: BookingCustomer;
  service: string;
  rider: BookingRider | null;
  area: string;
  scheduledDate: string;
  scheduledTime: string;
  amount: string;
  status: StatusType;
}

export interface BookingStats {
  totalToday: number;
  pending: number;
  inProgress: number;
  completed: number;
}
