"use client";

import { useEffect } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertTriangle } from "lucide-react";
import { useStore } from "@/lib/store";
import { endTermSchema, statusSchema, termSchema, type EndTermInput, type StatusInput, type TermInput } from "@/lib/schemas";
import { currentTerms, officerName, refOptions, termLabel } from "@/lib/queries";
import type { Officer, OfficerTerm } from "@/lib/types";
import { fmtDate, fullName, todayStr } from "@/lib/utils";
import { Button, Checkbox, Field, Input, Modal, run, Select, Textarea } from "../ui";
import { useHolders } from "./use-holders";

/* ───────────── New assignment (term) ───────────── */

export function TermDialog({ officer, open, onClose }: { officer: Officer; open: boolean; onClose: () => void }) {
  const { db, actions } = useStore();
  const current = currentTerms(db, officer.id);
  const latest = current[0];
  const defaults: TermInput = {
    committeeId: latest?.committeeId ?? "",
    positionId: "",
    committeeRoleId: "",
    branchId: latest?.branchId ?? "",
    unitId: latest?.unitId ?? "",
    termStart: todayStr(),
    termEnd: "",
    remarks: "",
    closePrevious: true,
  };
  const form = useForm<TermInput>({ resolver: zodResolver(termSchema), defaultValues: defaults });
  const e = form.formState.errors;
  const [positionId, committeeId, branchId, termEnd, closePrevious] = useWatch({ control: form.control, name: ["positionId", "committeeId", "branchId", "termEnd", "closePrevious"] });
  const holders = useHolders(open ? positionId : undefined, committeeId, branchId, officer.id);
  const isPast = !!termEnd && termEnd <= todayStr();

  useEffect(() => {
    if (open) form.reset(defaults);
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps

  const submit = form.handleSubmit(async (data) => {
    if (await run(() => actions.addTerm(officer.id, data), "Assignment recorded")) onClose();
  });

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title="Record a new assignment"
      description={`A new term for ${fullName(officer)}. Earlier terms stay in the officer's history.`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button onClick={submit} loading={form.formState.isSubmitting}>Record assignment</Button>
        </>
      }
    >
      <form onSubmit={submit} noValidate className="grid gap-4 sm:grid-cols-2">
        <Field label="Committee" required error={e.committeeId?.message}>
          <Select {...form.register("committeeId")} aria-invalid={!!e.committeeId} placeholder="Choose…" options={refOptions(db.committees)} />
        </Field>
        <Field label="Position" required error={e.positionId?.message}>
          <Select {...form.register("positionId")} aria-invalid={!!e.positionId} placeholder="Choose…" options={refOptions(db.positions)} />
        </Field>
        <Field label="Role within committee">
          <Select {...form.register("committeeRoleId")} placeholder="Choose…" options={refOptions(db.committeeRoles)} />
        </Field>
        <Field label="Branch" required error={e.branchId?.message}>
          <Select {...form.register("branchId")} aria-invalid={!!e.branchId} placeholder="Choose…" options={refOptions(db.branches)} />
        </Field>
        <Field label="Unit">
          <Select {...form.register("unitId")} placeholder="None" options={refOptions(db.units, defaults.unitId)} />
        </Field>
        <div />
        <Field label="Term start" required error={e.termStart?.message}>
          <Input type="date" {...form.register("termStart")} aria-invalid={!!e.termStart} />
        </Field>
        <Field label="Term end" error={e.termEnd?.message} hint="Leave blank if open-ended. A past date records a historical term.">
          <Input type="date" {...form.register("termEnd")} aria-invalid={!!e.termEnd} />
        </Field>
        <Field label="Remarks" className="sm:col-span-2">
          <Textarea {...form.register("remarks")} className="min-h-[60px]" placeholder="e.g. Elected at the 2027 General Assembly" />
        </Field>
        {current.length > 0 && !isPast && (
          <div className="rounded-md border border-line bg-stone-50 p-3 sm:col-span-2">
            <Checkbox label="Close the officer's current assignment the day before this term starts" {...form.register("closePrevious")} />
            <ul className="mt-2 space-y-0.5 pl-6 text-[13px] text-ink-soft">
              {current.map((t) => (
                <li key={t.id} className={closePrevious ? "line-through decoration-stone-400" : undefined}>
                  {termLabel(db, t)}, since {fmtDate(t.termStart)}
                </li>
              ))}
            </ul>
          </div>
        )}
        {holders.length > 0 && (
          <div role="status" className="flex gap-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2.5 text-[13px] text-amber-900 sm:col-span-2">
            <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
            <span>
              This position already has a current holder in the same committee and branch: <strong>{holders.join(", ")}</strong>. You can still record it.
            </span>
          </div>
        )}
      </form>
    </Modal>
  );
}

/* ───────────── End a term ───────────── */

export function EndTermDialog({ term, onClose }: { term: OfficerTerm | null; onClose: () => void }) {
  const { db, actions } = useStore();
  const form = useForm<EndTermInput>({ resolver: zodResolver(endTermSchema), defaultValues: { termEnd: todayStr(), remarks: "" } });
  const e = form.formState.errors;
  useEffect(() => {
    if (term) form.reset({ termEnd: term.termEnd && term.termEnd < todayStr() ? term.termEnd : todayStr(), remarks: "" });
  }, [term]); // eslint-disable-line react-hooks/exhaustive-deps
  const submit = form.handleSubmit(async (data) => {
    if (term && (await run(() => actions.endTerm(term.id, data), "Term ended"))) onClose();
  });
  return (
    <Modal
      open={!!term}
      onClose={onClose}
      size="sm"
      title="End this term"
      description={term ? `${officerName(db, term.officerId)}: ${termLabel(db, term)}` : ""}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button onClick={submit} loading={form.formState.isSubmitting}>End term</Button>
        </>
      }
    >
      <form onSubmit={submit} noValidate className="space-y-4">
        <Field label="Term end" required error={e.termEnd?.message}>
          <Input type="date" {...form.register("termEnd")} aria-invalid={!!e.termEnd} />
        </Field>
        <Field label="Remarks">
          <Textarea {...form.register("remarks")} className="min-h-[60px]" placeholder="e.g. Term completed; succeeded by the newly elected chairperson" />
        </Field>
      </form>
    </Modal>
  );
}

/* ───────────── Status change ───────────── */

export function StatusDialog({ officer, open, onClose }: { officer: Officer; open: boolean; onClose: () => void }) {
  const { actions } = useStore();
  const target = officer.status === "ACTIVE" ? "INACTIVE" : "ACTIVE";
  const form = useForm<StatusInput>({ resolver: zodResolver(statusSchema), defaultValues: { status: target, effectiveDate: todayStr(), endOfTerm: todayStr(), reason: "" } });
  const e = form.formState.errors;
  const status = useWatch({ control: form.control, name: "status" });
  useEffect(() => {
    if (open) form.reset({ status: target, effectiveDate: todayStr(), endOfTerm: todayStr(), reason: "" });
  }, [open]); // eslint-disable-line react-hooks/exhaustive-deps
  const submit = form.handleSubmit(async (data) => {
    if (await run(() => actions.setOfficerStatus(officer.id, data), data.status === "ACTIVE" ? "Officer reactivated" : "Officer set to inactive")) onClose();
  });
  return (
    <Modal
      open={open}
      onClose={onClose}
      title="Change officer status"
      description={`${fullName(officer)} is currently ${officer.status === "ACTIVE" ? "active" : "inactive"}.`}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button variant={status === "INACTIVE" ? "danger" : "primary"} onClick={submit} loading={form.formState.isSubmitting}>
            {status === "INACTIVE" ? "Set as inactive" : "Reactivate officer"}
          </Button>
        </>
      }
    >
      <form onSubmit={submit} noValidate className="space-y-4">
        <p className="rounded-md bg-stone-50 px-3 py-2 text-sm text-ink">
          New status: <strong>{status === "ACTIVE" ? "Active" : "Inactive"}</strong>
        </p>
        <Field label="Effective date" required error={e.effectiveDate?.message}>
          <Input type="date" {...form.register("effectiveDate")} aria-invalid={!!e.effectiveDate} />
        </Field>
        {status === "INACTIVE" ? (
          <>
            <Field label="End of term" required error={e.endOfTerm?.message} hint="Any current assignments are closed on this date.">
              <Input type="date" {...form.register("endOfTerm")} aria-invalid={!!e.endOfTerm} />
            </Field>
            <Field label="Reason for inactive status" required error={e.reason?.message}>
              <Textarea {...form.register("reason")} aria-invalid={!!e.reason} placeholder="e.g. Resigned, retired, term completed, deceased" />
            </Field>
          </>
        ) : (
          <>
            <Field label="Remarks">
              <Textarea {...form.register("reason")} placeholder="e.g. Re-elected at the 2027 General Assembly" />
            </Field>
            <p className="text-[13px] text-ink-soft">The previous inactive record stays in the officer&apos;s status history. Record a new assignment after reactivating.</p>
          </>
        )}
      </form>
    </Modal>
  );
}
