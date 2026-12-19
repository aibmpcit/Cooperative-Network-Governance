"use client";

import { createContext, useContext, useMemo } from "react";
import * as server from "./actions";
import { can, type Perm } from "./permissions";
import { EMPTY_DB, type AppNotification, type CurrentUser, type DB, type Result, type RoleCode, type Session } from "./types";

// Gives client views the signed-in user, the records the server loaded for the page,
// and the server actions. Nothing here grants access: the server checks every request.

type Call<F> = F extends (...a: infer A) => Promise<Result<infer T>> ? (...a: A) => Promise<T> : never;

/** Turns a failed result into an error the forms can show, and returns to sign-in when the session ended. */
function call<A extends unknown[], T>(fn: (...a: A) => Promise<Result<T>>) {
  return async (...a: A): Promise<T> => {
    const r = await fn(...a);
    if (r.ok) return r.data;
    // A full page load is intended here: it also clears every record held in memory.
    // eslint-disable-next-line @next/next/no-location-assign-relative-destination
    if (r.expired) window.location.assign("/login?expired=1");
    throw new Error(r.error);
  };
}

type Actions = { [K in keyof typeof server]: Call<(typeof server)[K]> };
export const actions = Object.fromEntries(
  Object.entries(server).map(([name, fn]) => [name, call(fn as (...a: unknown[]) => Promise<Result<unknown>>)]),
) as unknown as Actions;

interface ShellValue {
  user: CurrentUser;
  role: RoleCode;
  roleName: string;
  session: Session;
  notifications: AppNotification[];
  db: Partial<DB>;
}
interface StoreValue extends Omit<ShellValue, "db"> {
  db: DB;
  can: (p: Perm) => boolean;
  actions: Actions;
}

const StoreContext = createContext<StoreValue | null>(null);

export function StoreProvider({ value, children }: { value: ShellValue; children: React.ReactNode }) {
  const store = useMemo<StoreValue>(() => ({ ...value, db: { ...EMPTY_DB, ...value.db }, can: (p) => can(value.role, p), actions }), [value]);
  return <StoreContext.Provider value={store}>{children}</StoreContext.Provider>;
}

/** Adds one page's records to the shared ones (dropdown values, roles). */
export function PageData({ db, children }: { db: Partial<DB>; children: React.ReactNode }) {
  const parent = useStore();
  const store = useMemo<StoreValue>(() => ({ ...parent, db: { ...parent.db, ...db } }), [parent, db]);
  return <StoreContext.Provider value={store}>{children}</StoreContext.Provider>;
}

export function useStore() {
  const ctx = useContext(StoreContext);
  if (!ctx) throw new Error("useStore must be used inside <StoreProvider>");
  return ctx;
}
