"use server";

import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import bcrypt from "bcryptjs";
import { revalidatePath } from "next/cache";

export async function createUserAction(formData: FormData) {
  try {
    const session = await auth();
    const hashedPassword = await bcrypt.hash(formData.get("password") as string, 12);

    const user = await prisma.user.create({
      data: {
        fullName: formData.get("fullName") as string,
        username: formData.get("username") as string,
        email: formData.get("email") as string,
        passwordHash: hashedPassword,
        roleId: Number(formData.get("roleId")),
        status: (formData.get("status") as string) === "ACTIVE" ? "ACTIVE" : "INACTIVE",
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: session?.user?.id ? Number(session.user.id) : null,
        actionType: "CREATE",
        module: "Users",
        description: `Created user: ${user.username}`,
      },
    });

    revalidatePath("/dashboard/users");
    return { success: true };
  } catch (error: any) {
    console.error("Error creating user:", error);
    if (error.code === 'P2002' || error.message?.includes('Unique constraint')) {
      const target = error.meta?.target || error.message || '';
      if (target.includes('username')) return { success: false, error: "The username '"+formData.get("username")+"' is already taken. Please try another one." };
      if (target.includes('email')) return { success: false, error: "This email address is already registered to another user." };
    }
    return { success: false, error: "Could not create user. Please ensure all fields are unique and try again." };
  }
}

export async function updateUserAction(id: number, formData: FormData) {
  try {
    const session = await auth();
    const data: any = {
      fullName: formData.get("fullName") as string,
      username: formData.get("username") as string,
      email: formData.get("email") as string,
      roleId: Number(formData.get("roleId")),
      status: (formData.get("status") as string) === "ACTIVE" ? "ACTIVE" : "INACTIVE",
    };

    const newPassword = formData.get("password") as string;
    if (newPassword) {
      data.passwordHash = await bcrypt.hash(newPassword, 12);
    }

    const oldUser = await prisma.user.findUnique({ where: { id } });
    await prisma.user.update({ where: { id }, data });

    const isStatusChange = oldUser && oldUser.status !== data.status;

    await prisma.auditLog.create({
      data: {
        userId: session?.user?.id ? Number(session.user.id) : null,
        actionType: isStatusChange ? "STATUS_CHANGE" : "UPDATE",
        module: "Users",
        description: isStatusChange 
          ? `Changed status of user ${oldUser.username} to ${data.status}`
          : `Updated user #${id}`,
      },
    });

    revalidatePath("/dashboard/users");
    return { success: true };
  } catch (error: any) {
    console.error("Error updating user:", error);
    if (error.code === 'P2002' || error.message?.includes('Unique constraint')) {
      const target = error.meta?.target || error.message || '';
      if (target.includes('username')) return { success: false, error: "Username already exists." };
      if (target.includes('email')) return { success: false, error: "Email already exists." };
    }
    return { success: false, error: "Could not update user. Please check for duplicate information." };
  }
}

export async function softDeleteUserAction(id: number) {
  try {
    const session = await auth();
    const user = await prisma.user.update({
      where: { id },
      data: {
        deletedAt: new Date(),
        deletedBy: session?.user?.id ? Number(session.user.id) : null,
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: session?.user?.id ? Number(session.user.id) : null,
        actionType: "DELETE",
        module: "Users",
        description: `Soft deleted user #${id} (${user.username})`,
      },
    });

    revalidatePath("/dashboard/users");
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function restoreUserAction(id: number) {
  try {
    const session = await auth();
    const user = await prisma.user.update({
      where: { id },
      data: {
        deletedAt: null,
        deletedBy: null,
      },
    });

    await prisma.auditLog.create({
      data: {
        userId: session?.user?.id ? Number(session.user.id) : null,
        actionType: "RESTORE",
        module: "Users",
        description: `Restored user #${id} (${user.username})`,
      },
    });

    revalidatePath("/dashboard/users");
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function hardDeleteUserAction(id: number) {
  try {
    const session = await auth();
    const user = await prisma.user.delete({
      where: { id },
    });

    await prisma.auditLog.create({
      data: {
        userId: session?.user?.id ? Number(session.user.id) : null,
        actionType: "HARD_DELETE",
        module: "Users",
        description: `Permanently deleted user #${id} (${user.username})`,
      },
    });

    revalidatePath("/dashboard/users");
    return { success: true };
  } catch (error: any) {
    return { success: false, error: error.message };
  }
}

export async function getDeletedUsers() {
  return prisma.user.findMany({
    where: { deletedAt: { not: null } },
    include: { role: true },
    orderBy: { deletedAt: "desc" },
  });
}
