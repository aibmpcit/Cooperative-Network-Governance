import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { createNotification } from "./notification.service";

export interface TrainingFilters {
  search?: string;
  status?: string;
  trainingTypeId?: number;
  page?: number;
  limit?: number;
}

export async function getTrainings(filters: TrainingFilters = {}) {
  const { search, status, trainingTypeId, page = 1, limit = 10 } = filters;
  const where: any = { deletedAt: null };

  if (search) {
    where.OR = [
      { topic: { contains: search } },
      { venue: { contains: search } },
      { organizer: { contains: search } },
    ];
  }
  if (status && status !== "all") where.status = status;
  if (trainingTypeId) where.trainingTypeId = trainingTypeId;

  const [trainings, total] = await Promise.all([
    prisma.training.findMany({
      where,
      include: {
        trainingType: true,
        attendees: { select: { officerId: true } },
        _count: { select: { attendees: true } },
      },
      orderBy: { trainingDate: "desc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.training.count({ where }),
  ]);

  return { trainings, total, page, totalPages: Math.ceil(total / limit) };
}

export async function getTrainingById(id: number) {
  return prisma.training.findUnique({
    where: { id },
    include: {
      trainingType: true,
      attendees: {
        include: { officer: true },
        orderBy: { attendedAt: "desc" },
      },
    },
  });
}

export async function createTraining(data: any) {
  const session = await auth();
  const training = await prisma.training.create({
    data: {
      topic: data.topic,
      description: data.description || null,
      venue: data.venue || null,
      trainingDate: data.trainingDate ? new Date(data.trainingDate) : null,
      trainingTypeId: data.trainingTypeId ? Number(data.trainingTypeId) : null,
      trainingMode: data.trainingMode || null,
      organizer: data.organizer || null,
      resourceSpeaker: data.resourceSpeaker || null,
      status: data.status || "UPCOMING",
      attendees: {
        create: (data.attendeeIds || []).map((id: number) => ({
          officerId: Number(id),
        })),
      },
    },
  });

  // Create notification
  await createNotification({
    title: "New Training Added",
    description: `A new training on "${training.topic}" has been scheduled.`,
    type: "INFO",
    link: `/dashboard/trainings`,
  });

  await prisma.auditLog.create({
    data: {
      userId: session?.user?.id ? Number(session.user.id) : null,
      actionType: "CREATE",
      module: "Trainings",
      description: `Created training: ${training.topic}`,
      newValues: JSON.stringify(training),
    },
  });

  return training;
}

export async function updateTraining(id: number, data: any) {
  const session = await auth();
  const old = await prisma.training.findUnique({ where: { id }, include: { attendees: true } });

  // Handle attendees sync
  if (data.attendeeIds) {
    const currentAttendeeIds = old?.attendees.map(a => a.officerId) || [];
    const newAttendeeIds = data.attendeeIds.map(Number);

    const toAdd = newAttendeeIds.filter(id => !currentAttendeeIds.includes(id));
    const toRemove = currentAttendeeIds.filter(id => !newAttendeeIds.includes(id));

    await prisma.$transaction([
      ...toRemove.map(officerId =>
        prisma.trainingAttendee.deleteMany({
          where: { trainingId: id, officerId },
        })
      ),
      ...toAdd.map(officerId =>
        prisma.trainingAttendee.create({
          data: { trainingId: id, officerId },
        })
      ),
    ]);
  }

  const training = await prisma.training.update({
    where: { id },
    data: {
      topic: data.topic,
      description: data.description || null,
      venue: data.venue || null,
      trainingDate: data.trainingDate ? new Date(data.trainingDate) : null,
      trainingTypeId: data.trainingTypeId ? Number(data.trainingTypeId) : null,
      trainingMode: data.trainingMode || null,
      organizer: data.organizer || null,
      resourceSpeaker: data.resourceSpeaker || null,
      status: data.status || "UPCOMING",
    },
  });

  const isStatusChange = old && old.status !== training.status;

  await prisma.auditLog.create({
    data: {
      userId: session?.user?.id ? Number(session.user.id) : null,
      actionType: isStatusChange ? "STATUS_CHANGE" : "UPDATE",
      module: "Trainings",
      description: isStatusChange 
        ? `Changed status of training "${training.topic}" to ${training.status}`
        : `Updated training: ${training.topic}`,
      oldValues: JSON.stringify(old),
      newValues: JSON.stringify(training),
    },
  });

  return training;
}

export async function softDeleteTraining(id: number) {
  const session = await auth();
  const training = await prisma.training.update({
    where: { id },
    data: { deletedAt: new Date(), deletedBy: session?.user?.id ? Number(session.user.id) : null },
  });

  await prisma.auditLog.create({
    data: {
      userId: session?.user?.id ? Number(session.user.id) : null,
      actionType: "DELETE",
      module: "Trainings",
      description: `Deleted training: ${training.topic}`,
    },
  });
  return training;
}

export async function restoreTraining(id: number) {
  const session = await auth();
  const training = await prisma.training.update({
    where: { id },
    data: { deletedAt: null, deletedBy: null, restoredAt: new Date(), restoredBy: session?.user?.id ? Number(session.user.id) : null },
  });

  await prisma.auditLog.create({
    data: {
      userId: session?.user?.id ? Number(session.user.id) : null,
      actionType: "RESTORE",
      module: "Trainings",
      description: `Restored training: ${training.topic}`,
    },
  });
  return training;
}

export async function addAttendee(trainingId: number, officerId: number) {
  const session = await auth();
  const attendee = await prisma.trainingAttendee.create({
    data: { trainingId, officerId },
  });

  await prisma.auditLog.create({
    data: {
      userId: session?.user?.id ? Number(session.user.id) : null,
      actionType: "CREATE",
      module: "Trainings",
      description: `Added attendee to training #${trainingId}`,
    },
  });
  return attendee;
}

export async function removeAttendee(id: number) {
  const session = await auth();
  await prisma.trainingAttendee.delete({ where: { id } });

  await prisma.auditLog.create({
    data: {
      userId: session?.user?.id ? Number(session.user.id) : null,
      actionType: "DELETE",
      module: "Trainings",
      description: `Removed attendee #${id}`,
    },
  });
}

export async function getDeletedTrainings() {
  return prisma.training.findMany({
    where: { deletedAt: { not: null } },
    include: { trainingType: true },
    orderBy: { deletedAt: "desc" },
  });
}

export async function hardDeleteTraining(id: number) {
  const session = await auth();
  const training = await prisma.training.delete({
    where: { id },
  });

  await prisma.auditLog.create({
    data: {
      userId: session?.user?.id ? Number(session.user.id) : null,
      actionType: "HARD_DELETE",
      module: "Trainings",
      description: `Permanently deleted training: ${training.topic}`,
    },
  });

  return training;
}
