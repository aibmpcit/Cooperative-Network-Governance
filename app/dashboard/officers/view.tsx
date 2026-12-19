"use client";

import Link from "next/link";
import { useMemo } from "react";
import { Eye, Pencil, Plus, Trash2, Users } from "lucide-react";
import { useStore } from "@/lib/store";
import { useQueryState } from "@/lib/use-query-state";
import { pick } from "@/lib/filters";
import { latestTerm, refName, refOptions, termLabel } from "@/lib/queries";
import type { Officer, Paging } from "@/lib/types";
import { fmtDate, fullName } from "@/lib/utils";
import { DataTable, FilterBar, FilterDateRange, FilterSelect, SearchBox, type Col } from "@/components/data-table";
import { StatusBadge } from "@/components/badges";
import { Avatar, Button, EmptyState, PageHeader, run, useConfirm } from "@/components/ui";

const KEYS = ["q", "position", "committee", "branch", "unit", "status", "from", "to"] as const;

export function OfficersView({ paging }: { paging: Paging }) {
  const { db, can, actions } = useStore();
  const q = useQueryState();
  const confirm = useConfirm();
  const f = pick(q.get, KEYS);

  const columns = useMemo<Col<Officer>[]>(
    () => [
      {
        id: "name",
        header: "Officer",
        sortable: true,
        cell: (o) => (
          <Link href={`/dashboard/officers/${o.id}`} className="group flex items-center gap-3">
            <Avatar name={fullName(o)} src={o.photo} size={34} />
            <span className="min-w-0">
              <span className="block font-medium text-ink group-hover:text-brand-700 group-hover:underline">{fullName(o, "last")}</span>
              <span className="block text-xs text-ink-soft">{o.officerNo}</span>
            </span>
          </Link>
        ),
      },
      {
        id: "assignment",
        header: "Current or last assignment",
        cell: (o) => {
          const t = latestTerm(db, o.id);
          if (!t) return <span className="text-stone-400">No terms recorded</span>;
          return (
            <div>
              <div className="text-[13.5px]">{termLabel(db, t)}</div>
              <div className="text-xs text-ink-soft">{t.isCurrent ? `Since ${fmtDate(t.termStart, "MMM yyyy")}` : `Until ${fmtDate(t.termEnd, "MMM yyyy")}`}</div>
            </div>
          );
        },
      },
      {
        id: "branch",
        header: "Branch",
        cell: (o) => <span className="text-[13.5px]">{refName(db, "branches", latestTerm(db, o.id)?.branchId)}</span>,
      },
      { id: "status", header: "Status", sortable: true, cell: (o) => <StatusBadge status={o.status} /> },
      {
        id: "actions",
        header: "",
        className: "w-[1%] text-right",
        cell: (o) => (
          <div className="flex justify-end gap-0.5">
            <Link href={`/dashboard/officers/${o.id}`} aria-label={`View ${fullName(o)}`} className="rounded-md p-2 text-ink-soft hover:bg-brand-50 hover:text-brand-800">
              <Eye className="h-4 w-4" />
            </Link>
            {can("officers.write") && (
              <>
                <Link href={`/dashboard/officers/${o.id}/edit`} aria-label={`Edit ${fullName(o)}`} className="rounded-md p-2 text-ink-soft hover:bg-brand-50 hover:text-brand-800">
                  <Pencil className="h-4 w-4" />
                </Link>
                <button
                  aria-label={`Delete ${fullName(o)}`}
                  className="rounded-md p-2 text-ink-soft hover:bg-red-50 hover:text-red-700"
                  onClick={async () => {
                    if (
                      await confirm({
                        title: "Delete this officer?",
                        message: (
                          <>
                            <strong>{fullName(o)}</strong> ({o.officerNo}) will be moved to the recycle bin and hidden from lists and reports. Only a Super Admin can restore it.
                          </>
                        ),
                        confirmLabel: "Delete officer",
                      })
                    )
                      run(() => actions.deleteOfficer(o.id), "Officer moved to the recycle bin");
                  }}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </>
            )}
          </div>
        ),
      },
    ],
    [db, can, actions, confirm],
  );

  return (
    <>
      <PageHeader
        title="Officers"
        description="Every officer of the cooperative, past and present. Filters look at all of an officer's terms, not only the current one."
        actions={
          can("officers.write") && (
            <Link href="/dashboard/officers/new">
              <Button>
                <Plus className="h-4 w-4" /> Add officer
              </Button>
            </Link>
          )
        }
      />
      <div className="rounded-lg border border-line bg-white">
        <FilterBar
          keys={[...KEYS]}
          moreKeys={["branch", "unit", "from", "to"]}
          more={
            <>
              <FilterSelect param="branch" label="Branches" options={refOptions(db.branches, f.branch)} />
              <FilterSelect param="unit" label="Units" options={refOptions(db.units, f.unit)} />
              <FilterDateRange label="Served between" />
            </>
          }
        >
          <SearchBox placeholder="Search name or Officer ID No." />
          <FilterSelect param="position" label="Positions" options={refOptions(db.positions, f.position)} />
          <FilterSelect param="committee" label="Committees" options={refOptions(db.committees, f.committee)} />
          <FilterSelect param="status" label="Statuses" options={[{ value: "ACTIVE", label: "Active" }, { value: "INACTIVE", label: "Inactive" }]} />
        </FilterBar>
        <DataTable
          rows={db.officers}
          paging={paging}
          columns={columns}
          getRowId={(o) => o.id}
          defaultSort={{ id: "name" }}
          empty={
            <EmptyState icon={Users} title="No officers match these filters" action={can("officers.write") && <Link href="/dashboard/officers/new"><Button variant="secondary">Add officer</Button></Link>}>
              Try a different name, or clear some filters.
            </EmptyState>
          }
        />
      </div>
    </>
  );
}
