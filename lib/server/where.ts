import type { Prisma } from "@prisma/client";
import type { OfficerFilters, TermFilters, TrainingFilters } from "../filters";
import type { Paging } from "../types";

// Turns the URL's filter, sort, and page parameters into Prisma arguments. Values come
// from the address bar, so anything unrecognised is ignored rather than trusted.

export type Params = Record<string, string>;

export async function readParams(sp: Promise<Record<string, string | string[] | undefined>>): Promise<Params> {
  return Object.fromEntries(Object.entries(await sp).map(([k, v]) => [k, (Array.isArray(v) ? v[0] : v) ?? ""]));
}

const day = (s?: string) => {
  if (!s || !/^\d{4}-\d{2}-\d{2}$/.test(s)) return undefined;
  const d = new Date(s);
  return Number.isNaN(d.getTime()) ? undefined : d;
};
const pickOne = <T extends string>(v: string | undefined, allowed: readonly T[]) => allowed.find((a) => a === v);
const words = (q?: string) => (q ?? "").slice(0, 100).split(/[\s,.]+/).filter(Boolean);
const ACTIVE_STATUS = ["ACTIVE", "INACTIVE"] as const;

/** Every word must appear somewhere in the name or ID, so "Tan, Eduardo" and "eduardo tan" both work. */
const officerSearch = (q?: string): Prisma.OfficerWhereInput[] =>
  words(q).map((w) => ({
    OR: [{ firstName: { contains: w } }, { middleName: { contains: w } }, { lastName: { contains: w } }, { suffix: { contains: w } }, { officerNo: { contains: w } }],
  }));

function termFields(f: OfficerFilters): Prisma.OfficerTermWhereInput {
  const from = day(f.from);
  return {
    positionId: f.position || undefined,
    committeeId: f.committee || undefined,
    branchId: f.branch || undefined,
    unitId: f.unit || undefined,
    termStart: day(f.to) && { lte: day(f.to) },
    OR: from && [{ termEnd: null }, { termEnd: { gte: from } }],
  };
}

export function officerWhere(f: OfficerFilters): Prisma.OfficerWhereInput {
  const byTerm = f.position || f.committee || f.branch || f.unit || f.from || f.to;
  return { deletedAt: null, status: pickOne(f.status, ACTIVE_STATUS), AND: officerSearch(f.q), terms: byTerm ? { some: termFields(f) } : undefined };
}

export function termWhere(f: TermFilters): Prisma.OfficerTermWhereInput {
  return {
    ...termFields(f),
    isCurrent: f.termStatus === "current" ? true : f.termStatus === "ended" ? false : undefined,
    officer: { deletedAt: null, status: pickOne(f.status, ACTIVE_STATUS), AND: officerSearch(f.q) },
  };
}

export function trainingWhere(f: TrainingFilters): Prisma.TrainingWhereInput {
  const from = day(f.from);
  return {
    deletedAt: null,
    status: pickOne(f.status, ["UPCOMING", "COMPLETED", "CANCELLED"] as const),
    mode: pickOne(f.mode, ["F2F", "VIRTUAL"] as const),
    trainingTypeId: f.type || undefined,
    venue: f.venue ? { contains: f.venue.slice(0, 100) } : undefined,
    startDate: day(f.to) && { lte: day(f.to) },
    attendees: f.attendee ? { some: { officerId: f.attendee } } : undefined,
    AND: [
      ...words(f.q).map((w) => ({ OR: [{ title: { contains: w } }, { description: { contains: w } }, { organizer: { contains: w } }, { resourceSpeaker: { contains: w } }] })),
      ...(from ? [{ OR: [{ endDate: { gte: from } }, { endDate: null, startDate: { gte: from } }] }] : []),
    ],
  };
}

type Dir = "asc" | "desc";
export function sortBy<T>(p: Params, columns: Record<string, (dir: Dir) => T>, fallback: string, fallbackDir: Dir = "asc"): T {
  const known = Object.hasOwn(columns, p.sort ?? "");
  return columns[known ? p.sort! : fallback]!(known ? (p.dir === "desc" ? "desc" : "asc") : fallbackDir);
}

export function paging(p: Params, total: number, defaultSize = 10): Paging & { skip: number; take: number } {
  const size = [10, 25, 50].includes(Number(p.size)) ? Number(p.size) : defaultSize;
  const last = Math.max(1, Math.ceil(total / size));
  const page = Math.min(last, Math.max(1, Math.floor(Number(p.page)) || 1));
  return { total, page, size, skip: (page - 1) * size, take: size };
}
