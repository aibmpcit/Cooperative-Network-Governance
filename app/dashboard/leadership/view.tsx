"use client";

import Link from "next/link";
import { useMemo } from "react";
import { FileBarChart2, Landmark } from "lucide-react";
import { useStore } from "@/lib/store";
import { useQueryState } from "@/lib/use-query-state";
import { pick } from "@/lib/filters";
import { refName, refOptions } from "@/lib/queries";
import { buildSuccession } from "@/lib/succession";
import type { OfficerTerm, Paging } from "@/lib/types";
import { fmtDate, fullName, todayStr } from "@/lib/utils";
import { DataTable, FilterBar, FilterDateRange, FilterSelect, SearchBox, type Col } from "@/components/data-table";
import { CurrentMarker, StatusBadge } from "@/components/badges";
import { Button, EmptyState, PageHeader, Segmented } from "@/components/ui";
import { RosterOnDate, SuccessionTimeline } from "./succession";

const KEYS = ["q", "committee", "position", "branch", "from", "to", "termStatus", "status"] as const;

const MORE = ["branch", "termStatus", "status", "from", "to"];

export function LeadershipView({ paging, officerCount }: { paging: Paging; officerCount: number }) {
  const { db } = useStore();
  const q = useQueryState();
  const f = pick(q.get, KEYS);
  const view = q.get("view") || "chart";
  const terms = db.terms;
  const today = todayStr();
  const asOf = /^\d{4}-(0[1-9]|1[0-2])-(0[1-9]|[12]\d|3[01])$/.test(q.get("asof")) ? q.get("asof") : today;
  const committees = useMemo(
    () => buildSuccession(terms, db.committees.map((c) => c.id), db.positions.map((p) => p.id), today),
    [terms, db.committees, db.positions, today],
  );
  const complete = !["q", ...MORE].some((k) => q.get(k));

  const heading =
    f.position && f.committee
      ? `${refName(db, "positions", f.position)}, ${refName(db, "committees", f.committee)}`
      : f.committee
        ? refName(db, "committees", f.committee)
        : f.position
          ? `${refName(db, "positions", f.position)}, all committees`
          : "All committees";

  const columns = useMemo<Col<OfficerTerm>[]>(
    () => [
      {
        id: "officer",
        header: "Officer",
        sortable: true,
        cell: (t) => {
          const o = db.officers.find((x) => x.id === t.officerId)!;
          return (
            <Link href={`/dashboard/officers/${o.id}?tab=timeline`} className="font-medium hover:text-brand-700 hover:underline">
              {fullName(o, "last")}
            </Link>
          );
        },
      },
      { id: "position", header: "Position", sortable: true, cell: (t) => refName(db, "positions", t.positionId) },
      { id: "committee", header: "Committee", sortable: true, cell: (t) => refName(db, "committees", t.committeeId) },
      { id: "role", header: "Committee role", cell: (t) => (t.committeeRoleId ? refName(db, "committeeRoles", t.committeeRoleId) : "—") },
      { id: "branch", header: "Branch", sortable: true, cell: (t) => refName(db, "branches", t.branchId) },
      { id: "start", header: "Term start", sortable: true, cell: (t) => <span className="tabular-nums">{fmtDate(t.termStart)}</span> },
      { id: "end", header: "Term end", sortable: true, cell: (t) => <span className="tabular-nums">{t.termEnd ? fmtDate(t.termEnd) : "Present"}</span> },
      {
        id: "state",
        header: "Status",
        cell: (t) => (t.isCurrent ? <CurrentMarker /> : <StatusBadge status={db.officers.find((o) => o.id === t.officerId)!.status} />),
      },
    ],
    [db],
  );

  const reportHref = `/dashboard/reports?report=leadership${["committee", "position", "branch", "from", "to"].map((k) => (q.get(k) ? `&${k}=${q.get(k)}` : "")).join("")}`;

  return (
    <>
      <PageHeader
        title="Leadership history"
        description="Everyone who has held a position or committee seat, and who came after them."
        actions={
          <Link href={reportHref}>
            <Button variant="secondary">
              <FileBarChart2 className="h-4 w-4" /> Export as report
            </Button>
          </Link>
        }
      />
      <div className="rounded-lg border border-line bg-white">
        <FilterBar
          keys={[...KEYS]}
          moreKeys={MORE}
          more={
            <>
              <FilterSelect param="branch" label="Branches" options={refOptions(db.branches, f.branch)} />
              <FilterSelect param="termStatus" label="Terms" options={[{ value: "current", label: "Current terms" }, { value: "ended", label: "Ended terms" }]} />
              <FilterSelect param="status" label="Officer statuses" options={[{ value: "ACTIVE", label: "Active officers" }, { value: "INACTIVE", label: "Inactive officers" }]} />
              <FilterDateRange label="Served between" />
            </>
          }
        >
          <SearchBox placeholder="Search officer name or ID" />
          <FilterSelect param="committee" label="Committees" options={refOptions(db.committees, f.committee)} />
          <FilterSelect param="position" label="Positions" options={refOptions(db.positions, f.position)} />
        </FilterBar>
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-line px-5 py-3">
          <div>
            <h2 className="font-serif text-lg font-semibold text-ink">{heading}</h2>
            <p className="text-[13px] text-ink-soft">
              {paging.total} term{paging.total === 1 ? "" : "s"}, {officerCount} officer{officerCount === 1 ? "" : "s"}
            </p>
          </div>
          <Segmented
            label="View"
            size="sm"
            value={view}
            onChange={(v) => q.set({ view: v === "chart" ? null : v, asof: null })}
            options={[
              { value: "chart", label: "Timeline" },
              { value: "roster", label: "On a date" },
              { value: "table", label: "Table" },
            ]}
          />
        </div>
        {terms.length === 0 ? (
          <EmptyState icon={Landmark} title="No terms match these filters">Try a wider date range or clear some filters.</EmptyState>
        ) : view === "chart" ? (
          <SuccessionTimeline db={db} committees={committees} complete={complete} />
        ) : view === "roster" ? (
          <RosterOnDate db={db} committees={committees} date={asOf} onDate={(d) => q.set({ asof: d })} />
        ) : (
          <DataTable rows={terms} paging={paging} columns={columns} getRowId={(t) => t.id} defaultSort={{ id: "start" }} empty={null} pageSize={25} />
        )}
      </div>
    </>
  );
}
