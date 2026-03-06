"use server";

import { revalidatePath } from "next/cache";
import {
  firestoreAddWashPrice,
  firestoreUpdateWashPrice,
  firestoreDeleteWashPrice,
} from "@/lib/firestoreDb";

export async function addPriceItem(
  category: string,
  data: Record<string, unknown>
) {
  await firestoreAddWashPrice(category, data);
  revalidatePath("/prices");
}

export async function updatePriceItem(
  category: string,
  id: string,
  data: Record<string, unknown>
) {
  await firestoreUpdateWashPrice(category, id, data);
  revalidatePath("/prices");
}

export async function deletePriceItem(category: string, id: string) {
  await firestoreDeleteWashPrice(category, id);
  revalidatePath("/prices");
}
