import type { DB, ID, OfficerTerm, RefItem, RefTable } from "./types";
import { fullName } from "./utils";

export const REF_TABLES: { key: RefTable; label: string; singular: string; hasLocation?: boolean }[] = [
  { key: "positions", label: "Positions", singular: "position" },
  { key: "committees", label: "Committees", singular: "committee" },
  { key: "branches", label: "Branches", singular: "branch", hasLocation: true },
  { key: "units", label: "Units", singular: "unit" },
  { key: "committeeRoles", label: "Committee roles", singular: "committee role" },
  { key: "educationalAttainments", label: "Educational attainment", singular: "educational attainment" },
  { key: "civilStatuses", label: "Civil status", singular: "civil status" },
  { key: "trainingTypes", label: "Training types", singular: "training type" },
];

export function refName(db: DB, table: RefTable, id: ID | null | undefined) {
  if (!id) return "—";
  return db[table].find((r) => r.id === id)?.name ?? "—";
}

/** Active values for new records, plus the current value even when it has been deactivated. */
export function refOptions(items: RefItem[], current?: string | null) {
  return items
    .filter((r) => r.active || r.id === current)
    .map((r) => ({ value: r.id, label: r.active ? r.name : `${r.name} (inactive)` }));
}

export const liveOfficers = (db: DB) => db.officers.filter((o) => !o.deletedAt);
export const liveTrainings = (db: DB) => db.trainings.filter((t) => !t.deletedAt);

/** Terms whose officer has not been soft-deleted. */
export function liveTerms(db: DB) {
  const alive = new Set(liveOfficers(db).map((o) => o.id));
  return db.terms.filter((t) => alive.has(t.officerId));
}

export function officerTerms(db: DB, officerId: ID) {
  return db.terms
    .filter((t) => t.officerId === officerId)
    .sort((a, b) => a.termStart.localeCompare(b.termStart));
}

export function currentTerms(db: DB, officerId: ID) {
  return db.terms.filter((t) => t.officerId === officerId && t.isCurrent);
}

export function latestTerm(db: DB, officerId: ID): OfficerTerm | undefined {
  const all = officerTerms(db, officerId);
  return all.find((t) => t.isCurrent) ?? all[all.length - 1];
}

export function termLabel(db: DB, t: OfficerTerm) {
  return `${refName(db, "positions", t.positionId)}, ${refName(db, "committees", t.committeeId)}`;
}

export function officerName(db: DB, id: ID, style: "first" | "last" = "first") {
  const o = db.officers.find((x) => x.id === id);
  return o ? fullName(o, style) : "Unknown officer";
}
