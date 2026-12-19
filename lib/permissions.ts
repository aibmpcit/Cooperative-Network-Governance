import type { RoleCode } from "./types";

export type Perm =
  | "officers.view"
  | "officers.write"
  | "officers.restore"
  | "officers.pickList"
  | "trainings.view"
  | "trainings.write"
  | "trainings.restore"
  | "reports.officers"
  | "reports.trainings"
  | "reference.manage"
  | "users.manage"
  | "audit.view"
  | "recycle.view"
  | "dashboard.full"
  | "dashboard.governance"
  | "dashboard.training"
  | "notify.terms"
  | "notify.trainings";

const ALL: Perm[] = [
  "officers.view",
  "officers.write",
  "officers.restore",
  "officers.pickList",
  "trainings.view",
  "trainings.write",
  "trainings.restore",
  "reports.officers",
  "reports.trainings",
  "reference.manage",
  "users.manage",
  "audit.view",
  "recycle.view",
  "dashboard.full",
  "notify.terms",
  "notify.trainings",
];

/** Single source of truth for the role/permission matrix (master prompt §2.4). */
export const MATRIX: Record<RoleCode, Perm[]> = {
  SUPER_ADMIN: ALL,
  BOARD_SECRETARY: [
    "officers.view",
    "officers.write",
    "officers.pickList",
    "reports.officers",
    "reference.manage",
    "dashboard.governance",
    "notify.terms",
  ],
  HR_DEV: [
    "trainings.view",
    "trainings.write",
    "officers.pickList",
    "reports.trainings",
    "dashboard.training",
    "notify.trainings",
  ],
};

export function can(role: RoleCode | null | undefined, perm: Perm) {
  return !!role && MATRIX[role].includes(perm);
}

export class PermissionError extends Error {
  constructor(message = "You don't have permission to do that.") {
    super(message);
    this.name = "PermissionError";
  }
}
