"use client";

import Link from "next/link";
import { useState } from "react";
import { formatDistanceStrict, parseISO } from "date-fns";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { officerName, refName } from "@/lib/queries";
import { servingOn, type CommitteeSeats, type Seat } from "@/lib/succession";
import type { DB, OfficerTerm } from "@/lib/types";
import { cn, fmtDate, todayStr } from "@/lib/utils";
import { CurrentMarker } from "@/components/badges";
import { Avatar, Button, Input } from "@/components/ui";

const yearFrac = (d: string) => {
  const p = parseISO(d);
  return p.getFullYear() + (p.getMonth() + (p.getDate() - 1) / 31) / 12;
};
const profile = (t: OfficerTerm) => `/dashboard/officers/${t.officerId}?tab=timeline`;
const dates = (t: OfficerTerm) => `${fmtDate(t.termStart)} to ${t.termEnd ? fmtDate(t.termEnd) : "present"}`;
const COLS = "grid grid-cols-[136px_minmax(0,1fr)] xl:grid-cols-[168px_minmax(0,1fr)]";

type Props = { db: DB; committees: CommitteeSeats[] };

function CommitteeName({ db, id }: { db: DB; id: string }) {
  return (
    <h3 className="font-serif text-[17px] font-semibold text-ink">
      <Link href={`/dashboard/leadership?committee=${id}`} className="hover:text-brand-700 hover:underline">
        {refName(db, "committees", id)}
      </Link>
    </h3>
  );
}

/**
 * One line per seat, holders end to end, so each handover reads left to right.
 * `complete` is false when a filter may be hiding some holders, so empty stretches can't be trusted.
 */
export function SuccessionTimeline({ complete, ...props }: Props & { complete: boolean }) {
  return (
    <>
      <Timeline {...props} complete={complete} />
      <HolderList {...props} />
    </>
  );
}

function Timeline({ db, committees, complete }: Props & { complete: boolean }) {
  const [active, setActive] = useState<OfficerTerm | null>(null);
  const today = todayStr();
  const terms = committees.flatMap((c) => c.seats.flatMap((s) => s.terms));
  const min = Math.floor(Math.min(...terms.map((t) => yearFrac(t.termStart))));
  const max = Math.max(min + 1, ...[today, ...terms.map((t) => t.termEnd ?? t.termStart)].map((d) => yearFrac(d) + 0.25));
  const at = (year: number) => ((year - min) / (max - min)) * 100;
  const pct = (d: string) => at(yearFrac(d));
  const step = Math.max(1, Math.ceil((max - min) / 10));
  const ticks = Array.from({ length: Math.ceil((max - min) / step) }, (_, i) => min + i * step);
  const todayPct = pct(today);
  const otherTerms = active ? terms.filter((t) => t.officerId === active.officerId && t.id !== active.id).length : 0;

  const bar = (t: OfficerTerm, seat: Seat) => {
    const left = pct(t.termStart);
    const end = t.termEnd ?? (t.termStart > today ? t.termStart : today);
    const width = pct(end) - left;
    const ahead = t.isCurrent && end > today ? ((pct(end) - todayPct) / width) * 100 : 0;
    const same = active?.officerId === t.officerId;
    return (
      <Link
        key={t.id}
        href={profile(t)}
        onMouseEnter={() => setActive(t)}
        onMouseLeave={() => setActive(null)}
        onFocus={() => setActive(t)}
        onBlur={() => setActive(null)}
        aria-label={`${officerName(db, t.officerId)}, ${refName(db, "positions", seat.positionId)}, ${dates(t)}${t.isCurrent ? ", current" : ""}`}
        className={cn(
          "absolute inset-y-[3px] flex items-center rounded-[5px] transition-opacity focus-visible:outline-2 focus-visible:outline-brand-700",
          t.isCurrent ? "bg-ochre-400 font-semibold text-ink" : "bg-brand-100 text-brand-900",
          active && (same ? "ring-2 ring-brand-700" : "opacity-35"),
          active?.id === t.id && "z-20",
        )}
        style={{ left: `${left}%`, width: `max(8px, calc(${width}% - 2px))` }}
      >
        {ahead > 0 && <span aria-hidden className="term-ahead absolute inset-y-0 right-0 rounded-r-[5px]" style={{ width: `${ahead}%` }} />}
        <span className="relative truncate px-2.5 text-[13px]">{officerName(db, t.officerId, "last")}</span>
        {active?.id === t.id && (
          <span className={cn("pointer-events-none absolute top-full mt-1.5 w-[270px] rounded-md bg-brand-950 px-3.5 py-3 text-[12.5px] font-normal leading-relaxed text-brand-100 shadow-lg", left > 55 ? "right-0" : "left-0")}>
            <span className="block text-sm font-semibold text-white">{officerName(db, t.officerId)}</span>
            <span className="block">{dates(t)}</span>
            <span className="block">
              {t.termStart > today ? "Not started yet" : formatDistanceStrict(parseISO(t.termStart), parseISO(t.isCurrent || !t.termEnd ? today : t.termEnd))}, {refName(db, "branches", t.branchId)}
            </span>
            {otherTerms > 0 && (
              <span className="mt-1 block text-ochre-100">
                {otherTerms} other term{otherTerms === 1 ? "" : "s"} outlined on this page
              </span>
            )}
          </span>
        )}
      </Link>
    );
  };

  return (
    <div className="hidden px-5 pb-5 lg:block print:block">
      <div className={cn(COLS, "sticky top-16 z-10 -mx-5 rounded-none border-b border-line bg-white px-5 py-2.5 print:static")}>
        <span className="text-[12.5px] text-ink-soft">Position</span>
        <div className="relative h-5 text-[12.5px] tabular-nums text-ink-soft">
          {ticks.map(
            (y) =>
              Math.abs(at(y) - todayPct) > 6 && (
                <span key={y} className="absolute" style={{ left: `${at(y)}%` }}>
                  {y}
                </span>
              ),
          )}
          <span className="absolute -translate-x-1/2 rounded bg-brand-900 px-1.5 text-xs font-medium leading-5 text-white" style={{ left: `${todayPct}%` }}>
            Today
          </span>
        </div>
      </div>
      {committees.map((c) => (
        <section key={c.committeeId} className="border-b border-line pb-4 pt-5 last:border-0">
          <CommitteeName db={db} id={c.committeeId} />
          <div className="mt-2">
            {c.seats.map((s) => (
              <div key={s.key} className={COLS}>
                <div className="flex h-[38px] items-center pr-3 text-[13.5px] text-ink-soft">{refName(db, "positions", s.positionId)}</div>
                <div className="relative">
                  {ticks.map((y) => (
                    <span key={y} aria-hidden className="absolute inset-y-0 w-px bg-line/60" style={{ left: `${at(y)}%` }} />
                  ))}
                  <span aria-hidden className="absolute inset-y-0 w-px bg-brand-900/50" style={{ left: `${todayPct}%` }} />
                  {complete &&
                    s.gaps.map((g) => (
                      <span
                        key={g.from}
                        title={`No holder recorded, ${fmtDate(g.from)} to ${g.to === today ? "today" : fmtDate(g.to)}`}
                        className="absolute top-0 flex h-[38px] items-center"
                        style={{ left: `${pct(g.from)}%`, width: `${pct(g.to) - pct(g.from)}%` }}
                      >
                        <span className="w-full border-t-2 border-dashed border-stone-400/70" />
                      </span>
                    ))}
                  {s.lanes.map((lane) => (
                    <div key={lane[0]!.id} className="relative h-[38px]">
                      {lane.map((t) => bar(t, s))}
                    </div>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </section>
      ))}
      <div className="flex flex-wrap items-center gap-x-6 gap-y-2 pt-4 text-[12.5px] text-ink-soft">
        <span className="inline-flex items-center gap-2">
          <span className="h-3.5 w-7 rounded-[3px] bg-ochre-400" /> In office now
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="term-ahead h-3.5 w-7 rounded-[3px]" /> Rest of the current term
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="h-3.5 w-7 rounded-[3px] bg-brand-100" /> Past term
        </span>
        {complete && (
          <span className="inline-flex items-center gap-2">
            <span className="w-7 border-t-2 border-dashed border-stone-400/70" /> No holder recorded
          </span>
        )}
        <span className="no-print xl:ml-auto">Point to a name to see every term that officer has served.</span>
      </div>
    </div>
  );
}

/** The same record for phones and small tablets, newest holder first. */
function HolderList({ db, committees }: Props) {
  return (
    <div className="lg:hidden print:hidden">
      {committees.map((c) => (
        <section key={c.committeeId} className="border-b border-line px-4 py-5 last:border-0">
          <CommitteeName db={db} id={c.committeeId} />
          {c.seats.map((s) => (
            <div key={s.key} className="mt-3">
              <h4 className="text-[13px] text-ink-soft">{refName(db, "positions", s.positionId)}</h4>
              <ol className="mt-1 border-l-2 border-line">
                {[...s.terms].reverse().map((t) => (
                  <li key={t.id} className={cn("-ml-0.5 border-l-2 py-1.5 pl-3", t.isCurrent ? "border-ochre-500" : "border-transparent")}>
                    <div className="flex items-center justify-between gap-2">
                      <Link href={profile(t)} className={cn("text-[14.5px] text-ink hover:underline", t.isCurrent && "font-semibold")}>
                        {officerName(db, t.officerId)}
                      </Link>
                      {t.isCurrent && <CurrentMarker />}
                    </div>
                    <div className="text-[13px] text-ink-soft">{dates(t)}</div>
                  </li>
                ))}
              </ol>
            </div>
          ))}
        </section>
      ))}
    </div>
  );
}

const shiftYear = (d: string, by: number) => {
  const year = Number(d.slice(0, 4)) + by;
  return `${year}${d.slice(4) === "-02-29" ? "-02-28" : d.slice(4)}`;
};

/** Answers "who was in office then?" for any date. */
export function RosterOnDate({ db, committees, date, onDate }: Props & { date: string; onDate: (d: string | null) => void }) {
  const today = todayStr();
  const seated = committees
    .map((c) => ({ ...c, holders: c.seats.flatMap((s) => s.terms.filter((t) => servingOn(t, date)).map((t) => ({ t, s }))) }))
    .filter((c) => c.holders.length);
  const people = new Set(seated.flatMap((c) => c.holders.map((h) => h.t.officerId))).size;
  const set = (d: string) => onDate(d === today ? null : d);

  return (
    <div className="p-4 sm:p-5">
      <div className="flex flex-wrap items-center gap-2">
        <Button variant="secondary" size="icon" className="h-10" aria-label="One year earlier" onClick={() => set(shiftYear(date, -1))}>
          <ChevronLeft className="h-4 w-4" />
        </Button>
        <Input key={date} type="date" aria-label="Show officers on this date" defaultValue={date} onBlur={(e) => e.target.value && e.target.value !== date && set(e.target.value)} onKeyDown={(e) => e.key === "Enter" && e.currentTarget.blur()} className="w-[160px]" />
        <Button variant="secondary" size="icon" className="h-10" aria-label="One year later" onClick={() => set(shiftYear(date, 1))}>
          <ChevronRight className="h-4 w-4" />
        </Button>
        {date !== today && (
          <Button variant="quiet" size="sm" onClick={() => onDate(null)}>
            Back to today
          </Button>
        )}
        <p className="w-full text-sm text-ink-soft sm:ml-auto sm:w-auto" aria-live="polite">
          {people ? `${people} officer${people === 1 ? "" : "s"} in office on ${fmtDate(date)}` : `No officers recorded on ${fmtDate(date)}`}
        </p>
      </div>
      {seated.length > 0 && (
        <div className="mt-6 gap-10 md:columns-2">
          {seated.map((c) => (
            <section key={c.committeeId} className="mb-7 break-inside-avoid">
              <div className="border-b-2 border-brand-700 pb-1.5">
                <CommitteeName db={db} id={c.committeeId} />
              </div>
              <ul>
                {c.holders.map(({ t, s }) => (
                  <li key={t.id} className="flex items-center gap-3 border-b border-line/70 py-2.5">
                    <Avatar name={officerName(db, t.officerId)} size={36} />
                    <div className="min-w-0 flex-1">
                      <Link href={profile(t)} className="text-[14.5px] font-medium text-ink hover:text-brand-700 hover:underline">
                        {officerName(db, t.officerId)}
                      </Link>
                      <div className="text-[13px] text-ink-soft">{refName(db, "positions", s.positionId)}</div>
                    </div>
                    <div className="shrink-0 text-right text-[12.5px] leading-snug text-ink-soft">
                      <div>Since {fmtDate(t.termStart, "MMM yyyy")}</div>
                      {t.termEnd && (
                        <div>
                          {t.termEnd > today ? "Ends" : "Until"} {fmtDate(t.termEnd, "MMM yyyy")}
                        </div>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </div>
      )}
    </div>
  );
}
