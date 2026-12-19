import type { ActiveStatus, Attendance, AuditAction, TrainingMode, TrainingStatus } from "@/lib/types";
import { Badge, type Tone } from "./ui";

export function StatusBadge({ status }: { status: ActiveStatus }) {
  return <Badge tone={status === "ACTIVE" ? "green" : "gray"}>{status === "ACTIVE" ? "Active" : "Inactive"}</Badge>;
}

const trainingTone: Record<TrainingStatus, Tone> = { UPCOMING: "blue", COMPLETED: "green", CANCELLED: "red" };
export function TrainingStatusBadge({ status }: { status: TrainingStatus }) {
  return <Badge tone={trainingTone[status]}>{status === "UPCOMING" ? "Upcoming" : status === "COMPLETED" ? "Completed" : "Cancelled"}</Badge>;
}

export const modeLabel = (m: TrainingMode) => (m === "F2F" ? "Face-to-face" : "Virtual");

const attTone: Record<Attendance, Tone> = { PENDING: "gray", PRESENT: "green", ABSENT: "red" };
export function AttendanceBadge({ value }: { value: Attendance }) {
  return <Badge tone={attTone[value]}>{value === "PENDING" ? "Not marked" : value === "PRESENT" ? "Present" : "Absent"}</Badge>;
}

const actionTone: Record<AuditAction, Tone> = {
  LOGIN: "gray",
  LOGOUT: "gray",
  FAILED_LOGIN: "red",
  CREATE: "green",
  UPDATE: "blue",
  DELETE: "red",
  RESTORE: "ochre",
  STATUS_CHANGE: "amber",
  PASSWORD_RESET: "amber",
  EXPORT: "gray",
};
export const actionLabel = (a: AuditAction) =>
  ({ LOGIN: "Login", LOGOUT: "Logout", FAILED_LOGIN: "Failed login", CREATE: "Create", UPDATE: "Update", DELETE: "Delete", RESTORE: "Restore", STATUS_CHANGE: "Status change", PASSWORD_RESET: "Password reset", EXPORT: "Export" })[a];
export function ActionBadge({ action }: { action: AuditAction }) {
  return <Badge tone={actionTone[action]}>{actionLabel(action)}</Badge>;
}

export function CurrentMarker() {
  return (
    <Badge tone="ochre">
      <span className="h-1.5 w-1.5 rounded-full bg-ochre-500" aria-hidden /> Current
    </Badge>
  );
}
