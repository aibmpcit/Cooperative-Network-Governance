"use client";

import Link from "next/link";
import { useParams, useRouter } from "next/navigation";
import { useState } from "react";
import { formatDistanceStrict, parseISO } from "date-fns";
import { ChevronLeft, GraduationCap, History, Pencil, Plus, Power, Printer, Trash2, UserX } from "lucide-react";
import { useStore } from "@/lib/store";
import { useQueryState } from "@/lib/use-query-state";
import { officerTerms, refName, termLabel } from "@/lib/queries";
import type { DB, Officer, OfficerTerm } from "@/lib/types";
import { age, cn, fmtDate, fmtDateTime, fmtRange, fullName, todayStr } from "@/lib/utils";
import { AttendanceBadge, CurrentMarker, StatusBadge, TrainingStatusBadge } from "@/components/badges";
import { Avatar, Button, DetailList, EmptyState, PageHeader, Panel, run, Tabs, useConfirm } from "@/components/ui";
import { EndTermDialog, StatusDialog, TermDialog } from "@/components/officers/dialogs";

type Tab = "overview" | "timeline" | "education" | "trainings" | "status";

function duration(t: OfficerTerm) {
  if (t.termStart > todayStr()) return `starts in ${formatDistanceStrict(parseISO(t.termStart), new Date())}`;
  const end = t.isCurrent || !t.termEnd ? new Date() : parseISO(t.termEnd);
  if (end.getTime() - parseISO(t.termStart).getTime() < 86_400_000) return t.isCurrent ? "started today" : "1 day";
  return formatDistanceStrict(parseISO(t.termStart), end, { roundingMethod: "floor" });
}

function Timeline({ db, officer, onEnd, canWrite }: { db: DB; officer: Officer; onEnd: (t: OfficerTerm) => void; canWrite: boolean }) {
  const terms = officerTerms(db, officer.id);
  if (!terms.length) return <EmptyState icon={History} title="No terms recorded yet">Record this officer&apos;s first position or committee assignment.</EmptyState>;
  return (
    <ol className="relative ml-[54px] border-l-2 border-line sm:ml-[68px]">
      {terms.map((t) => (
        <li key={t.id} className="relative pb-7 pl-6 last:pb-1">
          <span className="absolute -left-[54px] top-0.5 w-[44px] text-right font-serif text-[15px] font-semibold tabular-nums text-ink-soft sm:-left-[68px] sm:w-[56px]">
            {t.termStart.slice(0, 4)}
          </span>
          <span
            aria-hidden
            className={cn("absolute -left-[7px] top-1.5 h-3 w-3 rounded-full ring-4 ring-white", t.isCurrent ? "bg-ochre-500" : "bg-brand-300")}
          />
          <div className="flex flex-wrap items-start justify-between gap-2">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-[15px] font-semibold text-ink">
                  {refName(db, "positions", t.positionId)}, {refName(db, "committees", t.committeeId)}
                </h3>
                {t.isCurrent && <CurrentMarker />}
              </div>
              <p className="mt-0.5 text-[13px] text-ink-soft">
                {fmtDate(t.termStart)} to {t.termEnd ? fmtDate(t.termEnd) : "present"}
                {t.isCurrent && t.termEnd ? " (scheduled)" : ""} — {duration(t)}
              </p>
            </div>
            {canWrite && t.isCurrent && (
              <Button variant="secondary" size="sm" className="no-print" onClick={() => onEnd(t)}>
                End term
              </Button>
            )}
          </div>
          <dl className="mt-2 flex flex-wrap gap-x-5 gap-y-1 text-[13px]">
            {t.committeeRoleId && (
              <div>
                <dt className="inline text-ink-soft">Committee role: </dt>
                <dd className="inline text-ink">{refName(db, "committeeRoles", t.committeeRoleId)}</dd>
              </div>
            )}
            <div>
              <dt className="inline text-ink-soft">Branch: </dt>
              <dd className="inline text-ink">{refName(db, "branches", t.branchId)}</dd>
            </div>
            {t.unitId && (
              <div>
                <dt className="inline text-ink-soft">Unit: </dt>
                <dd className="inline text-ink">{refName(db, "units", t.unitId)}</dd>
              </div>
            )}
          </dl>
          {t.remarks && <p className="mt-1.5 text-[13px] italic text-ink-soft">{t.remarks}</p>}
        </li>
      ))}
    </ol>
  );
}

export function OfficerProfileView() {
  const { id } = useParams<{ id: string }>();
  const { db, can, actions } = useStore();
  const router = useRouter();
  const q = useQueryState();
  const confirm = useConfirm();
  const [termOpen, setTermOpen] = useState(false);
  const [statusOpen, setStatusOpen] = useState(false);
  const [ending, setEnding] = useState<OfficerTerm | null>(null);
  const tab = (q.get("tab") || "overview") as Tab;

  const o = db.officers.find((x) => x.id === id && !x.deletedAt);
  if (!o) {
    return (
      <EmptyState icon={UserX} title="Officer not found" action={<Link href="/dashboard/officers"><Button variant="secondary">Back to officers</Button></Link>}>
        This record may have been moved to the recycle bin.
      </EmptyState>
    );
  }

  const canWrite = can("officers.write");
  const terms = officerTerms(db, o.id);
  const current = terms.filter((t) => t.isCurrent);
  const dependents = db.dependents.filter((d) => d.officerId === o.id);
  const education = db.education.filter((e) => e.officerId === o.id).sort((a, b) => (b.yearGraduated ?? 0) - (a.yearGraduated ?? 0));
  const attendance = db.attendees
    .filter((a) => a.officerId === o.id)
    .map((a) => ({ a, t: db.trainings.find((t) => t.id === a.trainingId && !t.deletedAt)! }))
    .filter((x) => x.t)
    .sort((x, y) => y.t.startDate.localeCompare(x.t.startDate));
  const statusHistory = db.statusChanges.filter((s) => s.officerId === o.id).sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  const years = age(o.dateOfBirth);
  const show = (t: Tab) => (tab === t ? "block" : "hidden print:block");

  return (
    <>
      <PageHeader
        back={
          <Link href="/dashboard/officers" className="no-print inline-flex items-center gap-1 text-brand-700 hover:underline">
            <ChevronLeft className="h-4 w-4" /> Officers
          </Link>
        }
        title={
          <span className="flex items-center gap-4">
            <Avatar name={fullName(o)} src={o.photo} size={64} className="ring-1 ring-line" />
            <span>
              <span className="block">{fullName(o)}</span>
              <span className="mt-1 flex flex-wrap items-center gap-2 font-sans text-sm font-normal text-ink-soft">
                {o.officerNo}
                <StatusBadge status={o.status} />
              </span>
              {current.map((t) => (
                <span key={t.id} className="mt-1 block font-sans text-sm font-medium text-ochre-700">
                  {termLabel(db, t)}
                </span>
              ))}
            </span>
          </span>
        }
        actions={
          <>
            <Button variant="secondary" onClick={() => window.print()}>
              <Printer className="h-4 w-4" /> Print
            </Button>
            {canWrite && (
              <>
                <Button variant="secondary" onClick={() => setStatusOpen(true)}>
                  <Power className="h-4 w-4" /> {o.status === "ACTIVE" ? "Set inactive" : "Reactivate"}
                </Button>
                <Link href={`/dashboard/officers/${o.id}/edit`}>
                  <Button variant="secondary">
                    <Pencil className="h-4 w-4" /> Edit
                  </Button>
                </Link>
                <Button
                  variant="ghost"
                  aria-label="Delete officer"
                  onClick={async () => {
                    if (
                      (await confirm({
                        title: "Delete this officer?",
                        message: `${fullName(o)} will be moved to the recycle bin and hidden from lists and reports. Only a Super Admin can restore it.`,
                        confirmLabel: "Delete officer",
                      })) &&
                      (await run(() => actions.deleteOfficer(o.id), "Officer moved to the recycle bin"))
                    )
                      router.push("/dashboard/officers");
                  }}
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </>
            )}
          </>
        }
      />

      <div suppressHydrationWarning className="print-only mb-4 border-b border-line pb-2 text-xs text-ink-soft">Barbaza Multi-Purpose Cooperative — Officer profile, printed {fmtDateTime(new Date().toISOString())}</div>

      {o.status === "INACTIVE" && (
        <div className="mb-6 rounded-lg border border-line bg-stone-50 px-5 py-3.5 text-sm">
          <span className="font-medium text-ink">Inactive since end of term {fmtDate(o.endOfTerm)}.</span> <span className="text-ink-soft">{o.inactiveReason}</span>
        </div>
      )}

      <Tabs
        className="mb-6"
        value={tab}
        onChange={(v) => q.set({ tab: v === "overview" ? null : v })}
        tabs={[
          { value: "overview", label: "Overview" },
          { value: "timeline", label: "Leadership timeline", count: terms.length },
          { value: "education", label: "Education", count: education.length },
          { value: "trainings", label: "Trainings", count: attendance.length },
          { value: "status", label: "Status history", count: statusHistory.length },
        ]}
      />

      <div className="space-y-6">
        <div className={cn("space-y-6", show("overview"))}>
          <div className="grid items-start gap-6 xl:grid-cols-[3fr_2fr]">
            <Panel title="Personal information">
              <DetailList
                cols={3}
                items={[
                  { label: "Last name", value: o.lastName },
                  { label: "First name", value: o.firstName },
                  { label: "Middle name", value: o.middleName },
                  { label: "Suffix", value: o.suffix },
                  { label: "Date of birth", value: o.dateOfBirth ? `${fmtDate(o.dateOfBirth)} (${years} years old)` : null },
                  { label: "Sex", value: o.sex },
                  { label: "Civil status", value: o.civilStatusId ? refName(db, "civilStatuses", o.civilStatusId) : null },
                  { label: "Contact number", value: o.contactNumber },
                  { label: "Email", value: o.email, wide: true },
                  { label: "Address", value: o.address, wide: true },
                ]}
              />
            </Panel>
            <div className="space-y-6">
              <Panel title="Employment details">
                <DetailList
                  cols={1}
                  items={[
                    { label: "Occupation", value: o.occupation },
                    { label: "Employer", value: o.employer },
                    { label: "Member of the cooperative since", value: o.membershipDate ? fmtDate(o.membershipDate) : null },
                  ]}
                />
              </Panel>
              <Panel title="Family information">
                <DetailList cols={1} items={[{ label: "Spouse", value: o.spouseName }]} />
                <h3 className="mb-2 mt-4 text-[12.5px] text-ink-soft">Dependents</h3>
                {dependents.length === 0 ? (
                  <p className="text-sm text-stone-400">None recorded</p>
                ) : (
                  <ul className="divide-y divide-line/70 text-sm">
                    {dependents.map((d) => (
                      <li key={d.id} className="flex justify-between gap-3 py-1.5">
                        <span>
                          {d.name} <span className="text-ink-soft">({d.relationship})</span>
                        </span>
                        <span className="text-ink-soft">{d.dateOfBirth ? fmtDate(d.dateOfBirth) : ""}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </Panel>
            </div>
          </div>
        </div>

        <div className={show("timeline")}>
          <Panel
            title="Leadership timeline"
            description="Every position and committee term, oldest first. Terms are never overwritten."
            actions={
              canWrite && (
                <Button size="sm" onClick={() => setTermOpen(true)}>
                  <Plus className="h-3.5 w-3.5" /> New assignment
                </Button>
              )
            }
          >
            <Timeline db={db} officer={o} canWrite={canWrite} onEnd={setEnding} />
          </Panel>
        </div>

        <div className={show("education")}>
          <Panel title="Educational information" bodyClassName="p-0">
            {education.length === 0 ? (
              <EmptyState icon={GraduationCap} title="No education records" />
            ) : (
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-line bg-stone-50/70 text-left text-[12.5px] text-ink-soft">
                    <th className="px-5 py-2.5 font-semibold">Attainment</th>
                    <th className="px-5 py-2.5 font-semibold">School / institution</th>
                    <th className="px-5 py-2.5 font-semibold">Course / degree</th>
                    <th className="px-5 py-2.5 font-semibold">Year graduated</th>
                  </tr>
                </thead>
                <tbody>
                  {education.map((e) => (
                    <tr key={e.id} className="border-b border-line/70 last:border-0">
                      <td className="px-5 py-3">{refName(db, "educationalAttainments", e.attainmentId)}</td>
                      <td className="px-5 py-3">{e.school}</td>
                      <td className="px-5 py-3">{e.course || "—"}</td>
                      <td className="px-5 py-3 tabular-nums">{e.yearGraduated ?? "—"}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
          </Panel>
        </div>

        <div className={show("trainings")}>
          <Panel title="Trainings attended" description="Read-only. Attendance is recorded in the Trainings module." bodyClassName="p-0">
            {attendance.length === 0 ? (
              <EmptyState icon={GraduationCap} title="No trainings on record" />
            ) : (
              <ul>
                {attendance.map(({ a, t }) => (
                  <li key={a.id} className="flex flex-wrap items-center justify-between gap-3 border-b border-line/70 px-5 py-3 last:border-0">
                    <div className="min-w-0">
                      {can("trainings.view") ? (
                        <Link href={`/dashboard/trainings/${t.id}`} className="font-medium text-ink hover:text-brand-700 hover:underline">
                          {t.title}
                        </Link>
                      ) : (
                        <span className="font-medium text-ink">{t.title}</span>
                      )}
                      <div className="text-xs text-ink-soft">
                        {fmtRange(t.startDate, t.endDate)} — {t.venue}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      {a.certificate && <span className="text-xs text-ink-soft">Certificate on file</span>}
                      {t.status === "COMPLETED" ? <AttendanceBadge value={a.attendance} /> : <TrainingStatusBadge status={t.status} />}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>

        <div className={show("status")}>
          <Panel title="Status history" bodyClassName="p-0">
            {statusHistory.length === 0 ? (
              <EmptyState icon={History} title="No status changes">This officer has been active since the record was created.</EmptyState>
            ) : (
              <ul>
                {statusHistory.map((s) => (
                  <li key={s.id} className="flex gap-4 border-b border-line/70 px-5 py-3.5 last:border-0">
                    <div className="w-24 shrink-0">
                      <StatusBadge status={s.status} />
                    </div>
                    <div className="min-w-0 flex-1 text-sm">
                      <div className="text-ink">
                        Effective {fmtDate(s.effectiveDate)}
                        {s.endOfTerm && s.status === "INACTIVE" ? `, end of term ${fmtDate(s.endOfTerm)}` : ""}
                      </div>
                      {s.reason && <div className="mt-0.5 text-ink-soft">{s.reason}</div>}
                    </div>
                    <div className="shrink-0 text-right text-xs text-ink-soft">
                      {db.users.find((u) => u.id === s.changedBy)?.fullName ?? "System"}
                      <br />
                      {fmtDate(s.createdAt)}
                    </div>
                  </li>
                ))}
              </ul>
            )}
          </Panel>
        </div>
      </div>

      {canWrite && (
        <>
          <TermDialog officer={o} open={termOpen} onClose={() => setTermOpen(false)} />
          <StatusDialog officer={o} open={statusOpen} onClose={() => setStatusOpen(false)} />
          <EndTermDialog term={ending} onClose={() => setEnding(null)} />
        </>
      )}
    </>
  );
}
