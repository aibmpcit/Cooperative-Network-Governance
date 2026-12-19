import "server-only";
import { addDays, format, subDays } from "date-fns";
import type { Prisma } from "@prisma/client";
import { can } from "../permissions";
import { prisma } from "../prisma";
import { AUDIT_ACTIONS, AUDIT_MODULES, type AppNotification, type Attendee, type AuditAction, type AuditLog, type DB, type Officer, type RefItem, type RefTable, type Training, type User } from "../types";
import { fmtDate, fullName } from "../utils";
import { fileUrl } from "./files";
import { refModel } from "./refs";
import { officerWhere, paging, sortBy, termWhere, trainingWhere, type Params } from "./where";
import type { Ctx } from "./session";

// Every page gets its records from here. Each loader returns only the fields that page
// shows, so personal details never reach a browser whose role may not see them.

const DATE_ONLY = new Set(["dateOfBirth", "membershipDate", "endOfTerm", "termStart", "termEnd", "effectiveDate", "startDate", "endDate"]);

/** Dates become the strings described in lib/types.ts. */
function ser<T>(row: object): T {
  return Object.fromEntries(
    Object.entries(row).map(([k, v]) => [k, v instanceof Date ? (DATE_ONLY.has(k) ? v.toISOString().slice(0, 10) : v.toISOString()) : v]),
  ) as T;
}
const sers = <T>(rows: object[]) => rows.map((r) => ser<T>(r));
const on = (days: number) => new Date(format(addDays(new Date(), days), "yyyy-MM-dd"));

const BLANK_OFFICER: Omit<Officer, "id" | "officerNo" | "lastName" | "firstName"> = {
  middleName: "", suffix: "", dateOfBirth: null, sex: "Female", civilStatusId: null, contactNumber: "", email: "", address: "", photo: null,
  spouseName: "", occupation: "", employer: "", membershipDate: null, status: "ACTIVE", endOfTerm: null, inactiveReason: "",
  deletedAt: null, deletedBy: null, restoredAt: null, restoredBy: null, createdAt: "", updatedAt: "",
};
const NAME = { id: true, officerNo: true, lastName: true, firstName: true, middleName: true, suffix: true, status: true } as const satisfies Prisma.OfficerSelect;
const LISTED = { ...NAME, photo: true } as const satisfies Prisma.OfficerSelect;

function officer(row: object & { photo?: string | null }): Officer {
  return { ...BLANK_OFFICER, ...ser<Officer>(row), photo: row.photo ? fileUrl("photos", row.photo) : null };
}

const USER = { id: true, fullName: true, username: true, email: true, roleId: true, status: true, lastLoginAt: true, createdAt: true, updatedAt: true, deletedAt: true, deletedBy: true, restoredAt: true, restoredBy: true } as const satisfies Prisma.UserSelect;

type AttendeeRow = Prisma.TrainingAttendeeGetPayload<object>;
function attendee({ certificateFile, certificateSize, certificateType, ...a }: AttendeeRow, canOpen: boolean): Attendee {
  const certificate = certificateFile ? { url: canOpen ? fileUrl("certificates", certificateFile) : null, size: certificateSize ?? 0, type: certificateType ?? "" } : null;
  return { ...ser<Attendee>(a), certificate };
}

// ───────────────────────── Every page ─────────────────────────

async function refs(table: RefTable) {
  return sers<RefItem>(await refModel(prisma, table).model.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }] }));
}

async function notifications({ role, user }: Ctx): Promise<AppNotification[]> {
  const list: Omit<AppNotification, "read">[] = [];
  if (can(role, "notify.terms"))
    for (const t of await prisma.officerTerm.findMany({
      where: { isCurrent: true, termEnd: { gte: on(0), lte: on(30) }, officer: { deletedAt: null } },
      include: { officer: { select: NAME }, position: true, committee: true },
    })) {
      const end = t.termEnd!.toISOString().slice(0, 10);
      list.push({ key: `term:${t.id}:${end}`, kind: "term", title: `Term ending ${fmtDate(end)}`, body: `${fullName(t.officer)}: ${t.position.name}, ${t.committee.name}`, href: `/dashboard/officers/${t.officerId}?tab=timeline`, date: end });
    }
  if (can(role, "notify.trainings"))
    for (const t of await prisma.training.findMany({ where: { deletedAt: null, status: "UPCOMING", startDate: { gte: on(0), lte: on(7) } } })) {
      const start = t.startDate.toISOString().slice(0, 10);
      list.push({ key: `training:${t.id}:${start}`, kind: "training", title: `Training on ${fmtDate(start)}`, body: `${t.title}, ${t.venue}`, href: `/dashboard/trainings/${t.id}`, date: start });
    }
  const read = new Set((await prisma.notification.findMany({ where: { userId: user.id, key: { in: list.map((n) => n.key) } } })).map((n) => n.key));
  return list.map((n) => ({ ...n, read: read.has(n.key) })).sort((a, b) => a.date.localeCompare(b.date));
}

export async function loadShell(ctx: Ctx) {
  const [positions, committees, branches, units, committeeRoles, educationalAttainments, civilStatuses, trainingTypes, roles, notes] = await Promise.all([
    refs("positions"), refs("committees"), refs("branches"), refs("units"), refs("committeeRoles"), refs("educationalAttainments"), refs("civilStatuses"), refs("trainingTypes"),
    prisma.role.findMany(),
    notifications(ctx),
  ]);
  const db: Partial<DB> = { positions, committees, branches, units, committeeRoles, educationalAttainments, civilStatuses, trainingTypes, roles: sers(roles) };
  return { db, notifications: notes };
}

// ───────────────────────── Dashboards ─────────────────────────

export async function loadDashboard({ role }: Ctx) {
  const terms = async () => sers<DB["terms"][number]>(await prisma.officerTerm.findMany({ where: { officer: { deletedAt: null } } }));
  const trainings = async () => sers<Training>(await prisma.training.findMany({ where: { deletedAt: null } }));
  const officers = async () => (await prisma.officer.findMany({ where: { deletedAt: null }, select: NAME, orderBy: [{ lastName: "asc" }, { firstName: "asc" }] })).map(officer);

  if (role === "BOARD_SECRETARY") {
    const [o, t] = await Promise.all([officers(), terms()]);
    return { db: { officers: o, terms: t } as Partial<DB>, audit: [] };
  }
  if (role === "HR_DEV") {
    const [o, t, a] = await Promise.all([officers(), trainings(), prisma.trainingAttendee.findMany({ where: { officer: { deletedAt: null }, training: { deletedAt: null } } })]);
    return { db: { officers: o, trainings: t, attendees: a.map((x) => attendee(x, false)) } as Partial<DB>, audit: [] };
  }
  const [o, t, tr, logs, counts] = await Promise.all([
    officers(),
    terms(),
    trainings(),
    prisma.auditLog.findMany({ where: { action: { notIn: ["LOGIN", "LOGOUT"] } }, orderBy: [{ createdAt: "desc" }, { id: "desc" }], take: 8, omit: { oldValues: true, newValues: true } }),
    prisma.auditLog.groupBy({ by: ["action"], where: { createdAt: { gte: subDays(new Date(), 7) } }, _count: true }),
  ]);
  const audit = AUDIT_ACTIONS.map((action) => ({ action, count: counts.find((c) => c.action === action)?._count ?? 0 })).filter((x) => x.count);
  return { db: { officers: o, terms: t, trainings: tr, auditLogs: sers<AuditLog>(logs) } as Partial<DB>, audit };
}

// ───────────────────────── Officers ─────────────────────────

export async function loadOfficers(p: Params) {
  const where = officerWhere(p);
  const pg = paging(p, await prisma.officer.count({ where }));
  const orderBy = sortBy<Prisma.OfficerOrderByWithRelationInput[]>(
    p,
    { name: (d) => [{ lastName: d }, { firstName: d }], officerNo: (d) => [{ officerNo: d }], status: (d) => [{ status: d }, { lastName: "asc" }] },
    "name",
  );
  const rows = await prisma.officer.findMany({ where, select: { ...LISTED, terms: { orderBy: { termStart: "asc" } } }, orderBy: [...orderBy, { id: "asc" }], skip: pg.skip, take: pg.take });
  const db: Partial<DB> = { officers: rows.map(({ terms: _, ...o }) => officer(o)), terms: rows.flatMap((o) => sers<DB["terms"][number]>(o.terms)) };
  return { db, paging: pg };
}

export async function loadOfficer(id: string): Promise<Partial<DB>> {
  const row = await prisma.officer.findFirst({
    where: { id, deletedAt: null },
    include: {
      terms: true,
      dependents: { orderBy: { createdAt: "asc" } },
      education: true,
      statusChanges: { include: { user: { select: USER } } },
      attendances: { where: { training: { deletedAt: null } }, include: { training: true } },
    },
  });
  if (!row) return {};
  const { terms, dependents, education, statusChanges, attendances, ...o } = row;
  const users = new Map(statusChanges.flatMap((s) => (s.user ? [[s.user.id, { id: s.user.id, fullName: s.user.fullName } as User]] : [])));
  return {
    officers: [officer(o)],
    terms: sers(terms),
    dependents: sers(dependents),
    education: sers(education),
    statusChanges: statusChanges.map(({ user: _, ...s }) => ser(s)),
    users: [...users.values()],
    attendees: attendances.map(({ training: _, ...a }) => attendee(a, false)),
    trainings: attendances.map((a) => ser(a.training)),
  };
}

/** Continues the newest ID in the cooperative's own numbering, e.g. BMPC-OF-0016 → BMPC-OF-0017. */
export async function suggestOfficerNo() {
  const last = await prisma.officer.findFirst({ where: { officerNo: { startsWith: "BMPC-OF-" } }, orderBy: { officerNo: "desc" }, select: { officerNo: true } });
  const n = Number(last?.officerNo.slice(8) ?? 0);
  return Number.isInteger(n) ? `BMPC-OF-${String(n + 1).padStart(4, "0")}` : "";
}

export async function loadLeadership(p: Params) {
  const where = termWhere(p);
  const table = p.view === "table";
  const [total, officers] = await Promise.all([prisma.officerTerm.count({ where }), prisma.officerTerm.groupBy({ by: ["officerId"], where })]);
  const pg = paging(p, total, 25);
  const orderBy = sortBy<Prisma.OfficerTermOrderByWithRelationInput[]>(
    p,
    {
      officer: (d) => [{ officer: { lastName: d } }, { officer: { firstName: d } }],
      position: (d) => [{ position: { name: d } }],
      committee: (d) => [{ committee: { name: d } }],
      branch: (d) => [{ branch: { name: d } }],
      start: (d) => [{ termStart: d }],
      end: (d) => [{ termEnd: { sort: d } }],
    },
    "start",
  );
  const rows = await prisma.officerTerm.findMany({ where, include: { officer: { select: NAME } }, orderBy: [...orderBy, { id: "asc" }], ...(table ? { skip: pg.skip, take: pg.take } : {}) });
  const people = new Map(rows.map((r) => [r.officerId, officer(r.officer)]));
  return { db: { terms: rows.map(({ officer: _, ...t }) => ser(t)), officers: [...people.values()] } as Partial<DB>, paging: pg, officerCount: officers.length };
}

// ───────────────────────── Trainings ─────────────────────────

const officerNames = async (where: Prisma.OfficerWhereInput = {}) =>
  (await prisma.officer.findMany({ where: { deletedAt: null, ...where }, select: NAME, orderBy: [{ lastName: "asc" }, { firstName: "asc" }] })).map(officer);

export async function loadTrainings(p: Params) {
  const where = trainingWhere(p);
  const pg = paging(p, await prisma.training.count({ where }));
  const orderBy = sortBy<Prisma.TrainingOrderByWithRelationInput>(
    p,
    { title: (d) => ({ title: d }), date: (d) => ({ startDate: d }), type: (d) => ({ trainingType: { name: d } }), attendance: (d) => ({ attendees: { _count: d } }), status: (d) => ({ status: d }) },
    "date",
    "desc",
  );
  const [rows, officers] = await Promise.all([
    prisma.training.findMany({ where, include: { attendees: { where: { officer: { deletedAt: null } } } }, orderBy: [orderBy, { id: "asc" }], skip: pg.skip, take: pg.take }),
    officerNames(),
  ]);
  const db: Partial<DB> = { trainings: rows.map(({ attendees: _, ...t }) => ser(t)), attendees: rows.flatMap((t) => t.attendees.map((a) => attendee(a, false))), officers };
  return { db, paging: pg };
}

/** `withPeople` adds the attendance list and the active officers who can be added: names and ID numbers only. */
export async function loadTraining(id: string, withPeople: boolean): Promise<Partial<DB>> {
  const t = await prisma.training.findFirst({ where: { id, deletedAt: null } });
  if (!t) return {};
  if (!withPeople) return { trainings: [ser(t)] };
  const [attendees, officers] = await Promise.all([
    prisma.trainingAttendee.findMany({ where: { trainingId: id, officer: { deletedAt: null } } }),
    officerNames({ OR: [{ status: "ACTIVE" }, { attendances: { some: { trainingId: id } } }] }),
  ]);
  return { trainings: [ser(t)], attendees: attendees.map((a) => attendee(a, true)), officers };
}

// ───────────────────────── Reports ─────────────────────────

/** All rows a report may draw on. Used on the server only; the page receives the finished table. */
export async function loadReportSource(kind: "officers" | "trainings"): Promise<Partial<DB>> {
  if (kind === "officers") {
    const [officers, terms] = await Promise.all([
      prisma.officer.findMany({ where: { deletedAt: null }, select: { ...NAME, sex: true, endOfTerm: true, inactiveReason: true } }),
      prisma.officerTerm.findMany({ where: { officer: { deletedAt: null } } }),
    ]);
    return { officers: officers.map(officer), terms: sers(terms) };
  }
  const [officers, trainings, attendees] = await Promise.all([
    officerNames(),
    prisma.training.findMany({ where: { deletedAt: null } }),
    prisma.trainingAttendee.findMany({ where: { training: { deletedAt: null }, officer: { deletedAt: null } } }),
  ]);
  return { officers, trainings: sers(trainings), attendees: attendees.map((a) => attendee(a, false)) };
}

// ───────────────────────── Administration ─────────────────────────

export async function loadReferenceUsage(table: RefTable): Promise<Record<string, number>> {
  const { model, usedBy } = refModel(prisma, table);
  const rows = await model.findMany({ include: { _count: { select: { [usedBy]: true } } } });
  return Object.fromEntries(rows.map((r) => [r.id, r._count![usedBy]!]));
}

export async function loadUsers(p: Params) {
  const q = (p.q ?? "").slice(0, 100).trim();
  const where: Prisma.UserWhereInput = {
    deletedAt: null,
    roleId: p.role || undefined,
    status: p.status === "ACTIVE" || p.status === "INACTIVE" ? p.status : undefined,
    OR: q ? [{ fullName: { contains: q } }, { username: { contains: q } }, { email: { contains: q } }] : undefined,
  };
  const pg = paging(p, await prisma.user.count({ where }));
  const orderBy = sortBy<Prisma.UserOrderByWithRelationInput>(
    p,
    { name: (d) => ({ fullName: d }), username: (d) => ({ username: d }), role: (d) => ({ role: { name: d } }), status: (d) => ({ status: d }), last: (d) => ({ lastLoginAt: d }) },
    "name",
  );
  const rows = await prisma.user.findMany({ where, select: USER, orderBy: [orderBy, { id: "asc" }], skip: pg.skip, take: pg.take });
  return { db: { users: sers<User>(rows) } as Partial<DB>, paging: pg };
}

export async function loadAudit(p: Params) {
  const q = (p.q ?? "").slice(0, 100).trim();
  const local = (s: string | undefined, addDay: number) => {
    const d = /^\d{4}-\d{2}-\d{2}$/.test(s ?? "") ? new Date(`${s}T00:00:00`) : null;
    return d && !Number.isNaN(d.getTime()) ? addDays(d, addDay) : undefined;
  };
  const where: Prisma.AuditLogWhereInput = {
    userId: p.user || undefined,
    action: AUDIT_ACTIONS.find((a) => a === p.action) as AuditAction | undefined,
    module: AUDIT_MODULES.find((m) => m === p.module),
    createdAt: { gte: local(p.from, 0), lt: local(p.to, 1) },
    OR: q ? [{ description: { contains: q } }, { userName: { contains: q } }, { recordId: q }] : undefined,
  };
  const pg = paging(p, await prisma.auditLog.count({ where }), 25);
  const orderBy = sortBy<Prisma.AuditLogOrderByWithRelationInput>(
    p,
    { when: (d) => ({ createdAt: d }), user: (d) => ({ userName: d }), action: (d) => ({ action: d }), module: (d) => ({ module: d }) },
    "when",
    "desc",
  );
  const [rows, users] = await Promise.all([
    prisma.auditLog.findMany({ where, orderBy: [orderBy, { id: "desc" }], skip: pg.skip, take: pg.take }),
    prisma.user.findMany({ select: USER, orderBy: { fullName: "asc" } }),
  ]);
  return { db: { auditLogs: sers<AuditLog>(rows), users: sers<User>(users) } as Partial<DB>, paging: pg };
}

export async function loadRecycleBin(): Promise<Partial<DB>> {
  const deleted = { deletedAt: { not: null } };
  const [officers, trainings, users] = await Promise.all([
    prisma.officer.findMany({ where: deleted, select: { ...NAME, deletedAt: true, deletedBy: true } }),
    prisma.training.findMany({ where: deleted }),
    prisma.user.findMany({ select: USER }),
  ]);
  return { officers: officers.map(officer), trainings: sers(trainings), users: sers(users) };
}
