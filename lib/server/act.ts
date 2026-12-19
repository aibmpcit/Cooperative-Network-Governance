import "server-only";
import { revalidatePath } from "next/cache";
import { Prisma } from "@prisma/client";
import type { ZodType } from "zod";
import { can, PermissionError, type Perm } from "../permissions";
import { prisma } from "../prisma";
import type { Result } from "../types";
import { writeAudit, type AuditEntry } from "./audit";
import { getCtx, syncTerms, type Ctx } from "./session";

/** A problem the user can read and act on. Anything else is logged and shown as a general message. */
export class UserError extends Error {}

export interface ActCtx extends Ctx {
  tx: Prisma.TransactionClient;
  audit: (e: AuditEntry) => Promise<void>;
  /** Runs once the change is saved, e.g. to delete a replaced file. */
  onSaved: (fn: () => Promise<void>) => void;
  /** Runs when the change is rolled back, e.g. to delete a file that was just written. */
  onFailed: (fn: () => Promise<void>) => void;
}

/**
 * The single path every signed-in server action takes: session, role permission, one database
 * transaction covering both the change and its audit entry, then a refresh of the open page.
 */
export async function act<T>(perm: Perm | null, fn: (c: ActCtx) => Promise<T>, opts: { readOnly?: boolean; strict?: boolean } = {}): Promise<Result<T>> {
  const saved: (() => Promise<void>)[] = [];
  const failed: (() => Promise<void>)[] = [];
  try {
    const ctx = await getCtx();
    if (!ctx) return { ok: false, error: "Your session has expired. Sign in again.", expired: true };
    if (perm && !can(ctx.role, perm)) throw new PermissionError();
    await syncTerms();
    const data = await prisma.$transaction(
      (tx) => fn({ ...ctx, tx, audit: (e) => writeAudit(tx, ctx.user, e), onSaved: (f) => void saved.push(f), onFailed: (f) => void failed.push(f) }),
      { isolationLevel: opts.strict ? "Serializable" : undefined, timeout: 15_000 },
    );
    for (const f of saved) await f();
    if (!opts.readOnly) revalidatePath("/dashboard", "layout");
    return { ok: true, data };
  } catch (e) {
    for (const f of failed) await f();
    return { ok: false, error: describe(e) };
  }
}

function describe(e: unknown) {
  if (e instanceof UserError || e instanceof PermissionError) return e.message;
  if (e instanceof Prisma.PrismaClientKnownRequestError) {
    if (e.code === "P2002") return "That value is already used by another record.";
    if (e.code === "P2003") return "One of the selected values no longer exists. Reload the page and try again.";
    if (e.code === "P2034") return "Someone else changed this at the same time. Try again.";
  }
  console.error(e);
  return "Something went wrong and nothing was saved. Try again.";
}

export function parse<T>(schema: ZodType<T>, input: unknown): T {
  const r = schema.safeParse(input);
  if (!r.success) throw new UserError(r.error.issues[0]?.message ?? "Check the form for errors.");
  return r.data;
}

/** Action arguments come from the network, so an ID must be proven to be a plain string before it reaches a query. */
export function asId(v: unknown): string {
  if (typeof v !== "string" || !v || v.length > 30) throw new UserError("That record no longer exists.");
  return v;
}

export function asIds(v: unknown, max = 1000): string[] {
  if (!Array.isArray(v) || v.length > max) throw new UserError("Check your selection and try again.");
  return [...new Set(v.map(asId))];
}

export function oneOf<T extends string>(v: unknown, allowed: readonly T[]): T {
  if (!allowed.includes(v as T)) throw new UserError("Check the form for errors.");
  return v as T;
}

export const toDate = (s: string | null | undefined) => (s ? new Date(s) : null);
export const dateStr = (d: Date | null) => (d ? d.toISOString().slice(0, 10) : null);
