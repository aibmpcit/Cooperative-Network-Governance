import { useEffect, useState } from "react";
import { actions } from "@/lib/store";

/** Names of the officers now in a seat, for the "already has a current holder" warning. */
export function useHolders(positionId?: string, committeeId?: string, branchId?: string, exceptOfficerId: string | null = null) {
  const seat = positionId && committeeId && branchId ? `${positionId}|${committeeId}|${branchId}` : "";
  const [found, setFound] = useState<{ seat: string; names: string[] }>({ seat: "", names: [] });
  useEffect(() => {
    if (!seat) return;
    let stale = false;
    const [p, c, b] = seat.split("|") as [string, string, string];
    actions.findHolders(p, c, b, exceptOfficerId).then(
      (names) => !stale && setFound({ seat, names }),
      () => {}, // Only a hint: saving still works without it.
    );
    return () => {
      stale = true;
    };
  }, [seat, exceptOfficerId]);
  return seat && found.seat === seat ? found.names : [];
}
