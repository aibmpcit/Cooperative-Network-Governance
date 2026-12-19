import { filterOfficers, filterTerms, filterTrainings } from "./filters";
import type { Perm } from "./permissions";
import { latestTerm, liveOfficers, liveTrainings, officerName, refName, refOptions } from "./queries";
import type { DB } from "./types";
import { fmtDate, fmtRange, fullName } from "./utils";

export type FilterKey =
  | "position"
  | "committee"
  | "branch"
  | "unit"
  | "status"
  | "from"
  | "to"
  | "termStatus"
  | "type"
  | "mode"
  | "tstatus"
  | "training"
  | "officer"
  | "attendance";

export interface ReportData {
  columns: string[];
  rows: string[][];
  summary?: string;
}

export interface ReportDef {
  id: string;
  title: string;
  description: string;
  perm: Perm;
  filters: FilterKey[];
  build: (db: DB, f: Record<string, string>) => ReportData;
}

const statusText = (s: string) => (s === "ACTIVE" ? "Active" : "Inactive");
const trStatus = (s: string) => ({ UPCOMING: "Upcoming", COMPLETED: "Completed", CANCELLED: "Cancelled" })[s] ?? s;
const attText = (s: string) => ({ PENDING: "Not marked", PRESENT: "Present", ABSENT: "Absent" })[s] ?? s;

export const REPORTS: ReportDef[] = [
  {
    id: "officers",
    title: "Officers List",
    description: "Officers with their current or most recent assignment.",
    perm: "reports.officers",
    filters: ["position", "committee", "branch", "unit", "status", "from", "to"],
    build: (db, f) => {
      const list = filterOfficers(db, f).sort((a, b) => fullName(a, "last").localeCompare(fullName(b, "last")));
      return {
        columns: ["Officer ID No.", "Name", "Sex", "Position", "Committee", "Branch", "Unit", "Term", "Status"],
        rows: list.map((o) => {
          const t = latestTerm(db, o.id);
          return [
            o.officerNo,
            fullName(o, "last"),
            o.sex,
            t ? refName(db, "positions", t.positionId) : "—",
            t ? refName(db, "committees", t.committeeId) : "—",
            t ? refName(db, "branches", t.branchId) : "—",
            t?.unitId ? refName(db, "units", t.unitId) : "—",
            t ? `${fmtDate(t.termStart)} – ${t.termEnd ? fmtDate(t.termEnd) : "present"}` : "—",
            statusText(o.status),
          ];
        }),
        summary: `${list.length} officer${list.length === 1 ? "" : "s"}`,
      };
    },
  },
  {
    id: "leadership",
    title: "Leadership History",
    description: "Every term per position or committee, in order of term start.",
    perm: "reports.officers",
    filters: ["committee", "position", "branch", "termStatus", "from", "to"],
    build: (db, f) => {
      const terms = filterTerms(db, f).sort((a, b) => a.termStart.localeCompare(b.termStart));
      return {
        columns: ["#", "Officer", "Position", "Committee", "Committee role", "Branch", "Term start", "Term end", "Current"],
        rows: terms.map((t, i) => [
          String(i + 1),
          officerName(db, t.officerId, "last"),
          refName(db, "positions", t.positionId),
          refName(db, "committees", t.committeeId),
          t.committeeRoleId ? refName(db, "committeeRoles", t.committeeRoleId) : "—",
          refName(db, "branches", t.branchId),
          fmtDate(t.termStart),
          t.termEnd ? fmtDate(t.termEnd) : "Present",
          t.isCurrent ? "Yes" : "No",
        ]),
        summary: `${terms.length} term${terms.length === 1 ? "" : "s"}`,
      };
    },
  },
  {
    id: "committee-history",
    title: "Committee History",
    description: "Membership of each committee over time, grouped by committee.",
    perm: "reports.officers",
    filters: ["committee", "from", "to"],
    build: (db, f) => {
      const order = new Map(db.committees.map((c, i) => [c.id, i]));
      const terms = filterTerms(db, f).sort((a, b) => order.get(a.committeeId)! - order.get(b.committeeId)! || a.termStart.localeCompare(b.termStart));
      return {
        columns: ["Committee", "Officer", "Position", "Committee role", "Term start", "Term end"],
        rows: terms.map((t) => [
          refName(db, "committees", t.committeeId),
          officerName(db, t.officerId, "last"),
          refName(db, "positions", t.positionId),
          t.committeeRoleId ? refName(db, "committeeRoles", t.committeeRoleId) : "—",
          fmtDate(t.termStart),
          t.termEnd ? fmtDate(t.termEnd) : "Present",
        ]),
        summary: `${new Set(terms.map((t) => t.committeeId)).size} committees, ${terms.length} memberships`,
      };
    },
  },
  {
    id: "active-inactive",
    title: "Active vs Inactive Officers",
    description: "Officer standing, with end of term and reason for inactive officers.",
    perm: "reports.officers",
    filters: ["status", "branch"],
    build: (db, f) => {
      const list = filterOfficers(db, f).sort((a, b) => a.status.localeCompare(b.status) || fullName(a, "last").localeCompare(fullName(b, "last")));
      const active = list.filter((o) => o.status === "ACTIVE").length;
      return {
        columns: ["Officer ID No.", "Name", "Status", "End of term", "Reason for inactive status"],
        rows: list.map((o) => [o.officerNo, fullName(o, "last"), statusText(o.status), o.status === "INACTIVE" ? fmtDate(o.endOfTerm) : "—", o.status === "INACTIVE" ? o.inactiveReason : "—"]),
        summary: `${active} active, ${list.length - active} inactive, ${list.length} total`,
      };
    },
  },
  {
    id: "trainings",
    title: "Training List",
    description: "Trainings and seminars with attendance counts.",
    perm: "reports.trainings",
    filters: ["tstatus", "type", "mode", "from", "to"],
    build: (db, f) => {
      const list = filterTrainings(db, { ...f, status: f.tstatus }).sort((a, b) => a.startDate.localeCompare(b.startDate));
      return {
        columns: ["Topic / title", "Type", "Mode", "Venue", "Date", "Organizer", "Resource speaker", "Status", "Present / registered"],
        rows: list.map((t) => {
          const att = db.attendees.filter((a) => a.trainingId === t.id);
          return [
            t.title,
            refName(db, "trainingTypes", t.trainingTypeId),
            t.mode === "F2F" ? "Face-to-face" : "Virtual",
            t.venue,
            fmtRange(t.startDate, t.endDate),
            t.organizer,
            t.resourceSpeaker || "—",
            trStatus(t.status),
            `${att.filter((a) => a.attendance === "PRESENT").length} / ${att.length}`,
          ];
        }),
        summary: `${list.length} training${list.length === 1 ? "" : "s"}`,
      };
    },
  },
  {
    id: "attendance",
    title: "Training Attendance",
    description: "Attendance per training or per officer.",
    perm: "reports.trainings",
    filters: ["training", "officer", "attendance", "from", "to"],
    build: (db, f) => {
      const trainings = new Map(filterTrainings(db, { from: f.from, to: f.to }).map((t) => [t.id, t]));
      const officers = new Map(liveOfficers(db).map((o) => [o.id, o]));
      const rows = db.attendees
        .filter((a) => trainings.has(a.trainingId) && officers.has(a.officerId))
        .filter((a) => (!f.training || a.trainingId === f.training) && (!f.officer || a.officerId === f.officer) && (!f.attendance || a.attendance === f.attendance))
        .sort((a, b) => trainings.get(a.trainingId)!.startDate.localeCompare(trainings.get(b.trainingId)!.startDate) || fullName(officers.get(a.officerId)!, "last").localeCompare(fullName(officers.get(b.officerId)!, "last")));
      return {
        columns: ["Training", "Date", "Officer ID No.", "Officer", "Attendance", "Certificate"],
        rows: rows.map((a) => {
          const t = trainings.get(a.trainingId)!;
          const o = officers.get(a.officerId)!;
          return [t.title, fmtRange(t.startDate, t.endDate), o.officerNo, fullName(o, "last"), attText(a.attendance), a.certificate ? "On file" : "—"];
        }),
        summary: `${rows.filter((r) => r.attendance === "PRESENT").length} present out of ${rows.length} records`,
      };
    },
  },
];

export interface FilterField {
  label: string;
  kind: "select" | "date";
  options?: (db: DB, current: string) => { value: string; label: string }[];
}

export const FILTER_FIELDS: Record<FilterKey, FilterField> = {
  position: { label: "Position", kind: "select", options: (db, c) => refOptions(db.positions, c) },
  committee: { label: "Committee", kind: "select", options: (db, c) => refOptions(db.committees, c) },
  branch: { label: "Branch", kind: "select", options: (db, c) => refOptions(db.branches, c) },
  unit: { label: "Unit", kind: "select", options: (db, c) => refOptions(db.units, c) },
  status: { label: "Officer status", kind: "select", options: () => [{ value: "ACTIVE", label: "Active" }, { value: "INACTIVE", label: "Inactive" }] },
  termStatus: { label: "Term", kind: "select", options: () => [{ value: "current", label: "Current terms" }, { value: "ended", label: "Ended terms" }] },
  from: { label: "From", kind: "date" },
  to: { label: "To", kind: "date" },
  type: { label: "Training type", kind: "select", options: (db, c) => refOptions(db.trainingTypes, c) },
  mode: { label: "Mode", kind: "select", options: () => [{ value: "F2F", label: "Face-to-face" }, { value: "VIRTUAL", label: "Virtual" }] },
  tstatus: { label: "Training status", kind: "select", options: () => [{ value: "UPCOMING", label: "Upcoming" }, { value: "COMPLETED", label: "Completed" }, { value: "CANCELLED", label: "Cancelled" }] },
  training: { label: "Training", kind: "select", options: (db) => liveTrainings(db).sort((a, b) => b.startDate.localeCompare(a.startDate)).map((t) => ({ value: t.id, label: t.title })) },
  officer: { label: "Officer", kind: "select", options: (db) => liveOfficers(db).sort((a, b) => fullName(a, "last").localeCompare(fullName(b, "last"))).map((o) => ({ value: o.id, label: fullName(o, "last") })) },
  attendance: { label: "Attendance", kind: "select", options: () => [{ value: "PRESENT", label: "Present" }, { value: "ABSENT", label: "Absent" }, { value: "PENDING", label: "Not marked" }] },
};

/** Human-readable description of the filters in use, printed on every report. */
export function describeFilters(db: DB, def: ReportDef, f: Record<string, string>) {
  const parts = def.filters
    .filter((k) => f[k])
    .map((k) => {
      const field = FILTER_FIELDS[k];
      const value = field.kind === "date" ? fmtDate(f[k]) : (field.options?.(db, f[k]).find((o) => o.value === f[k])?.label ?? f[k]);
      return `${field.label}: ${value}`;
    });
  return parts.length ? parts.join("; ") : "None (all records)";
}
