"use client";

import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { startTransition, useCallback, useMemo, useOptimistic } from "react";

/** The newest change still on its way to the server, so a second quick change builds on the first. */
let inFlight: { from: string; path: string; qs: string } | null = null;

/** Filters, sorting, and paging live in the URL so filtered views can be bookmarked and shared. */
export function useQueryState() {
  const committed = useSearchParams().toString();
  const router = useRouter();
  const pathname = usePathname();
  // Controls show the new value at once while the server prepares the matching rows.
  const [shown, show] = useOptimistic(committed);
  const params = useMemo(() => new URLSearchParams(shown), [shown]);

  const get = useCallback((k: string) => params.get(k) ?? "", [params]);

  const set = useCallback(
    (updates: Record<string, string | null | undefined>) => {
      const building = inFlight?.path === pathname && inFlight.from === committed;
      const p = new URLSearchParams(building ? inFlight!.qs : committed);
      for (const [k, v] of Object.entries(updates)) {
        if (v) p.set(k, v);
        else p.delete(k);
      }
      if (!("page" in updates)) p.delete("page");
      const qs = p.toString();
      inFlight = qs === committed ? null : { from: committed, path: pathname, qs };
      startTransition(() => {
        show(qs);
        router.replace(qs ? `${pathname}?${qs}` : pathname, { scroll: false });
      });
    },
    [committed, router, pathname, show],
  );

  return useMemo(() => ({ get, set }), [get, set]);
}
