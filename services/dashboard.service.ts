import { prisma } from "@/lib/prisma";

export async function getDashboardStats() {
  const [
    totalOfficers,
    activeOfficers,
    inactiveOfficers,
    upcomingTrainings,
    completedTrainings,
    officersPerCommittee,
    officersPerPosition,
    recentAuditLogs,
  ] = await Promise.all([
    prisma.officer.count({ where: { deletedAt: null } }),
    prisma.officer.count({ where: { status: "ACTIVE", deletedAt: null } }),
    prisma.officer.count({ where: { status: "INACTIVE", deletedAt: null } }),
    prisma.training.count({ where: { status: "UPCOMING", deletedAt: null } }),
    prisma.training.count({ where: { status: "COMPLETED", deletedAt: null } }),
    prisma.officerTerm.groupBy({
      by: ["committeeId"],
      _count: { id: true },
      where: { isCurrent: true, committee: { isNot: null } },
    }).then(async (groups) => {
      const committees = await prisma.committee.findMany();
      return groups.map((g) => ({
        name: committees.find((c) => c.id === g.committeeId)?.name || "Unknown",
        count: g._count.id,
      }));
    }),
    prisma.officerTerm.findMany({
      where: { isCurrent: true, position: { isNot: null } },
      include: { position: true },
    }).then((terms) => {
      const counts: Record<string, number> = {};
      terms.forEach(t => {
        const name = t.role || t.position?.name || "Unknown";
        counts[name] = (counts[name] || 0) + 1;
      });
      return Object.entries(counts).map(([name, count]) => ({ name, count }))
        .sort((a, b) => b.count - a.count); // sort by count descending
    }),
    prisma.auditLog.findMany({
      take: 10,
      orderBy: { createdAt: "desc" },
      include: { user: { select: { fullName: true, username: true } } },
    }),
  ]);

  return {
    totalOfficers,
    activeOfficers,
    inactiveOfficers,
    upcomingTrainings,
    completedTrainings,
    officersPerCommittee,
    officersPerPosition,
    recentAuditLogs,
  };
}

export async function getTrainingDashboardStats() {
  const [
    upcomingTrainings,
    completedTrainings,
    cancelledTrainings,
    totalAttendees,
    recentTrainings,
  ] = await Promise.all([
    prisma.training.count({ where: { status: "UPCOMING", deletedAt: null } }),
    prisma.training.count({ where: { status: "COMPLETED", deletedAt: null } }),
    prisma.training.count({ where: { status: "CANCELLED", deletedAt: null } }),
    prisma.trainingAttendee.count(),
    prisma.training.findMany({
      take: 5,
      orderBy: { trainingDate: "desc" },
      where: { deletedAt: null },
      include: {
        trainingType: true,
        _count: { select: { attendees: true } },
      },
    }),
  ]);

  return {
    upcomingTrainings,
    completedTrainings,
    cancelledTrainings,
    totalAttendees,
    recentTrainings,
  };
}
