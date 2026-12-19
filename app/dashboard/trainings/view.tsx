"use client";

import Link from "next/link";
import { useMemo } from "react";
import { Eye, GraduationCap, Pencil, Plus, Trash2 } from "lucide-react";
import { useStore } from "@/lib/store";
import { useQueryState } from "@/lib/use-query-state";
import { pick } from "@/lib/filters";
import { liveOfficers, refName, refOptions } from "@/lib/queries";
import type { Paging, Training } from "@/lib/types";
import { fmtRange, fullName } from "@/lib/utils";
import { DataTable, FilterBar, FilterDateRange, FilterSelect, SearchBox, type Col } from "@/components/data-table";
import { modeLabel, TrainingStatusBadge } from "@/components/badges";
import { Button, EmptyState, Input, PageHeader, run, useConfirm } from "@/components/ui";

const KEYS = ["q", "from", "to", "venue", "type", "mode", "status", "attendee"] as const;

function VenueFilter() {
  const q = useQueryState();
  return <Input aria-label="Venue" placeholder="Venue contains…" key={q.get("venue")} defaultValue={q.get("venue")} onBlur={(e) => q.set({ venue: e.target.value.trim() || null })} onKeyDown={(e) => e.key === "Enter" && q.set({ venue: (e.target as HTMLInputElement).value.trim() || null })} className="w-[170px] text-[13px]" />;
}

export function TrainingsView({ paging }: { paging: Paging }) {
  const { db, can, actions } = useStore();
  const q = useQueryState();
  const confirm = useConfirm();
  const f = pick(q.get, KEYS);

  const columns = useMemo<Col<Training>[]>(
    () => [
      {
        id: "title",
        header: "Topic / title",
        sortable: true,
        cell: (t) => (
          <div className="min-w-[220px]">
            <Link href={`/dashboard/trainings/${t.id}`} className="font-medium text-ink hover:text-brand-700 hover:underline">
              {t.title}
            </Link>
            <div className="text-xs text-ink-soft">{t.organizer}</div>
          </div>
        ),
      },
      { id: "date", header: "Date", sortable: true, cell: (t) => <span className="whitespace-nowrap tabular-nums">{fmtRange(t.startDate, t.endDate)}</span> },
      { id: "type", header: "Type", sortable: true, cell: (t) => refName(db, "trainingTypes", t.trainingTypeId) },
      { id: "mode", header: "Mode and venue", cell: (t) => <div className="max-w-[220px]"><div className="text-[13px]">{modeLabel(t.mode)}</div><div className="truncate text-xs text-ink-soft">{t.venue}</div></div> },
      {
        id: "attendance",
        header: "Attendance",
        className: "whitespace-nowrap",
        sortable: true,
        cell: (t) => {
          const list = db.attendees.filter((a) => a.trainingId === t.id);
          const present = list.filter((a) => a.attendance === "PRESENT").length;
          return t.status === "COMPLETED" ? (
            <span className="tabular-nums"><strong className="font-semibold">{present}</strong> <span className="text-ink-soft">of {list.length} present</span></span>
          ) : (
            <span className="tabular-nums text-ink-soft">{list.length} registered</span>
          );
        },
      },
      { id: "status", header: "Status", sortable: true, cell: (t) => <TrainingStatusBadge status={t.status} /> },
      {
        id: "actions",
        header: "",
        className: "w-[1%] text-right",
        cell: (t) => (
          <div className="flex justify-end gap-0.5">
            <Link href={`/dashboard/trainings/${t.id}`} aria-label={`View ${t.title}`} className="rounded-md p-2 text-ink-soft hover:bg-brand-50 hover:text-brand-800">
              <Eye className="h-4 w-4" />
            </Link>
            {can("trainings.write") && (
              <>
                <Link href={`/dashboard/trainings/${t.id}/edit`} aria-label={`Edit ${t.title}`} className="rounded-md p-2 text-ink-soft hover:bg-brand-50 hover:text-brand-800">
                  <Pencil className="h-4 w-4" />
                </Link>
                <button
                  aria-label={`Delete ${t.title}`}
                  className="rounded-md p-2 text-ink-soft hover:bg-red-50 hover:text-red-700"
                  onClick={async () => {
                    if (await confirm({ title: "Delete this training?", message: <>“{t.title}” and its attendance list will be moved to the recycle bin. Only a Super Admin can restore it.</>, confirmLabel: "Delete training" }))
                      run(() => actions.deleteTraining(t.id), "Training moved to the recycle bin");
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

  const officerOptions = liveOfficers(db)
    .sort((a, b) => fullName(a, "last").localeCompare(fullName(b, "last")))
    .map((o) => ({ value: o.id, label: fullName(o, "last") }));

  return (
    <>
      <PageHeader
        title="Trainings"
        description="Past, current, and scheduled trainings and seminars, with attendance."
        actions={
          can("trainings.write") && (
            <Link href="/dashboard/trainings/new">
              <Button>
                <Plus className="h-4 w-4" /> Schedule training
              </Button>
            </Link>
          )
        }
      />
      <div className="rounded-lg border border-line bg-white">
        <FilterBar
          keys={[...KEYS]}
          moreKeys={["mode", "attendee", "venue", "from", "to"]}
          more={
            <>
              <FilterSelect param="mode" label="Modes" options={[{ value: "F2F", label: "Face-to-face" }, { value: "VIRTUAL", label: "Virtual" }]} />
              <FilterSelect param="attendee" label="Attendees" options={officerOptions} />
              <VenueFilter />
              <FilterDateRange label="Date" />
            </>
          }
        >
          <SearchBox placeholder="Search topic, organizer, or speaker" />
          <FilterSelect param="status" label="Statuses" options={[{ value: "UPCOMING", label: "Upcoming" }, { value: "COMPLETED", label: "Completed" }, { value: "CANCELLED", label: "Cancelled" }]} />
          <FilterSelect param="type" label="Types" options={refOptions(db.trainingTypes, f.type)} />
        </FilterBar>
        <DataTable
          rows={db.trainings}
          paging={paging}
          columns={columns}
          getRowId={(t) => t.id}
          defaultSort={{ id: "date", desc: true }}
          empty={
            <EmptyState icon={GraduationCap} title="No trainings match these filters" action={can("trainings.write") && <Link href="/dashboard/trainings/new"><Button variant="secondary">Schedule training</Button></Link>}>
              Try a wider date range or clear some filters.
            </EmptyState>
          }
        />
      </div>
    </>
  );
}
