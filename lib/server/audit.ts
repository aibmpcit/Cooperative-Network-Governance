import "server-only";
import { headers } from "next/headers";
import { Prisma, type PrismaClient } from "@prisma/client";
import type { AuditAction, AuditModule } from "../types";

export type Values = Record<string, unknown>;
export interface AuditEntry {
  action: AuditAction;
  module: AuditModule;
  description: string;
  recordId?: string | null;
  old?: Values | null;
  new?: Values | null;
}

export async function clientIp() {
  const h = await headers();
  const ip = (h.get("x-forwarded-for")?.split(",")[0] ?? h.get("x-real-ip") ?? "").trim().replace(/^::ffff:/, "");
  return (ip === "::1" ? "127.0.0.1" : ip).slice(0, 45);
}

const json = (v?: Values | null) => (v ? (JSON.parse(JSON.stringify(v)) as Prisma.InputJsonValue) : Prisma.DbNull);

export async function writeAudit(db: PrismaClient | Prisma.TransactionClient, actor: { id: string; fullName: string } | null, e: AuditEntry) {
  await db.auditLog.create({
    data: {
      userId: actor?.id ?? null,
      userName: actor?.fullName ?? "Unknown",
      action: e.action,
      module: e.module,
      description: e.description.slice(0, 500),
      recordId: e.recordId ?? null,
      oldValues: json(e.old),
      newValues: json(e.new),
      ipAddress: await clientIp(),
    },
  });
}

/** Only the fields that changed, for the old/new comparison. */
export function diff(before: Values, after: Values) {
  const old: Values = {};
  const next: Values = {};
  for (const k of Object.keys(after)) {
    const a = before[k] ?? null;
    const b = after[k] ?? null;
    if (JSON.stringify(a) === JSON.stringify(b)) continue;
    old[k] = k === "photo" ? (a ? "[set]" : null) : a;
    next[k] = k === "photo" ? (b ? "[set]" : null) : b;
  }
  return { old, new: next, changed: Object.keys(next).length > 0 };
}
