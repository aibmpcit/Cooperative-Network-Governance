"use client";

import { RotateCcw, Trash2 } from "lucide-react";
import { useStore } from "@/lib/store";
import { useQueryState } from "@/lib/use-query-state";
import { fmtDate, fmtDateTime, fullName } from "@/lib/utils";
import { Button, EmptyState, PageHeader, run, Tabs, useConfirm } from "@/components/ui";

const KINDS = ["officers", "trainings", "users"] as const;
type Kind = (typeof KINDS)[number];

export function RecycleBinView() {
  const { db, actions } = useStore();
  const q = useQueryState();
  const confirm = useConfirm();
  const tab: Kind = KINDS.find((k) => k === q.get("tab")) ?? "officers";
  const who = (id: string | null) => db.users.find((u) => u.id === id)?.fullName ?? "Unknown";

  const lists = {
    officers: db.officers.filter((o) => o.deletedAt).map((o) => ({ id: o.id, title: fullName(o, "last"), sub: o.officerNo, deletedAt: o.deletedAt!, deletedBy: o.deletedBy, restore: () => actions.restoreOfficer(o.id) })),
    trainings: db.trainings.filter((t) => t.deletedAt).map((t) => ({ id: t.id, title: t.title, sub: fmtDate(t.startDate), deletedAt: t.deletedAt!, deletedBy: t.deletedBy, restore: () => actions.restoreTraining(t.id) })),
    users: db.users.filter((u) => u.deletedAt).map((u) => ({ id: u.id, title: u.fullName, sub: u.username, deletedAt: u.deletedAt!, deletedBy: u.deletedBy, restore: () => actions.restoreUser(u.id) })),
  };
  const items = [...lists[tab]].sort((a, b) => b.deletedAt.localeCompare(a.deletedAt));
  const noun = { officers: "officer", trainings: "training", users: "user" }[tab];

  return (
    <>
      <PageHeader title="Recycle bin" description="Deleted records are never removed from the database. They stay here, hidden from lists and reports, until restored." />
      <div className="rounded-lg border border-line bg-white">
        <div className="px-4 pt-3">
          <Tabs
            value={tab}
            onChange={(v) => q.set({ tab: v === "officers" ? null : v })}
            tabs={[
              { value: "officers", label: "Officers", count: lists.officers.length },
              { value: "trainings", label: "Trainings", count: lists.trainings.length },
              { value: "users", label: "Users", count: lists.users.length },
            ]}
          />
        </div>
        {items.length === 0 ? (
          <EmptyState icon={Trash2} title={`No deleted ${noun}s`}>Deleted {noun}s will appear here with who deleted them and when.</EmptyState>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-sm">
              <thead>
                <tr className="border-b border-line bg-stone-50/70 text-left text-[12.5px] text-ink-soft">
                  <th className="px-5 py-2.5 font-semibold">Record</th>
                  <th className="px-5 py-2.5 font-semibold">Deleted by</th>
                  <th className="px-5 py-2.5 font-semibold">Deleted on</th>
                  <th className="w-[1%] px-5 py-2.5" />
                </tr>
              </thead>
              <tbody>
                {items.map((i) => (
                  <tr key={i.id} className="border-b border-line/70 last:border-0">
                    <td className="px-5 py-3">
                      <div className="font-medium">{i.title}</div>
                      <div className="text-xs text-ink-soft">{i.sub}</div>
                    </td>
                    <td className="px-5 py-3">{who(i.deletedBy)}</td>
                    <td className="px-5 py-3 tabular-nums text-ink-soft">{fmtDateTime(i.deletedAt)}</td>
                    <td className="px-5 py-3">
                      <Button
                        size="sm"
                        variant="secondary"
                        onClick={async () => {
                          if (await confirm({ title: `Restore this ${noun}?`, message: `${i.title} will return to normal lists, dropdowns, and reports.`, confirmLabel: "Restore", tone: "primary" }))
                            run(i.restore, `${noun[0]!.toUpperCase() + noun.slice(1)} restored`);
                        }}
                      >
                        <RotateCcw className="h-3.5 w-3.5" /> Restore
                      </Button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </>
  );
}
