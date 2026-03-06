export interface Service {
  id: string;
  name: string;
  category: string;
  categoryColor: string;
  description: string;
  status: "active" | "inactive";
  basePrice: number;
  duration: string;
  features: string[];
  popularity: number;
  bookings: number;
  icon: string;
  iconBg: string;
}

export interface ServiceStats {
  totalServices: number;
  active: number;
  avgPrice: string;
  totalBookings: string;
}
