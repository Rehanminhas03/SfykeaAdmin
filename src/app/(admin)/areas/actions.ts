"use server";

import { addArea, deleteArea, updateArea, getCustomAreas } from "@/lib/db";
import { revalidatePath } from "next/cache";

export async function createAreaAction(data: {
  name: string;
  status: string;
  color: string;
}) {
  try {
    if (!data.name?.trim()) {
      return { success: false, error: "Area name is required" };
    }

    const id = data.name.trim().toLowerCase().replace(/\s+/g, "-");

    // Check for duplicate name in custom areas
    const existing = getCustomAreas();
    const nameExists = Object.values(existing).some(
      (a) => a.name.toLowerCase() === data.name.trim().toLowerCase()
    );
    if (nameExists) {
      return { success: false, error: "An area with this name already exists" };
    }

    const added = addArea(id, {
      name: data.name.trim(),
      status: data.status || "active",
      color: data.color,
    });

    if (!added) {
      return { success: false, error: "Failed to create area" };
    }

    revalidatePath("/areas");
    return { success: true, message: "Area created successfully" };
  } catch (error) {
    console.error("Create area error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to create area",
    };
  }
}

export async function deleteAreaAction(areaId: string) {
  try {
    const deleted = deleteArea(areaId);
    if (!deleted) {
      return { success: false, error: "Area not found or cannot be deleted" };
    }

    revalidatePath("/areas");
    return { success: true, message: "Area deleted successfully" };
  } catch (error) {
    console.error("Delete area error:", error);
    return {
      success: false,
      error: error instanceof Error ? error.message : "Failed to delete area",
    };
  }
}

export async function updateAreaStatusAction(
  areaId: string,
  newStatus: string
) {
  try {
    if (!["active", "inactive"].includes(newStatus)) {
      return { success: false, error: "Invalid status value" };
    }

    const updated = updateArea(areaId, { status: newStatus });
    if (!updated) {
      return {
        success: false,
        error: "Area not found. Only admin-created areas can be updated.",
      };
    }

    revalidatePath("/areas");
    return { success: true, message: `Area status updated to ${newStatus}` };
  } catch (error) {
    console.error("Update area status error:", error);
    return {
      success: false,
      error:
        error instanceof Error
          ? error.message
          : "Failed to update area status",
    };
  }
}
