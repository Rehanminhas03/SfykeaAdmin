export type RiderStatus = "online" | "offline" | "busy" | "suspended";

export interface RiderVehicle {
  type: string;
  plate: string;
}

export interface Rider {
  id: string;
  name: string;
  phone: string;
  initials: string;
  avatarColor: string;
  statusDotColor: string;
  partner: string;
  areas: string[];
  vehicle: RiderVehicle;
  rating: number;
  jobs: number;
  status: RiderStatus;
}

export interface RiderStats {
  totalRiders: number;
  onlineNow: number;
  avgRating: number;
  totalJobs: string;
}
