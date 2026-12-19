// Filter logic for reports, which always read every matching row. List pages
// apply the same filters in MySQL: see lib/server/where.ts.

import { liveOfficers, liveTerms, liveTrainings } from "./queries";
import type { DB, Officer, OfficerTerm, Training } from "./types";
import { fullName, overlaps } from "./utils";

export type OfficerFilters = {
  q?: string;
  position?: string;
  committee?: string;
  branch?: string;
  unit?: string;
  status?: string;
  from?: string;
  to?: string;
};

const termMatches = (t: OfficerTerm, f: OfficerFilters) =>
  (!f.position || t.positionId === f.position) &&
  (!f.committee || t.committeeId === f.committee) &&
  (!f.branch || t.branchId === f.branch) &&
  (!f.unit || t.unitId === f.unit) &&
  overlaps(t.termStart, t.termEnd, f.from, f.to);

/**
 * An officer matches when the name/ID search and status match, and — if any
 * organisational or term filter is set — at least one of their terms (current
 * or past) satisfies all of those filters together.
 */
export function filterOfficers(db: DB, f: OfficerFilters): Officer[] {
  const q = f.q?.trim().toLowerCase();
  const termFilter = !!(f.position || f.committee || f.branch || f.unit || f.from || f.to);
  return liveOfficers(db).filter((o) => {
    if (f.status && o.status !== f.status) return false;
    if (q && !`${fullName(o)} ${fullName(o, "last")} ${o.officerNo} ${o.email}`.toLowerCase().includes(q)) return false;
    if (termFilter && !db.terms.some((t) => t.officerId === o.id && termMatches(t, f))) return false;
    return true;
  });
}

export type TermFilters = OfficerFilters & { termStatus?: string };

export function filterTerms(db: DB, f: TermFilters): OfficerTerm[] {
  const q = f.q?.trim().toLowerCase();
  const officers = new Map(db.officers.map((o) => [o.id, o]));
  return liveTerms(db).filter((t) => {
    const o = officers.get(t.officerId)!;
    if (!termMatches(t, f)) return false;
    if (f.termStatus === "current" && !t.isCurrent) return false;
    if (f.termStatus === "ended" && t.isCurrent) return false;
    if (f.status && o.status !== f.status) return false;
    if (q && !`${fullName(o)} ${o.officerNo}`.toLowerCase().includes(q)) return false;
    return true;
  });
}

export type TrainingFilters = {
  q?: string;
  from?: string;
  to?: string;
  venue?: string;
  type?: string;
  mode?: string;
  status?: string;
  attendee?: string;
};

export function filterTrainings(db: DB, f: TrainingFilters): Training[] {
  const q = f.q?.trim().toLowerCase();
  const venue = f.venue?.trim().toLowerCase();
  return liveTrainings(db).filter((t) => {
    if (q && !`${t.title} ${t.description} ${t.organizer} ${t.resourceSpeaker}`.toLowerCase().includes(q)) return false;
    if (!overlaps(t.startDate, t.endDate ?? t.startDate, f.from, f.to)) return false;
    if (venue && !t.venue.toLowerCase().includes(venue)) return false;
    if (f.type && t.trainingTypeId !== f.type) return false;
    if (f.mode && t.mode !== f.mode) return false;
    if (f.status && t.status !== f.status) return false;
    if (f.attendee && !db.attendees.some((a) => a.trainingId === t.id && a.officerId === f.attendee)) return false;
    return true;
  });
}

export function pick<K extends string>(get: (k: string) => string, keys: readonly K[]) {
  return Object.fromEntries(keys.map((k) => [k, get(k)])) as Record<K, string>;
}
