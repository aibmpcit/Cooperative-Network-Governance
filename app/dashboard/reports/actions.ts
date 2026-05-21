"use server";

import { getOfficerHistory, getOfficers } from "@/services/officer.service";
import { getTrainings, getTrainingById } from "@/services/training.service";
import { prisma } from "@/lib/prisma";

/**
 * Fetch data for "Historical Officers" report
 */
export async function getHistoricalOfficersReport() {
  const history = await getOfficerHistory({});
  return history.map(item => ({
    name: `${item.officer.lastName}, ${item.officer.firstName}`,
    position: item.position?.name || 'N/A',
    committee: item.committee?.name || 'N/A',
    branch: item.branch?.name || 'N/A',
    termStart: item.termStart ? new Date(item.termStart).toLocaleDateString() : 'N/A',
    termEnd: item.termEnd ? new Date(item.termEnd).toLocaleDateString() : 'N/A',
    status: item.isCurrent ? 'Current' : 'Previous',
  }));
}

/**
 * Fetch data for "Committee History" report
 */
export async function getCommitteeHistoryReport(committeeId?: number) {
  const history = await getOfficerHistory({ committeeId });
  return history.map(item => ({
    committee: item.committee?.name || 'N/A',
    name: `${item.officer.lastName}, ${item.officer.firstName}`,
    position: item.position?.name || 'N/A',
    term: `${item.termStart ? new Date(item.termStart).getFullYear() : '?'}-${item.termEnd ? new Date(item.termEnd).getFullYear() : '?'}`,
    role: item.role || 'N/A',
  }));
}

/**
 * Fetch data for "Active vs Inactive Officers" report
 */
export async function getOfficerStatusReport() {
  const officers = await prisma.officer.findMany({
    where: { deletedAt: null },
    include: {
      terms: {
        where: { isCurrent: true },
        include: { position: true, committee: true }
      }
    }
  });

  return officers.map(o => ({
    name: `${o.lastName}, ${o.firstName}`,
    status: o.status,
    position: o.terms[0]?.position?.name || 'N/A',
    committee: o.terms[0]?.committee?.name || 'N/A',
    inactiveReason: o.inactiveReason || 'N/A',
    inactiveDate: o.inactiveDate ? new Date(o.inactiveDate).toLocaleDateString() : 'N/A',
  }));
}

/**
 * Fetch data for "Training Attendance Summary" report
 */
export async function getTrainingAttendanceReport() {
  const trainings = await prisma.training.findMany({
    where: { deletedAt: null },
    include: {
      trainingType: true,
      attendees: {
        include: { officer: true }
      }
    },
    orderBy: { trainingDate: 'desc' }
  });

  const reportData: any[] = [];

  trainings.forEach(t => {
    if (t.attendees.length === 0) {
      reportData.push({
        topic: t.topic,
        type: t.trainingType?.name || 'N/A',
        date: t.trainingDate ? new Date(t.trainingDate).toLocaleDateString() : 'N/A',
        attendee: 'No Attendees',
        status: t.status
      });
    } else {
      t.attendees.forEach(a => {
        reportData.push({
          topic: t.topic,
          type: t.trainingType?.name || 'N/A',
          date: t.trainingDate ? new Date(t.trainingDate).toLocaleDateString() : 'N/A',
          attendee: `${a.officer.lastName}, ${a.officer.firstName}`,
          status: t.status
        });
      });
    }
  });

  return reportData;
}
