"use server";

import { revalidatePath } from "next/cache";
import { createTraining, updateTraining, softDeleteTraining, restoreTraining, hardDeleteTraining, addAttendee, removeAttendee } from "@/services/training.service";

export async function createTrainingAction(formData: FormData) {
  try {
    await createTraining({
      topic: formData.get("topic"),
      description: formData.get("description"),
      venue: formData.get("venue"),
      trainingDate: formData.get("trainingDate"),
      trainingTypeId: formData.get("trainingTypeId"),
      trainingMode: formData.get("trainingMode"),
      organizer: formData.get("organizer"),
      resourceSpeaker: formData.get("resourceSpeaker"),
      status: formData.get("status") || "UPCOMING",
      attendeeIds: formData.getAll("attendeeIds"),
    });
    revalidatePath("/dashboard/trainings");
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function updateTrainingAction(id: number, formData: FormData) {
  try {
    await updateTraining(id, {
      topic: formData.get("topic"),
      description: formData.get("description"),
      venue: formData.get("venue"),
      trainingDate: formData.get("trainingDate"),
      trainingTypeId: formData.get("trainingTypeId"),
      trainingMode: formData.get("trainingMode"),
      organizer: formData.get("organizer"),
      resourceSpeaker: formData.get("resourceSpeaker"),
      status: formData.get("status"),
      attendeeIds: formData.getAll("attendeeIds"),
    });
    revalidatePath("/dashboard/trainings");
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function deleteTrainingAction(id: number) {
  try {
    await softDeleteTraining(id);
    revalidatePath("/dashboard/trainings");
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function restoreTrainingAction(id: number) {
  try {
    await restoreTraining(id);
    revalidatePath("/dashboard/trainings");
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function hardDeleteTrainingAction(id: number) {
  try {
    await hardDeleteTraining(id);
    revalidatePath("/dashboard/trainings");
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function addAttendeeAction(trainingId: number, officerId: number) {
  try {
    await addAttendee(trainingId, officerId);
    revalidatePath(`/dashboard/trainings/${trainingId}`);
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function removeAttendeeAction(id: number, trainingId: number) {
  try {
    await removeAttendee(id);
    revalidatePath(`/dashboard/trainings/${trainingId}`);
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}
