"use client";

import Link from "next/link";
import { addDays, format, formatDistanceToNowStrict, parseISO } from "date-fns";
import { CalendarClock, GraduationCap, UserX } from "lucide-react";
import { useStore } from "@/lib/store";
import { liveOfficers, liveTerms, liveTrainings, officerName, refName, termLabel } from "@/lib/queries";
import type { AuditAction, DB } from "@/lib/types";
import { fmtDate, fmtRange, fullName, todayStr } from "@/lib/utils";
import { HBarChart, VBarChart, type Datum } from "@/components/charts";
import { ActionBadge, actionLabel, modeLabel, TrainingStatusBadge } from "@/components/badges";
import { Avatar, EmptyState, PageHeader, Panel, StatStrip } from "@/components/ui";

const panelLink = "text-[13px] font-medium text-brand-700 hover:underline";

type AuditCounts = { action: AuditAction; count: number }[];

function countBy<T>(items: T[], key: (t: T) => string): Datum[] {
  const m = new Map<string, number>();
  for (const i of items) m.set(key(i), (m.get(key(i)) ?? 0) + 1);
  return [...m.entries()].map(([label, value]) => ({ label, value })).sort((a, b) => b.value - a.value);
}

function officerStats(db: DB) {
  const officers = liveOfficers(db);
  const current = new Set(liveTerms(db).filter((t) => t.isCurrent).map((t) => t.officerId));
  return {
    total: officers.length,
    active: officers.filter((o) => o.status === "ACTIVE").length,
    inactive: officers.filter((o) => o.status === "INACTIVE").length,
    historical: officers.filter((o) => !current.has(o.id)).length,
  };
}

function trainingStats(db: DB) {
  const t = liveTrainings(db);
  const today = todayStr();
  const year = today.slice(0, 4);
  return {
    upcoming: t.filter((x) => x.status === "UPCOMING" && x.startDate >= today),
    completed: t.filter((x) => x.status === "COMPLETED"),
    completedThisYear: t.filter((x) => x.status === "COMPLETED" && x.startDate.startsWith(year)),
  };
}

function greeting() {
  const h = new Date().getHours();
  return h < 12 ? "Good morning" : h < 18 ? "Good afternoon" : "Good evening";
}

/* ───────────── Shared panels ───────────── */

function CommitteesPanel({ db }: { db: DB }) {
  const current = liveTerms(db).filter((t) => t.isCurrent);
  const rows = db.committees.map((c) => ({ c, members: current.filter((t) => t.committeeId === c.id) })).filter((x) => x.c.active || x.members.length);
  return (
    <Panel title="Who leads each committee" actions={<Link href="/dashboard/leadership?view=roster" className={panelLink}>See everyone in office</Link>} bodyClassName="p-0">
      <ul>
        {rows.map(({ c, members }) => {
          const chair = members.find((m) => refName(db, "positions", m.positionId) === "Chairperson");
          return (
            <li key={c.id} className="flex items-center gap-3 border-b border-line/70 px-5 py-2.5 last:border-0">
              {chair ? <Avatar name={officerName(db, chair.officerId)} size={36} /> : <span aria-hidden className="h-9 w-9 shrink-0 rounded-full border border-dashed border-stone-400" />}
              <div className="min-w-0 flex-1">
                {chair ? (
                  <Link href={`/dashboard/officers/${chair.officerId}`} className="text-[14px] font-medium text-ink hover:text-brand-700 hover:underline">
                    {officerName(db, chair.officerId)}
                  </Link>
                ) : (
                  <span className="text-[14px] text-ink-soft">No current chairperson</span>
                )}
                <div className="text-[13px] text-ink-soft">
                  <Link href={`/dashboard/leadership?committee=${c.id}`} className="hover:text-brand-700 hover:underline">
                    {c.name}
                  </Link>
                </div>
              </div>
              <span className="shrink-0 text-[13px] tabular-nums text-ink-soft">
                {members.length} officer{members.length === 1 ? "" : "s"}
              </span>
            </li>
          );
        })}
      </ul>
    </Panel>
  );
}

function EndingTermsPanel({ db }: { db: DB }) {
  const today = todayStr();
  const in60 = format(addDays(new Date(), 60), "yyyy-MM-dd");
  const ending = liveTerms(db)
    .filter((t) => t.isCurrent && t.termEnd && t.termEnd >= today && t.termEnd <= in60)
    .sort((a, b) => a.termEnd!.localeCompare(b.termEnd!));
  return (
    <Panel title="Terms ending within 60 days" bodyClassName="p-0">
      {ending.length === 0 ? (
        <EmptyState icon={CalendarClock} title="No terms end in the next 60 days" />
      ) : (
        <ul>
          {ending.map((t) => (
            <li key={t.id} className="flex items-center justify-between gap-4 border-b border-line/70 px-5 py-3 last:border-0">
              <div className="min-w-0">
                <Link href={`/dashboard/officers/${t.officerId}?tab=timeline`} className="text-[14px] font-medium text-ink hover:text-brand-700 hover:underline">
                  {officerName(db, t.officerId)}
                </Link>
                <div className="text-xs text-ink-soft">{termLabel(db, t)}</div>
              </div>
              <div className="shrink-0 text-right">
                <div className="text-[13px] font-medium text-ink">{fmtDate(t.termEnd)}</div>
                <div suppressHydrationWarning className="text-xs text-ochre-700">in {formatDistanceToNowStrict(parseISO(t.termEnd!))}</div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Panel>
  );
}

/* ───────────── Super Admin ───────────── */

function SuperAdminDashboard({ db, audit }: { db: DB; audit: AuditCounts }) {
  const s = officerStats(db);
  const tr = trainingStats(db);
  const current = liveTerms(db).filter((t) => t.isCurrent);
  const auditSummary = audit.map((a) => ({ label: actionLabel(a.action), value: a.count }));
  const weekTotal = audit.reduce((sum, a) => sum + a.count, 0);

  return (
    <div className="space-y-6">
      <StatStrip
        items={[
          { label: "Total officers", value: s.total, href: "/dashboard/officers" },
          { label: "Active", value: s.active, href: "/dashboard/officers?status=ACTIVE" },
          { label: "Inactive", value: s.inactive, href: "/dashboard/officers?status=INACTIVE" },
          { label: "Former officers", value: s.historical, note: "No current term" },
          { label: "Upcoming trainings", value: tr.upcoming.length, href: "/dashboard/trainings?status=UPCOMING" },
          { label: "Completed trainings", value: tr.completed.length, href: "/dashboard/trainings?status=COMPLETED" },
        ]}
      />
      <div className="grid gap-6 xl:grid-cols-[3fr_2fr]">
        <CommitteesPanel db={db} />
        <div className="grid content-start gap-6">
          <Panel title="Officers per position" description="Current terms only">
            <HBarChart data={countBy(current, (t) => refName(db, "positions", t.positionId))} />
          </Panel>
          <Panel title="Officers per branch" description="Current terms only">
            <HBarChart data={countBy(current, (t) => refName(db, "branches", t.branchId))} />
          </Panel>
        </div>
      </div>
      <div className="grid gap-6 xl:grid-cols-[3fr_2fr]">
        <Panel title="Recent activity" description="Sign-ins and sign-outs are in the audit trail" actions={<Link href="/dashboard/audit" className={panelLink}>Open audit trail</Link>} bodyClassName="p-0">
          {db.auditLogs.length === 0 ? (
            <EmptyState title="No changes yet">Added, edited, and deleted records will show here.</EmptyState>
          ) : (
            <ul>
              {db.auditLogs.map((l) => (
                <li key={l.id} className="flex items-start gap-4 border-b border-line/70 px-5 py-3 last:border-0">
                  <div className="min-w-0 flex-1">
                    <div className="text-[14px] text-ink">{l.description}</div>
                    <div suppressHydrationWarning className="mt-0.5 text-[13px] text-ink-soft">
                      {l.userName}, {formatDistanceToNowStrict(parseISO(l.createdAt), { addSuffix: true })}
                    </div>
                  </div>
                  <ActionBadge action={l.action} />
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <div className="grid content-start gap-6">
          <EndingTermsPanel db={db} />
          <Panel title="Audit trail, last 7 days" description={`${weekTotal} logged action${weekTotal === 1 ? "" : "s"}`}>
            <HBarChart data={auditSummary} unit="action" />
          </Panel>
        </div>
      </div>
    </div>
  );
}

/* ───────────── Board Secretary ───────────── */

function GovernanceDashboard({ db }: { db: DB }) {
  const s = officerStats(db);
  const terms = liveTerms(db);
  const current = terms.filter((t) => t.isCurrent);
  const today = todayStr();
  const changes = terms
    .map((t) => ({ t, date: !t.isCurrent && t.termEnd ? t.termEnd : t.termStart, kind: !t.isCurrent && t.termEnd ? "Ended" : "Started" }))
    .filter((x) => x.date <= today)
    .sort((a, b) => b.date.localeCompare(a.date))
    .slice(0, 8);

  return (
    <div className="space-y-6">
      <StatStrip
        items={[
          { label: "Total officers", value: s.total, href: "/dashboard/officers" },
          { label: "Active officers", value: s.active, href: "/dashboard/officers?status=ACTIVE" },
          { label: "Inactive officers", value: s.inactive, href: "/dashboard/officers?status=INACTIVE" },
        ]}
      />
      <div className="grid gap-6 xl:grid-cols-2">
        <CommitteesPanel db={db} />
        <div className="grid content-start gap-6">
          <EndingTermsPanel db={db} />
          <Panel title="Position distribution" description="Current terms only">
            <HBarChart data={countBy(current, (t) => refName(db, "positions", t.positionId))} />
          </Panel>
        </div>
      </div>
      <Panel title="Recent term changes" actions={<Link href="/dashboard/leadership" className={panelLink}>Leadership history</Link>} bodyClassName="p-0">
        <ul>
          {changes.map(({ t, date, kind }) => (
            <li key={t.id + kind} className="flex items-center gap-4 border-b border-line/70 px-5 py-3 last:border-0">
              <span className={kind === "Started" ? "w-16 shrink-0 text-xs font-medium text-brand-700" : "w-16 shrink-0 text-xs font-medium text-ink-soft"}>{kind}</span>
              <div className="min-w-0 flex-1">
                <div className="text-[13.5px] text-ink">{officerName(db, t.officerId)}</div>
                <div className="text-xs text-ink-soft">{termLabel(db, t)}</div>
              </div>
              <span className="shrink-0 text-xs text-ink-soft">{fmtDate(date)}</span>
            </li>
          ))}
        </ul>
      </Panel>
    </div>
  );
}

/* ───────────── HR Development Specialist ───────────── */

function TrainingDashboard({ db }: { db: DB }) {
  const tr = trainingStats(db);
  const today = todayStr();
  const in30 = format(addDays(new Date(), 30), "yyyy-MM-dd");
  const year = today.slice(0, 4);
  const upcoming30 = tr.upcoming.filter((t) => t.startDate <= in30).sort((a, b) => a.startDate.localeCompare(b.startDate));
  const yearTrainings = liveTrainings(db).filter((t) => t.startDate.startsWith(year) && t.status === "COMPLETED");
  const present = db.attendees.filter((a) => a.attendance === "PRESENT");
  const perTraining = yearTrainings.map((t) => ({ label: t.title, value: present.filter((a) => a.trainingId === t.id).length }));
  const perMonth = Array.from({ length: 12 }, (_, m) => {
    const prefix = `${year}-${String(m + 1).padStart(2, "0")}`;
    const ids = new Set(yearTrainings.filter((t) => t.startDate.startsWith(prefix)).map((t) => t.id));
    return { label: format(new Date(Number(year), m, 1), "MMM"), value: present.filter((a) => ids.has(a.trainingId)).length };
  });
  const attendedIds = new Set(present.filter((a) => yearTrainings.some((t) => t.id === a.trainingId)).map((a) => a.officerId));
  const noTraining = liveOfficers(db).filter((o) => o.status === "ACTIVE" && !attendedIds.has(o.id));

  return (
    <div className="space-y-6">
      <StatStrip
        items={[
          { label: "Upcoming in 30 days", value: upcoming30.length },
          { label: `Completed in ${year}`, value: tr.completedThisYear.length },
          { label: `Attendances in ${year}`, value: perMonth.reduce((s, d) => s + d.value, 0), note: "Officers marked present" },
        ]}
      />
      <div className="grid gap-6 xl:grid-cols-[2fr_3fr]">
        <Panel title="Upcoming trainings" description="Next 30 days" actions={<Link href="/dashboard/trainings/new" className={panelLink}>Schedule a training</Link>} bodyClassName="p-0">
          {upcoming30.length === 0 ? (
            <EmptyState icon={GraduationCap} title="Nothing scheduled in the next 30 days" />
          ) : (
            <ul>
              {upcoming30.map((t) => (
                <li key={t.id} className="border-b border-line/70 px-5 py-3.5 last:border-0">
                  <Link href={`/dashboard/trainings/${t.id}`} className="text-[14px] font-medium text-ink hover:text-brand-700 hover:underline">
                    {t.title}
                  </Link>
                  <div className="mt-0.5 text-xs text-ink-soft">
                    {fmtRange(t.startDate, t.endDate)} — {modeLabel(t.mode)}, {t.venue}
                  </div>
                  <div className="mt-1 text-xs text-ink-soft">{db.attendees.filter((a) => a.trainingId === t.id).length} officers registered</div>
                </li>
              ))}
            </ul>
          )}
        </Panel>
        <Panel title="Attendance per training" description={`Completed trainings in ${year}, officers present`}>
          <HBarChart data={perTraining} unit="attendee" />
        </Panel>
      </div>
      <div className="grid gap-6 xl:grid-cols-[3fr_2fr]">
        <Panel title="Attendance per month" description={`Officers present at completed trainings, ${year}`}>
          <VBarChart data={perMonth} unit="attendee" />
        </Panel>
        <Panel title={`No training attended in ${year}`} description="Active officers only" bodyClassName="p-0">
          {noTraining.length === 0 ? (
            <EmptyState icon={UserX} title="Every active officer has attended a training this year" />
          ) : (
            <ul className="max-h-[280px] overflow-y-auto">
              {noTraining.map((o) => (
                <li key={o.id} className="flex justify-between border-b border-line/70 px-5 py-2.5 text-[13.5px] last:border-0">
                  <span>{fullName(o, "last")}</span>
                  <span className="text-xs text-ink-soft">{o.officerNo}</span>
                </li>
              ))}
            </ul>
          )}
        </Panel>
      </div>
      <Panel title="Recently completed" bodyClassName="p-0">
        <ul>
          {[...tr.completed]
            .sort((a, b) => b.startDate.localeCompare(a.startDate))
            .slice(0, 4)
            .map((t) => (
              <li key={t.id} className="flex items-center justify-between gap-4 border-b border-line/70 px-5 py-3 last:border-0">
                <Link href={`/dashboard/trainings/${t.id}`} className="text-[13.5px] text-ink hover:text-brand-700 hover:underline">
                  {t.title}
                </Link>
                <div className="flex shrink-0 items-center gap-3">
                  <span className="text-xs text-ink-soft">{fmtDate(t.startDate)}</span>
                  <TrainingStatusBadge status={t.status} />
                </div>
              </li>
            ))}
        </ul>
      </Panel>
    </div>
  );
}

export function DashboardView({ audit }: { audit: AuditCounts }) {
  const { db, user, role } = useStore();
  const first = user.fullName.split(" ")[0];
  const view = role === "SUPER_ADMIN" ? "full" : role === "BOARD_SECRETARY" ? "governance" : "training";
  return (
    <>
      <PageHeader
        title={`${greeting()}, ${first}`}
        description={
          view === "full"
            ? "An overview of officers, trainings, and system activity."
            : view === "governance"
              ? "Officer standing, committees, and upcoming term changes."
              : "Training schedule and officer participation."
        }
      />
      {view === "full" && <SuperAdminDashboard db={db} audit={audit} />}
      {view === "governance" && <GovernanceDashboard db={db} />}
      {view === "training" && <TrainingDashboard db={db} />}
    </>
  );
}
