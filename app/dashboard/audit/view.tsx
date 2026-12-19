"use client";

import { useMemo, useState } from "react";
import { ScrollText } from "lucide-react";
import { useStore } from "@/lib/store";
import { AUDIT_ACTIONS, AUDIT_MODULES, type AuditLog, type Paging } from "@/lib/types";
import { fmtDateTime } from "@/lib/utils";
import { DataTable, FilterBar, FilterDateRange, FilterSelect, SearchBox, type Col } from "@/components/data-table";
import { ActionBadge, actionLabel } from "@/components/badges";
import { DetailList, EmptyState, Modal, PageHeader } from "@/components/ui";

const KEYS = ["q", "user", "action", "module", "from", "to"];

const show = (v: unknown) => (v === null || v === undefined || v === "" ? "—" : typeof v === "object" ? JSON.stringify(v) : String(v));

function DiffTable({ log }: { log: AuditLog }) {
  const keys = [...new Set([...Object.keys(log.oldValues ?? {}), ...Object.keys(log.newValues ?? {})])];
  if (!keys.length) return <p className="text-sm text-ink-soft">No field values were recorded for this action.</p>;
  return (
    <div className="overflow-x-auto rounded-md border border-line">
      <table className="w-full text-[13px]">
        <thead>
          <tr className="border-b border-line bg-stone-50 text-left text-[12px] text-ink-soft">
            <th className="px-3 py-2 font-semibold">Field</th>
            <th className="px-3 py-2 font-semibold">Old value</th>
            <th className="px-3 py-2 font-semibold">New value</th>
          </tr>
        </thead>
        <tbody>
          {keys.map((k) => (
            <tr key={k} className="border-b border-line/70 align-top last:border-0">
              <td className="px-3 py-2 font-medium text-ink">{k}</td>
              <td className="break-all px-3 py-2 text-red-800">{log.oldValues ? <del className="decoration-red-300">{show(log.oldValues[k])}</del> : "—"}</td>
              <td className="break-all bg-brand-50/50 px-3 py-2 text-brand-900">{log.newValues ? show(log.newValues[k]) : "—"}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function AuditView({ paging }: { paging: Paging }) {
  const { db } = useStore();
  const [open, setOpen] = useState<AuditLog | null>(null);

  const columns = useMemo<Col<AuditLog>[]>(
    () => [
      { id: "when", header: "Date and time", sortable: true, cell: (l) => <span className="whitespace-nowrap text-[13px] tabular-nums">{fmtDateTime(l.createdAt)}</span> },
      { id: "user", header: "User", sortable: true, cell: (l) => <span className="whitespace-nowrap text-[13px]">{l.userName}</span> },
      { id: "action", header: "Action", sortable: true, cell: (l) => <ActionBadge action={l.action} /> },
      { id: "module", header: "Module", sortable: true, cell: (l) => <span className="text-[13px]">{l.module}</span> },
      {
        id: "desc",
        header: "Description",
        cell: (l) => (
          <button onClick={() => setOpen(l)} className="text-left text-[13px] text-ink hover:text-brand-700 hover:underline">
            {l.description}
          </button>
        ),
      },
      { id: "ip", header: "IP address", cell: (l) => <code className="text-xs text-ink-soft">{l.ipAddress}</code> },
    ],
    [],
  );

  return (
    <>
      <PageHeader title="Audit trail" description="Every sign-in, change, deletion, restore, and export. Entries are append-only and can't be edited or deleted. Select a description to see what changed." />
      <div className="rounded-lg border border-line bg-white">
        <FilterBar keys={KEYS}>
          <SearchBox placeholder="Search description or record ID" />
          <FilterSelect param="user" label="Users" options={db.users.map((u) => ({ value: u.id, label: u.fullName }))} />
          <FilterSelect param="action" label="Actions" options={AUDIT_ACTIONS.map((a) => ({ value: a, label: actionLabel(a) }))} />
          <FilterSelect param="module" label="Modules" options={AUDIT_MODULES.map((m) => ({ value: m, label: m }))} />
          <FilterDateRange label="Date" />
        </FilterBar>
        <DataTable rows={db.auditLogs} paging={paging} columns={columns} getRowId={(l) => l.id} defaultSort={{ id: "when", desc: true }} pageSize={25} empty={<EmptyState icon={ScrollText} title="No log entries match these filters" />} />
      </div>
      <Modal open={!!open} onClose={() => setOpen(null)} size="lg" title="Audit entry" description={open?.description}>
        {open && (
          <div className="space-y-5">
            <DetailList
              cols={3}
              items={[
                { label: "Date and time", value: fmtDateTime(open.createdAt) },
                { label: "User", value: open.userName },
                { label: "IP address", value: open.ipAddress },
                { label: "Action", value: <ActionBadge action={open.action} /> },
                { label: "Module", value: open.module },
                { label: "Record ID", value: open.recordId ? <code className="text-xs">{open.recordId}</code> : null },
              ]}
            />
            <div>
              <h3 className="mb-2 text-[13px] font-semibold text-ink">Changes</h3>
              <DiffTable log={open} />
            </div>
          </div>
        )}
      </Modal>
    </>
  );
}
