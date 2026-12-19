// Data model shared by the server loaders and the client views. It mirrors the
// Prisma models, with dates as "yyyy-MM-dd" strings and timestamps as ISO strings.

export type ID = string;
export type RoleCode = "SUPER_ADMIN" | "BOARD_SECRETARY" | "HR_DEV";

export interface Timestamps {
  createdAt: string;
  updatedAt: string;
}

export interface SoftDelete {
  deletedAt: string | null;
  deletedBy: ID | null;
  restoredAt: string | null;
  restoredBy: ID | null;
}

export interface Role extends Timestamps {
  id: ID;
  code: RoleCode;
  name: string;
}

export type ActiveStatus = "ACTIVE" | "INACTIVE";

export interface User extends Timestamps, SoftDelete {
  id: ID;
  fullName: string;
  username: string;
  email: string;
  roleId: ID;
  status: ActiveStatus;
  lastLoginAt: string | null;
}

export interface RefItem extends Timestamps {
  id: ID;
  name: string;
  active: boolean;
  location?: string;
}

export type RefTable =
  | "positions"
  | "committees"
  | "branches"
  | "units"
  | "committeeRoles"
  | "educationalAttainments"
  | "civilStatuses"
  | "trainingTypes";

export interface Officer extends Timestamps, SoftDelete {
  id: ID;
  officerNo: string;
  lastName: string;
  firstName: string;
  middleName: string;
  suffix: string;
  dateOfBirth: string | null;
  sex: "Male" | "Female";
  civilStatusId: ID | null;
  contactNumber: string;
  email: string;
  address: string;
  photo: string | null;
  spouseName: string;
  occupation: string;
  employer: string;
  membershipDate: string | null;
  status: ActiveStatus;
  endOfTerm: string | null;
  inactiveReason: string;
}

export interface Dependent extends Timestamps {
  id: ID;
  officerId: ID;
  name: string;
  relationship: string;
  dateOfBirth: string | null;
}

export interface Education extends Timestamps {
  id: ID;
  officerId: ID;
  attainmentId: ID;
  school: string;
  course: string;
  yearGraduated: number | null;
}

export interface OfficerTerm extends Timestamps {
  id: ID;
  officerId: ID;
  committeeId: ID;
  positionId: ID;
  committeeRoleId: ID | null;
  branchId: ID;
  unitId: ID | null;
  termStart: string;
  termEnd: string | null;
  isCurrent: boolean;
  remarks: string;
}

export interface StatusChange {
  id: ID;
  officerId: ID;
  status: ActiveStatus;
  effectiveDate: string;
  endOfTerm: string | null;
  reason: string;
  changedBy: ID | null;
  createdAt: string;
}

export type TrainingStatus = "UPCOMING" | "COMPLETED" | "CANCELLED";
export type TrainingMode = "F2F" | "VIRTUAL";

export interface Training extends Timestamps, SoftDelete {
  id: ID;
  title: string;
  description: string;
  venue: string;
  startDate: string;
  endDate: string | null;
  trainingTypeId: ID;
  mode: TrainingMode;
  organizer: string;
  resourceSpeaker: string;
  status: TrainingStatus;
  cancelReason: string;
}

export interface Certificate {
  /** Present only for roles that may open the file. */
  url: string | null;
  size: number;
  type: string;
}

export type Attendance = "PENDING" | "PRESENT" | "ABSENT";

export interface Attendee extends Timestamps {
  id: ID;
  trainingId: ID;
  officerId: ID;
  attendance: Attendance;
  certificate: Certificate | null;
}

export const AUDIT_ACTIONS = [
  "LOGIN",
  "LOGOUT",
  "FAILED_LOGIN",
  "CREATE",
  "UPDATE",
  "DELETE",
  "RESTORE",
  "STATUS_CHANGE",
  "PASSWORD_RESET",
  "EXPORT",
] as const;
export type AuditAction = (typeof AUDIT_ACTIONS)[number];

export const AUDIT_MODULES = [
  "Auth",
  "Officers",
  "Officer Terms",
  "Trainings",
  "Attendance",
  "Reports",
  "Users",
  "Reference Data",
  "Account",
] as const;
export type AuditModule = (typeof AUDIT_MODULES)[number];

export interface AuditLog {
  id: ID;
  userId: ID | null;
  userName: string;
  action: AuditAction;
  module: AuditModule;
  description: string;
  recordId: ID | null;
  oldValues: Record<string, unknown> | null;
  newValues: Record<string, unknown> | null;
  ipAddress: string;
  createdAt: string;
}

/** Records available to a page. Each page's server loader fills only what that page needs. */
export interface DB {
  roles: Role[];
  users: User[];
  officers: Officer[];
  terms: OfficerTerm[];
  dependents: Dependent[];
  education: Education[];
  statusChanges: StatusChange[];
  positions: RefItem[];
  committees: RefItem[];
  branches: RefItem[];
  units: RefItem[];
  committeeRoles: RefItem[];
  educationalAttainments: RefItem[];
  civilStatuses: RefItem[];
  trainingTypes: RefItem[];
  trainings: Training[];
  attendees: Attendee[];
  auditLogs: AuditLog[];
}

export const EMPTY_DB: DB = {
  roles: [], users: [], officers: [], terms: [], dependents: [], education: [], statusChanges: [],
  positions: [], committees: [], branches: [], units: [], committeeRoles: [], educationalAttainments: [], civilStatuses: [], trainingTypes: [],
  trainings: [], attendees: [], auditLogs: [],
};

export interface AppNotification {
  key: string;
  kind: "term" | "training";
  title: string;
  body: string;
  href: string;
  date: string;
  read: boolean;
}

export interface Session {
  loginAt: string;
  expiresAt: string;
}

export type CurrentUser = Pick<User, "id" | "fullName" | "username" | "email">;

/** What every server action returns. Thrown errors are hidden by Next.js in production, so failures are values. */
export type Result<T> = { ok: true; data: T } | { ok: false; error: string; expired?: boolean };

export interface Paging {
  total: number;
  page: number;
  size: number;
}
