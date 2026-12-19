"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useMemo, useRef, useState } from "react";
import { ChevronLeft, FileCheck2, Pencil, Search, Trash2, Upload, UserPlus, Users, X } from "lucide-react";
import { toast } from "sonner";
import { useStore } from "@/lib/store";
import { liveOfficers, refName } from "@/lib/queries";
import type { Attendance, Attendee } from "@/lib/types";
import { cn, fmtDateTime, fmtRange, formatBytes, fullName } from "@/lib/utils";
import { modeLabel, TrainingStatusBadge } from "@/components/badges";
import { Avatar, Button, Checkbox, DetailList, EmptyState, Input, Modal, PageHeader, Panel, run, Segmented, useConfirm } from "@/components/ui";

const CERT_TYPES = ["application/pdf", "image/jpeg", "image/png"];
const CERT_MAX = 5 * 1024 * 1024;

function AttendeePicker({ trainingId, open, onClose }: { trainingId: string; open: boolean; onClose: () => void }) {
  const { db, actions } = useStore();
  const [query, setQuery] = useState("");
  const [picked, setPicked] = useState<string[]>([]);
  const [adding, setAdding] = useState(false);
  const taken = new Set(db.attendees.filter((a) => a.trainingId === trainingId).map((a) => a.officerId));
  // Names and ID numbers only: HR may select attendees without seeing officer profiles.
  const candidates = liveOfficers(db)
    .filter((o) => o.status === "ACTIVE" && !taken.has(o.id))
    .filter((o) => `${fullName(o)} ${fullName(o, "last")} ${o.officerNo}`.toLowerCase().includes(query.trim().toLowerCase()))
    .sort((a, b) => fullName(a, "last").localeCompare(fullName(b, "last")));
  const close = () => {
    setPicked([]);
    setQuery("");
    onClose();
  };
  const add = async () => {
    setAdding(true);
    if (await run(() => actions.addAttendees(trainingId, picked), `Added ${picked.length} attendee${picked.length === 1 ? "" : "s"}`)) close();
    setAdding(false);
  };
  return (
    <Modal
      open={open}
      onClose={close}
      title="Add attendees"
      description="Only active officers are listed."
      footer={
        <>
          <span className="mr-auto self-center text-[13px] text-ink-soft">{picked.length} selected</span>
          <Button variant="secondary" onClick={close}>Cancel</Button>
          <Button disabled={!picked.length} loading={adding} onClick={add}>
            Add {picked.length || ""} attendee{picked.length === 1 ? "" : "s"}
          </Button>
        </>
      }
    >
      <div className="relative mb-3">
        <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" aria-hidden />
        <Input value={query} onChange={(e) => setQuery(e.target.value)} placeholder="Search name or Officer ID No." className="pl-9" aria-label="Search officers" />
      </div>
      {candidates.length > 0 && (
        <div className="mb-2 flex justify-end">
          <button className="text-[13px] text-brand-700 hover:underline" onClick={() => setPicked(picked.length === candidates.length ? [] : candidates.map((c) => c.id))}>
            {picked.length === candidates.length ? "Clear selection" : `Select all ${candidates.length}`}
          </button>
        </div>
      )}
      <ul className="max-h-[340px] divide-y divide-line/70 overflow-y-auto rounded-md border border-line">
        {candidates.length === 0 && <li className="px-4 py-8 text-center text-sm text-ink-soft">No more active officers to add.</li>}
        {candidates.map((o) => (
          <li key={o.id}>
            <label className={cn("flex cursor-pointer items-center gap-3 px-3 py-2 hover:bg-brand-50/50", picked.includes(o.id) && "bg-brand-50/70")}>
              <input type="checkbox" className="h-4 w-4 accent-brand-700" checked={picked.includes(o.id)} onChange={(e) => setPicked((p) => (e.target.checked ? [...p, o.id] : p.filter((x) => x !== o.id)))} />
              <span className="flex-1 text-sm">{fullName(o, "last")}</span>
              <span className="text-xs text-ink-soft">{o.officerNo}</span>
            </label>
          </li>
        ))}
      </ul>
    </Modal>
  );
}

function CertificateCell({ a, canWrite }: { a: Attendee; canWrite: boolean }) {
  const { actions } = useStore();
  const confirm = useConfirm();
  const ref = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  const onFile = async (file?: File) => {
    if (!file) return;
    if (!CERT_TYPES.includes(file.type)) return toast.error("Certificates must be PDF, JPG, or PNG files.");
    if (file.size > CERT_MAX) return toast.error("Certificates must be 5 MB or smaller.");
    const form = new FormData();
    form.set("file", file);
    setBusy(true);
    await run(() => actions.uploadCertificate(a.id, form), "Certificate uploaded");
    setBusy(false);
  };
  if (a.certificate)
    return (
      <div className="flex items-center gap-1.5">
        <FileCheck2 className="h-4 w-4 shrink-0 text-brand-600" aria-hidden />
        {a.certificate.url ? (
          <a href={a.certificate.url} target="_blank" rel="noreferrer" className="truncate text-[13px] text-brand-700 hover:underline">
            View ({formatBytes(a.certificate.size)})
          </a>
        ) : (
          <span className="whitespace-nowrap text-[13px] text-ink-soft">On file ({formatBytes(a.certificate.size)})</span>
        )}
        {canWrite && (
          <button
            className="rounded p-1 text-ink-soft hover:bg-red-50 hover:text-red-700"
            aria-label="Remove certificate"
            onClick={async () => (await confirm({ title: "Remove certificate?", message: "The uploaded certificate file will be deleted.", confirmLabel: "Remove certificate" })) && run(() => actions.removeCertificate(a.id), "Certificate removed")}
          >
            <X className="h-3.5 w-3.5" />
          </button>
        )}
      </div>
    );
  if (!canWrite) return <span className="text-[13px] text-stone-400">None</span>;
  return (
    <>
      <input ref={ref} type="file" className="sr-only" accept=".pdf,.jpg,.jpeg,.png" onChange={(e) => onFile(e.target.files?.[0])} aria-label="Upload certificate" />
      <Button variant="ghost" size="sm" loading={busy} onClick={() => ref.current?.click()}>
        <Upload className="h-3.5 w-3.5" /> Upload
      </Button>
    </>
  );
}

export function TrainingDetailView() {
  const { id } = useParams<{ id: string }>();
  const { db, can, actions } = useStore();
  const router = useRouter();
  const confirm = useConfirm();
  const [picker, setPicker] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const t = db.trainings.find((x) => x.id === id && !x.deletedAt);
  const attendees = useMemo(
    () =>
      db.attendees
        .filter((a) => a.trainingId === id)
        .map((a) => ({ a, o: db.officers.find((o) => o.id === a.officerId)! }))
        .filter((x) => x.o && !x.o.deletedAt)
        .sort((x, y) => fullName(x.o, "last").localeCompare(fullName(y.o, "last"))),
    [db, id],
  );

  if (!t)
    return (
      <EmptyState title="Training not found" action={<Link href="/dashboard/trainings"><Button variant="secondary">Back to trainings</Button></Link>}>
        It may have been moved to the recycle bin.
      </EmptyState>
    );

  const canWrite = can("trainings.write");
  const canOpenProfiles = can("officers.view");
  const present = attendees.filter((x) => x.a.attendance === "PRESENT").length;
  const absent = attendees.filter((x) => x.a.attendance === "ABSENT").length;
  const allSelected = selected.length > 0 && selected.length === attendees.length;
  const bulk = (v: Attendance) => {
    run(() => actions.setAttendance(id, selected, v), `Marked ${selected.length} as ${v.toLowerCase()}`);
    setSelected([]);
  };

  return (
    <>
      <PageHeader
        back={
          <Link href="/dashboard/trainings" className="inline-flex items-center gap-1 text-brand-700 hover:underline">
            <ChevronLeft className="h-4 w-4" /> Trainings
          </Link>
        }
        title={t.title}
        description={
          <span className="flex flex-wrap items-center gap-2">
            <TrainingStatusBadge status={t.status} />
            {fmtRange(t.startDate, t.endDate)} — {modeLabel(t.mode)}, {t.venue}
          </span>
        }
        actions={
          canWrite && (
            <>
              <Link href={`/dashboard/trainings/${t.id}/edit`}>
                <Button variant="secondary">
                  <Pencil className="h-4 w-4" /> Edit
                </Button>
              </Link>
              <Button
                variant="ghost"
                aria-label="Delete training"
                onClick={async () => {
                  if (
                    (await confirm({ title: "Delete this training?", message: `“${t.title}” will be moved to the recycle bin. Only a Super Admin can restore it.`, confirmLabel: "Delete training" })) &&
                    (await run(() => actions.deleteTraining(t.id), "Training moved to the recycle bin"))
                  )
                    router.push("/dashboard/trainings");
                }}
              >
                <Trash2 className="h-4 w-4" />
              </Button>
            </>
          )
        }
      />

      {t.status === "CANCELLED" && (
        <div className="mb-6 rounded-lg border border-red-200 bg-red-50 px-5 py-3.5 text-sm text-red-900">
          <span className="font-medium">Cancelled.</span> {t.cancelReason}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_minmax(0,2fr)]">
        <Panel title="Details">
          <DetailList
            cols={1}
            items={[
              { label: "Description", value: t.description },
              { label: "Training type", value: refName(db, "trainingTypes", t.trainingTypeId) },
              { label: "Date", value: fmtRange(t.startDate, t.endDate) },
              { label: "Mode", value: modeLabel(t.mode) },
              { label: "Venue", value: t.venue },
              { label: "Organizer", value: t.organizer },
              { label: "Resource speaker", value: t.resourceSpeaker },
              { label: "Last updated", value: fmtDateTime(t.updatedAt) },
            ]}
          />
        </Panel>

        <Panel
          title="Attendance"
          description={
            t.status === "COMPLETED"
              ? `${present} present, ${absent} absent, ${attendees.length - present - absent} not marked`
              : `${attendees.length} officer${attendees.length === 1 ? "" : "s"} registered`
          }
          actions={
            canWrite &&
            t.status !== "CANCELLED" && (
              <Button size="sm" onClick={() => setPicker(true)}>
                <UserPlus className="h-3.5 w-3.5" /> Add attendees
              </Button>
            )
          }
          bodyClassName="p-0"
        >
          {canWrite && selected.length > 0 && (
            <div className="flex flex-wrap items-center gap-2 border-b border-line bg-brand-50/60 px-5 py-2.5 text-[13px]">
              <span className="mr-auto font-medium">{selected.length} selected</span>
              <Button size="sm" variant="secondary" onClick={() => bulk("PRESENT")}>Mark present</Button>
              <Button size="sm" variant="secondary" onClick={() => bulk("ABSENT")}>Mark absent</Button>
              <Button size="sm" variant="ghost" onClick={() => setSelected([])}>Clear</Button>
            </div>
          )}
          {attendees.length === 0 ? (
            <EmptyState icon={Users} title="No attendees yet" action={canWrite && t.status !== "CANCELLED" && <Button variant="secondary" onClick={() => setPicker(true)}>Add attendees</Button>}>
              Add the officers who will attend or who attended this training.
            </EmptyState>
          ) : (
            <div className="relative overflow-x-auto">
              <table className="w-full min-w-[560px] text-sm">
                <thead>
                  <tr className="border-b border-line bg-stone-50/70 text-left text-[12.5px] text-ink-soft">
                    {canWrite && (
                      <th className="w-10 px-4 py-2.5">
                        <Checkbox aria-label="Select all attendees" label="" checked={allSelected} onChange={(e) => setSelected(e.target.checked ? attendees.map((x) => x.a.id) : [])} />
                      </th>
                    )}
                    <th className="px-4 py-2.5 font-semibold">Officer</th>
                    <th className="px-4 py-2.5 font-semibold">Attendance</th>
                    <th className="px-4 py-2.5 font-semibold">Certificate</th>
                    {canWrite && <th className="w-10 px-4 py-2.5" />}
                  </tr>
                </thead>
                <tbody>
                  {attendees.map(({ a, o }) => (
                    <tr key={a.id} className="border-b border-line/70 last:border-0">
                      {canWrite && (
                        <td className="px-4 py-2.5">
                          <Checkbox aria-label={`Select ${fullName(o)}`} label="" checked={selected.includes(a.id)} onChange={(e) => setSelected((s) => (e.target.checked ? [...s, a.id] : s.filter((x) => x !== a.id)))} />
                        </td>
                      )}
                      <td className="px-4 py-2.5">
                        <div className="flex items-center gap-2.5 whitespace-nowrap">
                          <Avatar name={fullName(o)} size={28} />
                          <div>
                            {canOpenProfiles ? (
                              <Link href={`/dashboard/officers/${o.id}`} className="font-medium hover:text-brand-700 hover:underline">
                                {fullName(o, "last")}
                              </Link>
                            ) : (
                              <span className="font-medium">{fullName(o, "last")}</span>
                            )}
                            <div className="text-xs text-ink-soft">{o.officerNo}</div>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-2.5">
                        {canWrite ? (
                          <Segmented
                            size="sm"
                            label={`Attendance for ${fullName(o)}`}
                            value={a.attendance}
                            onChange={(v) => run(() => actions.setAttendance(id, [a.id], v))}
                            options={[
                              { value: "PRESENT", label: "Present" },
                              { value: "ABSENT", label: "Absent", tone: "bg-red-700 text-white" },
                            ]}
                          />
                        ) : (
                          <span className="text-[13px]">{a.attendance === "PENDING" ? "Not marked" : a.attendance === "PRESENT" ? "Present" : "Absent"}</span>
                        )}
                      </td>
                      <td className="px-4 py-2.5">
                        <CertificateCell a={a} canWrite={canWrite} />
                      </td>
                      {canWrite && (
                        <td className="px-4 py-2.5 text-right">
                          <button
                            aria-label={`Remove ${fullName(o)}`}
                            className="rounded-md p-1.5 text-ink-soft hover:bg-red-50 hover:text-red-700"
                            onClick={async () => (await confirm({ title: "Remove attendee?", message: `${fullName(o)} will be removed from this training's attendance list.`, confirmLabel: "Remove attendee" })) && run(() => actions.removeAttendee(a.id), "Attendee removed")}
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </td>
                      )}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Panel>
      </div>
      {canWrite && <AttendeePicker trainingId={t.id} open={picker} onClose={() => setPicker(false)} />}
    </>
  );
}
