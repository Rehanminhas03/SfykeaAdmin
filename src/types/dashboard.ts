import type { TrendDirection, ColorVariant } from "./common";

export interface StatCardData {
  id: string;
  label: string;
  value: string;
  trend: {
    direction: TrendDirection;
    percentage: string;
  };
  progress: number;
  icon: string;
  color: ColorVariant;
}

export interface RevenueDataPoint {
  date: string;
  value: number;
}

export interface RevenueChartData {
  points: RevenueDataPoint[];
  total: string;
  trend: {
    direction: TrendDirection;
    percentage: string;
  };
  period: "daily" | "weekly" | "monthly";
}

export interface BookingStatusSegment {
  label: string;
  value: number;
  color: string;
}

export interface BookingStatusData {
  total: string;
  label: string;
  segments: BookingStatusSegment[];
}
