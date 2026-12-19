import type { OfficerTerm } from "./types";

/** One position on one committee, with everyone who has held it. */
export type Seat = { key: string; positionId: string; terms: OfficerTerm[]; lanes: OfficerTerm[][]; gaps: { from: string; to: string }[] };
export type CommitteeSeats = { committeeId: string; seats: Seat[] };

const days = (a: string, b: string) => (Date.parse(b) - Date.parse(a)) / 86_400_000;

/** A term counts from its start up to, but not including, its end: the same rule as isCurrentTerm. */
export const servingOn = (t: OfficerTerm, date: string) => t.termStart <= date && (!t.termEnd || t.termEnd > date);

/** Terms that follow one another share a lane. Terms that overlap, as with several members, get their own. */
function packLanes(terms: OfficerTerm[]) {
  const lanes: OfficerTerm[][] = [];
  for (const t of terms) {
    const lane = lanes.find((l) => {
      const end = l[l.length - 1]!.termEnd;
      return end !== null && end <= t.termStart;
    });
    if (lane) lane.push(t);
    else lanes.push([t]);
  }
  return lanes;
}

/** Stretches longer than a month, up to today, when nobody is recorded in the seat. */
function findGaps(terms: OfficerTerm[], today: string) {
  const gaps: Seat["gaps"] = [];
  let covered = terms[0]!.termEnd;
  for (const t of terms.slice(1)) {
    if (covered === null) return gaps;
    if (days(covered, t.termStart) > 31) gaps.push({ from: covered, to: t.termStart < today ? t.termStart : today });
    covered = t.termEnd === null || t.termEnd > covered ? t.termEnd : covered;
  }
  if (covered !== null && days(covered, today) > 31) gaps.push({ from: covered, to: today });
  return gaps.filter((g) => g.from < g.to);
}

export function buildSuccession(terms: OfficerTerm[], committeeIds: string[], positionIds: string[], today: string): CommitteeSeats[] {
  const seats = new Map<string, OfficerTerm[]>();
  for (const t of [...terms].sort((a, b) => a.termStart.localeCompare(b.termStart) || a.id.localeCompare(b.id))) {
    const key = `${t.committeeId}|${t.positionId}`;
    const list = seats.get(key);
    if (list) list.push(t);
    else seats.set(key, [t]);
  }
  return committeeIds
    .map((committeeId) => ({
      committeeId,
      seats: positionIds.flatMap((positionId) => {
        const key = `${committeeId}|${positionId}`;
        const list = seats.get(key);
        return list ? [{ key, positionId, terms: list, lanes: packLanes(list), gaps: findGaps(list, today) }] : [];
      }),
    }))
    .filter((c) => c.seats.length);
}
