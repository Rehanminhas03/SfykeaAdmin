import type { ColorVariant } from "./common";

export interface ActivityEntry {
  id: string;
  icon: string;
  color: ColorVariant;
  description: string;
  meta: string;
  location?: string;
}
