"use server";

import { revalidatePath } from "next/cache";
import {
  firestoreAddPromo,
  firestoreUpdatePromo,
  firestoreDeletePromo,
  type FsPromo,
} from "@/lib/firestoreDb";

export async function addPromo(data: Omit<FsPromo, "id">) {
  await firestoreAddPromo(data);
  revalidatePath("/promos");
}

export async function updatePromo(id: string, data: Partial<FsPromo>) {
  await firestoreUpdatePromo(id, data);
  revalidatePath("/promos");
}

export async function deletePromo(id: string, promoCategory?: string) {
  await firestoreDeletePromo(id, promoCategory);
  revalidatePath("/promos");
}
