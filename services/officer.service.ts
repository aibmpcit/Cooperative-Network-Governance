// Force HMR reload
import { prisma } from "@/lib/prisma";
import { auth } from "@/lib/auth";
import { createNotification } from "./notification.service";

export interface OfficerFilters {
  search?: string;
  status?: string;
  positionId?: number;
  committeeId?: number;
  branchId?: number;
  page?: number;
  limit?: number;
}

export async function getOfficers(filters: OfficerFilters = {}) {
  const { search, status, positionId, committeeId, branchId, page = 1, limit = 10 } = filters;

  const where: any = { deletedAt: null };

  if (search) {
    where.OR = [
      { firstName: { contains: search } },
      { lastName: { contains: search } },
      { middleName: { contains: search } },
    ];
  }

  if (status && status !== "all") {
    where.status = status;
  }

  // Filter by current term relationships
  if (positionId || committeeId || branchId) {
    where.terms = {
      some: {
        isCurrent: true,
        ...(positionId ? { positionId } : {}),
        ...(committeeId ? { committeeId } : {}),
        ...(branchId ? { branchId } : {}),
      },
    };
  }

  const [officers, total] = await Promise.all([
    prisma.officer.findMany({
      where,
      include: {
        terms: {
          where: { isCurrent: true },
          include: {
            position: true,
            committee: true,
            branch: true,
          },
          take: 1,
        },
        _count: { select: { dependents: true, trainingAttendance: true } },
      },
      orderBy: { lastName: "asc" },
      skip: (page - 1) * limit,
      take: limit,
    }),
    prisma.officer.count({ where }),
  ]);

  return {
    officers,
    total,
    page,
    totalPages: Math.ceil(total / limit),
  };
}

export async function getOfficerById(id: number) {
  return prisma.officer.findUnique({
    where: { id },
    include: {
      terms: {
        include: {
          position: true,
          committee: true,
          branch: true,
        },
        orderBy: { termStart: "desc" },
      },
      dependents: true,
      education: true,
      trainingAttendance: {
        include: {
          training: {
            include: { trainingType: true },
          },
        },
        orderBy: { attendedAt: "desc" },
      },
    },
  });
}

export async function createOfficer(data: any) {
  const session = await auth();
  const officer = await prisma.officer.create({
    data: {
      idNo: data.idNo || null,
      lastName: data.lastName,
      firstName: data.firstName,
      middleName: data.middleName || null,
      contactNo: data.contactNo || null,
      dateOfBirth: data.dateOfBirth ? new Date(data.dateOfBirth) : null,
      civilStatus: data.civilStatus || null,
      address: data.address || null,
      spouse: data.spouse || null,
      status: data.status || "ACTIVE",
      inactiveReason: data.inactiveReason || null,
      inactiveDate: data.inactiveDate ? new Date(data.inactiveDate) : null,
    },
  });

  // Create initial term if position/committee data provided
  if (data.positionId || data.committeeId || data.branchId) {
    await prisma.officerTerm.create({
      data: {
        officerId: officer.id,
        positionId: data.positionId ? Number(data.positionId) : null,
        committeeId: data.committeeId ? Number(data.committeeId) : null,
        branchId: data.branchId ? Number(data.branchId) : null,
        unit: data.unit || null,
        role: data.role || null,
        termStart: data.termStart ? new Date(data.termStart) : null,
        termEnd: data.termEnd ? new Date(data.termEnd) : null,
        isCurrent: true,
      },
    });
  }

  // Create dependents
  if (data.dependents && data.dependents.length > 0) {
    await prisma.dependent.createMany({
      data: data.dependents.map((d: any) => ({
        officerId: officer.id,
        name: d.name,
        relationship: d.relationship,
      })),
    });
  }

  // Create education records
  if (data.education && data.education.length > 0) {
    await prisma.officerEducation.createMany({
      data: data.education.map((e: any) => ({
        officerId: officer.id,
        attainment: e.attainment,
        institution: e.institution || null,
        yearGraduated: e.yearGraduated ? Number(e.yearGraduated) : null,
      })),
    });
  }

  // Create notification and audit log (non-critical side effects)
  try {
    await createNotification({
      title: "New Officer Registered",
      description: `${officer.firstName} ${officer.lastName} has been added to the system.`,
      type: "SUCCESS",
      link: `/dashboard/officers/${officer.id}`,
    });

    await prisma.auditLog.create({
      data: {
        userId: session?.user?.id ? Number(session.user.id) : null,
        actionType: "CREATE",
        module: "Officers",
        description: `Created officer: ${officer.firstName} ${officer.lastName}`,
        newValues: JSON.stringify(officer),
      },
    });
  } catch (err) {
    console.error("Failed to create notification or audit log:", err);
  }

  return officer;
}

export async function updateOfficer(id: number, data: any) {
  const session = await auth();
  const oldOfficer = await prisma.officer.findUnique({ where: { id } });

  const officer = await prisma.officer.update({
    where: { id },
    data: {
      idNo: data.idNo || null,
      lastName: data.lastName,
      firstName: data.firstName,
      middleName: data.middleName || null,
      contactNo: data.contactNo || null,
      dateOfBirth: data.dateOfBirth ? new Date(data.dateOfBirth) : null,
      civilStatus: data.civilStatus || null,
      address: data.address || null,
      spouse: data.spouse || null,
      status: data.status || "ACTIVE",
      inactiveReason: data.inactiveReason || null,
      inactiveDate: data.inactiveDate ? new Date(data.inactiveDate) : null,
    },
  });

  // Update current term's end date and role if provided
  if (data.termEnd !== undefined || data.role !== undefined) {
    const currentTerm = await prisma.officerTerm.findFirst({
      where: { officerId: id, isCurrent: true },
      orderBy: { termStart: 'desc' }
    });

    if (currentTerm) {
      await prisma.officerTerm.update({
        where: { id: currentTerm.id },
        data: { 
          ...(data.termEnd !== undefined ? { termEnd: data.termEnd ? new Date(data.termEnd) : null } : {}),
          ...(data.role !== undefined ? { role: data.role ? data.role : null } : {})
        }
      });
    }
  }


  const isStatusChange = oldOfficer && oldOfficer.status !== data.status;

  // Audit log
  await prisma.auditLog.create({
    data: {
      userId: session?.user?.id ? Number(session.user.id) : null,
      actionType: isStatusChange ? "STATUS_CHANGE" : "UPDATE",
      module: "Officers",
      description: isStatusChange 
        ? `Changed status of officer ${officer.firstName} ${officer.lastName} to ${data.status}`
        : `Updated officer: ${officer.firstName} ${officer.lastName}`,
      oldValues: JSON.stringify(oldOfficer),
      newValues: JSON.stringify(officer),
    },
  });

  return officer;
}

export async function softDeleteOfficer(id: number) {
  const session = await auth();
  const officer = await prisma.officer.update({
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
      module: "Officers",
      description: `Soft deleted officer: ${officer.firstName} ${officer.lastName}`,
    },
  });

  return officer;
}

export async function restoreOfficer(id: number) {
  const session = await auth();
  const officer = await prisma.officer.update({
    where: { id },
    data: {
      deletedAt: null,
      deletedBy: null,
      restoredAt: new Date(),
      restoredBy: session?.user?.id ? Number(session.user.id) : null,
    },
  });

  await prisma.auditLog.create({
    data: {
      userId: session?.user?.id ? Number(session.user.id) : null,
      actionType: "RESTORE",
      module: "Officers",
      description: `Restored officer: ${officer.firstName} ${officer.lastName}`,
    },
  });

  return officer;
}

export async function getOfficerHistory(filters: {
  committeeId?: number;
  positionId?: number;
  branchId?: number;
}) {
  return prisma.officerTerm.findMany({
    where: {
      ...(filters.committeeId ? { committeeId: filters.committeeId } : {}),
      ...(filters.positionId ? { positionId: filters.positionId } : {}),
      ...(filters.branchId ? { branchId: filters.branchId } : {}),
    },
    include: {
      officer: true,
      position: true,
      committee: true,
      branch: true,
    },
    orderBy: { termStart: "desc" },
  });
}

export async function getDeletedOfficers() {
  return prisma.officer.findMany({
    where: { deletedAt: { not: null } },
    include: {
      terms: {
        where: { isCurrent: true },
        include: { position: true, committee: true },
      },
    },
    orderBy: { deletedAt: "desc" },
  });
}

export async function hardDeleteOfficer(id: number) {
  const session = await auth();
  const officer = await prisma.officer.delete({
    where: { id },
  });

  await prisma.auditLog.create({
    data: {
      userId: session?.user?.id ? Number(session.user.id) : null,
      actionType: "HARD_DELETE",
      module: "Officers",
      description: `Permanently deleted officer: ${officer.firstName} ${officer.lastName}`,
    },
  });

  return officer;
}
