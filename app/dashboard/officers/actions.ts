"use server";

import { revalidatePath } from "next/cache";
import {
  createOfficer,
  updateOfficer,
  softDeleteOfficer,
  restoreOfficer,
  hardDeleteOfficer,
} from "@/services/officer.service";

export async function createOfficerAction(formData: FormData) {
  const data = {
    idNo: formData.get("idNo") as string,
    lastName: formData.get("lastName") as string,
    firstName: formData.get("firstName") as string,
    middleName: formData.get("middleName") as string,
    contactNo: formData.get("contactNo") as string,
    dateOfBirth: formData.get("dateOfBirth") as string,
    civilStatus: formData.get("civilStatus") as string,
    address: formData.get("address") as string,
    spouse: formData.get("spouse") as string,
    status: formData.get("status") as string || "ACTIVE",
    inactiveReason: formData.get("inactiveReason") as string,
    inactiveDate: formData.get("inactiveDate") as string,
    positionId: formData.get("positionId") as string,
    role: formData.get("role") as string,
    committeeId: formData.get("committeeId") as string,
    branchId: formData.get("branchId") as string,
    termStart: formData.get("termStart") as string,
    termEnd: formData.get("termEnd") as string,
  };

  try {
    await createOfficer(data);
    revalidatePath("/dashboard/officers");
    revalidatePath("/dashboard");
    return { success: true };
  } catch (error: any) {
    console.error("Error creating officer:", error);
    if (error.code === 'P2002' || error.message?.includes('Unique constraint')) {
      return { success: false, error: "The ID Number '" + formData.get("idNo") + "' is already assigned to another officer. Please verify the ID." };
    }
    return { success: false, error: "Could not save officer information. Please check all fields and try again." };
  }
}

export async function updateOfficerAction(id: number, formData: FormData) {
  const data = {
    idNo: formData.get("idNo") as string,
    lastName: formData.get("lastName") as string,
    firstName: formData.get("firstName") as string,
    middleName: formData.get("middleName") as string,
    contactNo: formData.get("contactNo") as string,
    dateOfBirth: formData.get("dateOfBirth") as string,
    civilStatus: formData.get("civilStatus") as string,
    address: formData.get("address") as string,
    spouse: formData.get("spouse") as string,
    status: formData.get("status") as string || "ACTIVE",
    inactiveReason: formData.get("inactiveReason") as string,
    inactiveDate: formData.get("inactiveDate") as string,
    termEnd: formData.get("termEnd") as string,
    role: formData.get("role") as string,
  };

  try {
    await updateOfficer(id, data);
    revalidatePath("/dashboard/officers");
    revalidatePath(`/dashboard/officers/${id}`);
    revalidatePath("/dashboard");
    return { success: true };
  } catch (error: any) {
    console.error("Error updating officer:", error);
    if (error.code === 'P2002' || error.message?.includes('Unique constraint')) {
      return { success: false, error: "ID Number already exists." };
    }
    return { success: false, error: "Could not update officer information." };
  }
}

export async function deleteOfficerAction(id: number) {
  try {
    await softDeleteOfficer(id);
    revalidatePath("/dashboard/officers");
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function restoreOfficerAction(id: number) {
  try {
    await restoreOfficer(id);
    revalidatePath("/dashboard/officers");
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function hardDeleteOfficerAction(id: number) {
  try {
    await hardDeleteOfficer(id);
    revalidatePath("/dashboard/officers");
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}
