"use server";

import { revalidatePath } from "next/cache";
import {
  firestoreAddBanner,
  firestoreUpdateBanner,
  firestoreDeleteBanner,
  type FsBanner,
} from "@/lib/firestoreDb";

export async function addBanner(data: Omit<FsBanner, "id">) {
  await firestoreAddBanner(data);
  revalidatePath("/banners");
}

export async function updateBanner(id: string, data: Partial<FsBanner>) {
  await firestoreUpdateBanner(id, data);
  revalidatePath("/banners");
}

export async function deleteBanner(id: string) {
  await firestoreDeleteBanner(id);
  revalidatePath("/banners");
}
