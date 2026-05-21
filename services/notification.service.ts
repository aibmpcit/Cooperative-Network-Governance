// Force HMR reload for new Prisma Client
import { prisma } from "@/lib/prisma";

export async function getNotifications(userId: number, roleName: string) {
  const orConditions: any[] = [
    { AND: [{ userId: null }, { roleId: null }] } // Global
  ];

  if (userId) orConditions.push({ userId });

  if (roleName) {
    const role = await prisma.role.findUnique({ where: { name: roleName } });
    if (role) {
      orConditions.push({ roleId: role.id });
    }
  }

  return prisma.notification.findMany({
    where: {
      OR: orConditions
    },
    orderBy: { createdAt: "desc" },
    take: 20,
  });
}

export async function createNotification(data: {
  title: string;
  description: string;
  type?: string;
  userId?: number;
  roleId?: number;
  link?: string;
}) {
  return prisma.notification.create({
    data: {
      title: data.title,
      description: data.description,
      type: data.type || "INFO",
      userId: data.userId || null,
      roleId: data.roleId || null,
      link: data.link || null,
    },
  });
}

export async function markAsRead(id: number) {
  return prisma.notification.update({
    where: { id },
    data: { isRead: true },
  });
}

export async function markAllAsRead(userId: number) {
  return prisma.notification.updateMany({
    where: { userId, isRead: false },
    data: { isRead: true },
  });
}
