export type TrendDirection = "up" | "down";

export type ColorVariant =
  | "blue"
  | "emerald"
  | "cyan"
  | "purple"
  | "red"
  | "amber"
  | "gray";

export type StatusType = "completed" | "in-progress" | "pending" | "cancelled";

export interface BreadcrumbItem {
  label: string;
  href?: string;
}
