"use server";

import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { revalidatePath } from "next/cache";

type RefTable = "position" | "committee" | "branch" | "trainingType";

const modelMap = {
  position: prisma.position,
  committee: prisma.committee,
  branch: prisma.branch,
  trainingType: prisma.trainingType,
} as const;

export async function createReferenceAction(table: RefTable, formData: FormData) {
  try {
    const session = await auth();
    const model = modelMap[table] as any;
    const name = formData.get("name") as string;
    const data: any = { name, status: "ACTIVE" };
    if (table === "committee") data.description = formData.get("description") || null;
    if (table === "branch") data.location = formData.get("location") || null;

    await model.create({ data });

    await prisma.auditLog.create({
      data: {
        userId: session?.user?.id ? Number(session.user.id) : null,
        actionType: "CREATE",
        module: "Reference Data",
        description: `Created ${table}: ${name}`,
      },
    });

    revalidatePath("/dashboard/reference-data");
    return { success: true };
  } catch (error: any) {
    if (error.code === "P2002") return { success: false, error: "Duplicate entry" };
    return { success: false, error: error.message };
  }
}

export async function updateReferenceAction(table: RefTable, id: number, formData: FormData) {
  try {
    const session = await auth();
    const model = modelMap[table] as any;
    const name = formData.get("name") as string;
    const data: any = { name };
    if (table === "committee") data.description = formData.get("description") || null;
    if (table === "branch") data.location = formData.get("location") || null;

    await model.update({ where: { id }, data });

    await prisma.auditLog.create({
      data: {
        userId: session?.user?.id ? Number(session.user.id) : null,
        actionType: "UPDATE",
        module: "Reference Data",
        description: `Updated ${table} #${id}: ${name}`,
      },
    });

    revalidatePath("/dashboard/reference-data");
    return { success: true };
  } catch (error: any) {
    if (error.code === "P2002") return { success: false, error: "Duplicate entry" };
    return { success: false, error: error.message };
  }
}

export async function toggleReferenceStatusAction(table: RefTable, id: number, newStatus: "ACTIVE" | "INACTIVE") {
  try {
    const session = await auth();
    const model = modelMap[table] as any;
    await model.update({ where: { id }, data: { status: newStatus } });

    await prisma.auditLog.create({
      data: {
        userId: session?.user?.id ? Number(session.user.id) : null,
        actionType: "STATUS_CHANGE",
        module: "Reference Data",
        description: `Changed ${table} #${id} status to ${newStatus}`,
      },
    });

    revalidatePath("/dashboard/reference-data");
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function deleteReferenceAction(table: RefTable, id: number) {
  try {
    const session = await auth();
    const model = modelMap[table] as any;
    
    const item = await model.findUnique({ where: { id } });
    if (!item) return { success: false, error: "Not found" };

    await model.delete({ where: { id } });

    await prisma.auditLog.create({
      data: {
        userId: session?.user?.id ? Number(session.user.id) : null,
        actionType: "DELETE",
        module: "Reference Data",
        description: `Deleted ${table} #${id}: ${item.name}`,
      },
    });

    revalidatePath("/dashboard/reference-data");
    return { success: true };
  } catch (error: any) {
    // Prisma error P2003: Foreign key constraint failed on the field
    if (error.code === "P2003") {
      return { success: false, error: "Cannot delete this item because it is currently in use." };
    }
    return { success: false, error: error.message };
  }
}
