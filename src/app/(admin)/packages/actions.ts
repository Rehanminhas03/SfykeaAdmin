"use server";

import { revalidatePath } from "next/cache";
import {
  firestoreAddPackage,
  firestoreUpdatePackage,
  firestoreDeletePackage,
  type FsPackage,
} from "@/lib/firestoreDb";

export async function addPackage(data: Omit<FsPackage, "id">) {
  await firestoreAddPackage(data);
  revalidatePath("/packages");
}

export async function updatePackage(id: string, data: Partial<FsPackage>) {
  await firestoreUpdatePackage(id, data);
  revalidatePath("/packages");
}

export async function deletePackage(id: string, category?: string) {
  await firestoreDeletePackage(id, category);
  revalidatePath("/packages");
}

const DEFAULT_PACKAGES: Omit<FsPackage, "id">[] = [
  {
    name: "Basic Wash",
    price: 499,
    originalPrice: 699,
    duration: "Per Visit",
    status: "active",
    features: [
      "Exterior Hand Wash",
      "Wheel & Tire Cleaning",
      "Window Cleaning",
      "Quick Interior Wipe",
    ],
    description: "Essential wash for everyday clean",
    tag: "Most Popular",
  },
  {
    name: "Standard Package",
    price: 999,
    originalPrice: 1299,
    duration: "Monthly (4 Visits)",
    status: "active",
    features: [
      "Full Exterior Hand Wash",
      "Interior Vacuum",
      "Dashboard & Console Wipe",
      "Window & Mirror Cleaning",
      "Wheel & Tire Cleaning",
      "Air Freshener",
    ],
    description: "Complete monthly wash plan",
    tag: "Best Value",
  },
  {
    name: "Premium Package",
    price: 1799,
    originalPrice: 2499,
    duration: "Monthly (8 Visits)",
    status: "active",
    features: [
      "Full Exterior Hand Wash",
      "Deep Interior Vacuum",
      "Seat & Carpet Shampooing",
      "Dashboard & Leather Wipe",
      "Engine Bay Cleaning",
      "Tyre Dressing",
      "Wax Polish",
      "Air Freshener",
    ],
    description: "Deep clean with premium finish",
    tag: "Premium",
  },
  {
    name: "VIP Elite Package",
    price: 3499,
    originalPrice: 4999,
    duration: "Monthly (Unlimited)",
    status: "active",
    features: [
      "Unlimited Exterior Washes",
      "Full Interior Detailing",
      "Paint Correction Polish",
      "Ceramic Coating Touch-up",
      "Leather Conditioning",
      "Engine Bay Clean",
      "Odour Eliminator Treatment",
      "Priority Scheduling",
      "Dedicated Rider Assigned",
    ],
    description: "White-glove service, zero compromises",
    tag: "VIP",
  },
];

export async function seedDefaultPackages() {
  await Promise.all(DEFAULT_PACKAGES.map((pkg) => firestoreAddPackage(pkg)));
  revalidatePath("/packages");
}
