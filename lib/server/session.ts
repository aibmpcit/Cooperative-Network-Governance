import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { auth } from "../auth";
import { SESSION_MS } from "../auth.config";
import { can, type Perm } from "../permissions";
import { prisma } from "../prisma";
import { todayStr } from "../utils";

/** The signed-in account, read fresh from the database so role changes and deactivation apply at once. */
export const getCtx = cache(async () => {
  const s = await auth();
  if (!s?.uid || !s.loginAt || Date.now() >= s.loginAt + SESSION_MS) return null;
  const user = await prisma.user.findFirst({ where: { id: s.uid, deletedAt: null, status: "ACTIVE" }, include: { role: true } });
  if (!user || user.sessionVersion !== s.sessionVersion) return null;
  return {
    user: { id: user.id, fullName: user.fullName, username: user.username, email: user.email },
    role: user.role.code,
    roleName: user.role.name,
    session: { loginAt: new Date(s.loginAt).toISOString(), expiresAt: new Date(s.loginAt + SESSION_MS).toISOString() },
  };
});
export type Ctx = NonNullable<Awaited<ReturnType<typeof getCtx>>>;

/** For pages: redirects when signed out; returns null when the role has none of the permissions. */
export async function pageCtx(...perms: Perm[]): Promise<Ctx | null> {
  const ctx = await getCtx();
  if (!ctx) redirect("/login");
  await syncTerms();
  return !perms.length || perms.some((p) => can(ctx.role, p)) ? ctx : null;
}

let syncedFor = "";
/** Once a day, updates is_current for terms that started or ended by calendar date alone. */
export async function syncTerms() {
  const today = todayStr();
  if (syncedFor === today) return;
  const d = new Date(today);
  const current = { termStart: { lte: d }, OR: [{ termEnd: null }, { termEnd: { gt: d } }] };
  await prisma.$transaction([
    prisma.officerTerm.updateMany({ where: { isCurrent: false, ...current }, data: { isCurrent: true } }),
    prisma.officerTerm.updateMany({ where: { isCurrent: true, NOT: current }, data: { isCurrent: false } }),
  ]);
  syncedFor = today;
}
