"use client";

import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Pencil, Plus, Power, Trash2 } from "lucide-react";
import { useStore } from "@/lib/store";
import { useQueryState } from "@/lib/use-query-state";
import { REF_TABLES } from "@/lib/queries";
import { refSchema, type RefInput } from "@/lib/schemas";
import type { RefItem, RefTable } from "@/lib/types";
import { Badge, Button, EmptyState, Field, Input, Modal, PageHeader, run, Tabs, useConfirm } from "@/components/ui";

function RefDialog({ table, item, open, onClose }: { table: RefTable; item: RefItem | null; open: boolean; onClose: () => void }) {
  const { actions } = useStore();
  const meta = REF_TABLES.find((t) => t.key === table)!;
  const form = useForm<RefInput>({ resolver: zodResolver(refSchema), defaultValues: { name: "", location: "" } });
  const e = form.formState.errors;
  useEffect(() => {
    if (open) form.reset({ name: item?.name ?? "", location: item?.location ?? "" });
  }, [open, item]); // eslint-disable-line react-hooks/exhaustive-deps
  const submit = form.handleSubmit(async (d) => {
    if (await run(() => actions.saveRef(table, item?.id ?? null, d), item ? "Value saved" : "Value added")) onClose();
  });
  return (
    <Modal
      open={open}
      onClose={onClose}
      size="sm"
      title={item ? `Edit ${meta.singular}` : `Add ${meta.singular}`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button onClick={submit} loading={form.formState.isSubmitting}>{item ? "Save changes" : "Add value"}</Button>
        </>
      }
    >
      <form onSubmit={submit} noValidate className="space-y-4">
        <Field label="Name" required error={e.name?.message} hint="Names must be unique; capitalization doesn't make a new value.">
          <Input {...form.register("name")} aria-invalid={!!e.name} />
        </Field>
        {meta.hasLocation && (
          <Field label="Location" error={e.location?.message}>
            <Input {...form.register("location")} placeholder="Barangay, municipality, province" />
          </Field>
        )}
      </form>
    </Modal>
  );
}

export function ReferenceView({ usage }: { usage: Record<string, number> }) {
  const { db, actions } = useStore();
  const q = useQueryState();
  const confirm = useConfirm();
  const table = (REF_TABLES.find((t) => t.key === q.get("tab"))?.key ?? "positions") as RefTable;
  const meta = REF_TABLES.find((t) => t.key === table)!;
  const [editing, setEditing] = useState<RefItem | null>(null);
  const [open, setOpen] = useState(false);
  const items = [...db[table]].sort((a, b) => Number(b.active) - Number(a.active));

  return (
    <>
      <PageHeader
        title="Reference data"
        description="The values used in dropdowns. Deactivated values disappear from new records but still show on existing and historical ones. Values in use can't be deleted."
        actions={
          <Button onClick={() => { setEditing(null); setOpen(true); }}>
            <Plus className="h-4 w-4" /> Add {meta.singular}
          </Button>
        }
      />
      <div className="rounded-lg border border-line bg-white">
        <div className="px-4 pt-3">
          <Tabs value={table} onChange={(v) => q.set({ tab: v === "positions" ? null : v })} tabs={REF_TABLES.map((t) => ({ value: t.key, label: t.label, count: db[t.key].length }))} />
        </div>
        {items.length === 0 ? (
          <EmptyState title={`No ${meta.label.toLowerCase()} yet`} action={<Button variant="secondary" onClick={() => { setEditing(null); setOpen(true); }}>Add {meta.singular}</Button>} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[560px] text-sm">
              <thead>
                <tr className="border-b border-line bg-stone-50/70 text-left text-[12.5px] text-ink-soft">
                  <th className="px-5 py-2.5 font-semibold">Name</th>
                  {meta.hasLocation && <th className="px-5 py-2.5 font-semibold">Location</th>}
                  <th className="px-5 py-2.5 font-semibold">Used by</th>
                  <th className="px-5 py-2.5 font-semibold">Status</th>
                  <th className="w-[1%] px-5 py-2.5" />
                </tr>
              </thead>
              <tbody>
                {items.map((r) => {
                  const used = usage[r.id];
                  return (
                    <tr key={r.id} className="border-b border-line/70 last:border-0">
                      <td className={r.active ? "px-5 py-3 font-medium" : "px-5 py-3 text-ink-soft"}>{r.name}</td>
                      {meta.hasLocation && <td className="px-5 py-3 text-ink-soft">{r.location || "—"}</td>}
                      <td className="px-5 py-3 tabular-nums text-ink-soft">{used === undefined ? "…" : used ? `${used} record${used === 1 ? "" : "s"}` : "Not in use"}</td>
                      <td className="px-5 py-3">{r.active ? <Badge tone="green">Active</Badge> : <Badge>Inactive</Badge>}</td>
                      <td className="px-5 py-3">
                        <div className="flex justify-end gap-0.5">
                          <button aria-label={`Edit ${r.name}`} className="rounded-md p-2 text-ink-soft hover:bg-brand-50 hover:text-brand-800" onClick={() => { setEditing(r); setOpen(true); }}>
                            <Pencil className="h-4 w-4" />
                          </button>
                          <button
                            aria-label={`${r.active ? "Deactivate" : "Activate"} ${r.name}`}
                            className="rounded-md p-2 text-ink-soft hover:bg-amber-50 hover:text-amber-800"
                            onClick={async () => {
                              if (
                                !r.active ||
                                (await confirm({ title: `Deactivate “${r.name}”?`, message: `It will no longer appear in dropdowns for new records. The ${used} existing record${used === 1 ? "" : "s"} using it keep the value.`, confirmLabel: "Deactivate" }))
                              )
                                run(() => actions.setRefActive(table, r.id, !r.active), r.active ? "Value deactivated" : "Value activated");
                            }}
                          >
                            <Power className="h-4 w-4" />
                          </button>
                          <button
                            aria-label={`Delete ${r.name}`}
                            title={used ? "In use — deactivate it instead" : undefined}
                            disabled={used !== 0}
                            className="rounded-md p-2 text-ink-soft hover:bg-red-50 hover:text-red-700 disabled:cursor-not-allowed disabled:opacity-30"
                            onClick={async () => {
                              if (await confirm({ title: `Delete “${r.name}”?`, message: "This value isn't used by any record, so it will be removed permanently.", confirmLabel: "Delete value" }))
                                run(() => actions.deleteRef(table, r.id), "Value deleted");
                            }}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
      <RefDialog table={table} item={editing} open={open} onClose={() => setOpen(false)} />
    </>
  );
}
