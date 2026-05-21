"use server";

import { markAsRead as markAsReadService, markAllAsRead as markAllAsReadService } from "@/services/notification.service";
import { revalidatePath } from "next/cache";
import { auth } from "@/lib/auth";

export async function markAsReadAction(id: number) {
  try {
    await markAsReadService(id);
    revalidatePath("/dashboard");
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function markAllAsReadAction() {
  const session = await auth();
  if (!session?.user?.id) return { success: false, error: "Unauthorized" };

  try {
    await markAllAsReadService(Number(session.user.id));
    revalidatePath("/dashboard");
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}
