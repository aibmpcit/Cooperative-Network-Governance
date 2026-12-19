"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { useFieldArray, useForm, useWatch, type FieldErrors } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { AlertTriangle, Camera, Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { useStore } from "@/lib/store";
import { officerSchema, type OfficerInput } from "@/lib/schemas";
import { refOptions } from "@/lib/queries";
import type { Officer } from "@/lib/types";
import { age, cn, errorMessage, fullName, shrinkImage } from "@/lib/utils";
import { Avatar, Button, Checkbox, Field, Input, Panel, Select, Textarea } from "../ui";
import { useHolders } from "./use-holders";

const SUFFIXES = ["", "Jr.", "Sr.", "II", "III", "IV"].map((s) => ({ value: s, label: s || "None" }));

export function emptyOfficer(): OfficerInput {
  return {
    officerNo: "",
    lastName: "",
    firstName: "",
    middleName: "",
    suffix: "",
    dateOfBirth: "",
    sex: "" as OfficerInput["sex"],
    civilStatusId: "",
    contactNumber: "",
    email: "",
    address: "",
    photo: null,
    spouseName: "",
    occupation: "",
    employer: "",
    membershipDate: "",
    dependents: [],
    education: [],
    withInitialTerm: true,
    initialTerm: { committeeId: "", positionId: "", committeeRoleId: "", branchId: "", unitId: "", termStart: "", termEnd: "", remarks: "" },
  };
}

function firstErrorPath(errors: FieldErrors, prefix = ""): string | null {
  for (const [k, v] of Object.entries(errors)) {
    if (!v) continue;
    const path = prefix ? `${prefix}.${k}` : k;
    if ("message" in v && typeof v.message === "string") return path;
    const nested = firstErrorPath(v as FieldErrors, path);
    if (nested) return nested;
  }
  return null;
}

export function OfficerForm({ officer, defaults }: { officer?: Officer; defaults: OfficerInput }) {
  const { db, actions } = useStore();
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);
  const form = useForm<OfficerInput>({ resolver: zodResolver(officerSchema), defaultValues: defaults, mode: "onTouched" });
  const { register, control, formState, setValue } = form;
  const e = formState.errors;
  const deps = useFieldArray({ control, name: "dependents" });
  const edu = useFieldArray({ control, name: "education" });
  const [photo, dob, firstName, lastName, withInitialTerm, it] = useWatch({ control, name: ["photo", "dateOfBirth", "firstName", "lastName", "withInitialTerm", "initialTerm"] });
  const holders = useHolders(withInitialTerm ? it?.positionId : undefined, it?.committeeId, it?.branchId);
  const isEdit = !!officer;

  const onPhoto = async (file?: File) => {
    if (!file) return;
    if (!["image/jpeg", "image/png"].includes(file.type)) return toast.error("Photo must be a JPG or PNG file.");
    if (file.size > 2 * 1024 * 1024) return toast.error("Photo must be 2 MB or smaller.");
    try {
      setValue("photo", await shrinkImage(file), { shouldDirty: true });
    } catch (err) {
      toast.error(errorMessage(err));
    }
  };

  const onSubmit = form.handleSubmit(
    async (data) => {
      setSaving(true);
      try {
        if (isEdit) {
          await actions.updateOfficer(officer.id, data);
          toast.success("Officer record saved");
          router.push(`/dashboard/officers/${officer.id}`);
        } else {
          const id = await actions.createOfficer(data);
          toast.success("Officer added");
          router.push(`/dashboard/officers/${id}`);
        }
      } catch (err) {
        toast.error(errorMessage(err));
        setSaving(false);
      }
    },
    (errors) => {
      toast.error("Some fields need attention.");
      const path = firstErrorPath(errors);
      if (path) document.querySelector<HTMLElement>(`[name="${path}"]`)?.focus();
    },
  );

  const err = (m?: string) => ({ "aria-invalid": !!m });
  const years = age(dob);

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-6">
      <Panel title="Personal information">
        <div className="grid gap-6 lg:grid-cols-[160px_1fr]">
          <div className="flex flex-col items-center gap-3">
            <Avatar name={fullName({ firstName: firstName || "?", lastName: lastName || "" })} src={photo} size={128} className="ring-1 ring-line" />
            <input ref={fileRef} type="file" accept="image/jpeg,image/png" className="sr-only" onChange={(ev) => onPhoto(ev.target.files?.[0])} aria-label="Upload photo" />
            <div className="flex gap-1">
              <Button type="button" variant="secondary" size="sm" onClick={() => fileRef.current?.click()}>
                <Camera className="h-3.5 w-3.5" /> {photo ? "Change" : "Upload photo"}
              </Button>
              {photo && (
                <Button type="button" variant="ghost" size="sm" onClick={() => setValue("photo", null, { shouldDirty: true })} aria-label="Remove photo">
                  <Trash2 className="h-3.5 w-3.5" />
                </Button>
              )}
            </div>
            <p className="text-center text-xs text-ink-soft">JPG or PNG, up to 2 MB</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
            <Field label="Officer ID No." required error={e.officerNo?.message} className="sm:col-span-2 xl:col-span-1">
              <Input {...register("officerNo")} {...err(e.officerNo?.message)} placeholder="BMPC-OF-0017" />
            </Field>
            <div className="hidden xl:col-span-3 xl:block" />
            <Field label="Last name" required error={e.lastName?.message}>
              <Input {...register("lastName")} {...err(e.lastName?.message)} autoComplete="off" />
            </Field>
            <Field label="First name" required error={e.firstName?.message}>
              <Input {...register("firstName")} {...err(e.firstName?.message)} autoComplete="off" />
            </Field>
            <Field label="Middle name" error={e.middleName?.message}>
              <Input {...register("middleName")} autoComplete="off" />
            </Field>
            <Field label="Suffix">
              <Select {...register("suffix")} options={SUFFIXES} />
            </Field>
            <Field label="Date of birth" error={e.dateOfBirth?.message} hint={years !== null ? `${years} years old` : undefined}>
              <Input type="date" {...register("dateOfBirth")} {...err(e.dateOfBirth?.message)} />
            </Field>
            <Field label="Sex" required error={e.sex?.message}>
              <Select {...register("sex")} {...err(e.sex?.message)} placeholder="Choose…" options={[{ value: "Female", label: "Female" }, { value: "Male", label: "Male" }]} />
            </Field>
            <Field label="Civil status">
              <Select {...register("civilStatusId")} placeholder="Choose…" options={refOptions(db.civilStatuses, defaults.civilStatusId)} />
            </Field>
            <Field label="Contact number" error={e.contactNumber?.message}>
              <Input type="tel" {...register("contactNumber")} {...err(e.contactNumber?.message)} placeholder="0917 123 4567" />
            </Field>
            <Field label="Email" error={e.email?.message} className="sm:col-span-2">
              <Input type="email" {...register("email")} {...err(e.email?.message)} />
            </Field>
            <Field label="Address" error={e.address?.message} className="sm:col-span-2">
              <Input {...register("address")} placeholder="Purok, barangay, municipality, province" />
            </Field>
          </div>
        </div>
      </Panel>

      <div className="grid gap-6 xl:grid-cols-2">
        <Panel title="Family information">
          <Field label="Spouse name" className="mb-5">
            <Input {...register("spouseName")} />
          </Field>
          <div className="mb-2 flex items-center justify-between">
            <h3 className="text-[13px] font-medium text-ink">Dependents</h3>
            <Button type="button" variant="quiet" size="sm" onClick={() => deps.append({ name: "", relationship: "", dateOfBirth: "" })}>
              <Plus className="h-3.5 w-3.5" /> Add dependent
            </Button>
          </div>
          {deps.fields.length === 0 && <p className="rounded-md border border-dashed border-line px-4 py-5 text-center text-sm text-ink-soft">No dependents recorded.</p>}
          <div className="space-y-3">
            {deps.fields.map((f, i) => (
              <div key={f.id} className="grid gap-3 rounded-md border border-line bg-stone-50/50 p-3 sm:grid-cols-[1fr_130px_150px_auto]">
                <Field label="Name" required error={e.dependents?.[i]?.name?.message}>
                  <Input {...register(`dependents.${i}.name`)} {...err(e.dependents?.[i]?.name?.message)} />
                </Field>
                <Field label="Relationship" required error={e.dependents?.[i]?.relationship?.message}>
                  <Input list="relationships" {...register(`dependents.${i}.relationship`)} {...err(e.dependents?.[i]?.relationship?.message)} />
                </Field>
                <Field label="Date of birth" error={e.dependents?.[i]?.dateOfBirth?.message}>
                  <Input type="date" {...register(`dependents.${i}.dateOfBirth`)} />
                </Field>
                <Button type="button" variant="ghost" size="icon" className="self-end" onClick={() => deps.remove(i)} aria-label={`Remove dependent ${i + 1}`}>
                  <Trash2 className="h-4 w-4" />
                </Button>
              </div>
            ))}
          </div>
          <datalist id="relationships">
            {["Son", "Daughter", "Spouse", "Mother", "Father", "Grandchild", "Sibling"].map((r) => (
              <option key={r} value={r} />
            ))}
          </datalist>
        </Panel>

        <Panel title="Employment details">
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Occupation">
              <Input {...register("occupation")} />
            </Field>
            <Field label="Employer">
              <Input {...register("employer")} />
            </Field>
            <Field label="Membership date with the cooperative" error={e.membershipDate?.message}>
              <Input type="date" {...register("membershipDate")} {...err(e.membershipDate?.message)} />
            </Field>
          </div>
        </Panel>
      </div>

      <Panel
        title="Educational information"
        actions={
          <Button type="button" variant="quiet" size="sm" onClick={() => edu.append({ attainmentId: "", school: "", course: "", yearGraduated: "" })}>
            <Plus className="h-3.5 w-3.5" /> Add education
          </Button>
        }
      >
        {edu.fields.length === 0 && <p className="rounded-md border border-dashed border-line px-4 py-5 text-center text-sm text-ink-soft">No education records yet.</p>}
        <div className="space-y-3">
          {edu.fields.map((f, i) => (
            <div key={f.id} className="grid gap-3 rounded-md border border-line bg-stone-50/50 p-3 md:grid-cols-[200px_1fr_1fr_110px_auto]">
              <Field label="Attainment" required error={e.education?.[i]?.attainmentId?.message}>
                <Select {...register(`education.${i}.attainmentId`)} {...err(e.education?.[i]?.attainmentId?.message)} placeholder="Choose…" options={refOptions(db.educationalAttainments, defaults.education[i]?.attainmentId)} />
              </Field>
              <Field label="School / institution" required error={e.education?.[i]?.school?.message}>
                <Input {...register(`education.${i}.school`)} {...err(e.education?.[i]?.school?.message)} />
              </Field>
              <Field label="Course / degree">
                <Input {...register(`education.${i}.course`)} />
              </Field>
              <Field label="Year graduated" error={e.education?.[i]?.yearGraduated?.message}>
                <Input inputMode="numeric" maxLength={4} {...register(`education.${i}.yearGraduated`)} {...err(e.education?.[i]?.yearGraduated?.message)} />
              </Field>
              <Button type="button" variant="ghost" size="icon" className="self-end" onClick={() => edu.remove(i)} aria-label={`Remove education ${i + 1}`}>
                <Trash2 className="h-4 w-4" />
              </Button>
            </div>
          ))}
        </div>
      </Panel>

      {!isEdit && (
        <Panel title="First assignment" description="Recorded as the officer's first term. Later assignments are added from the officer's profile so history is never overwritten.">
          <Checkbox label="Record a position and committee now" {...register("withInitialTerm")} className="mb-4" />
          <div className={cn("grid gap-4 sm:grid-cols-2 xl:grid-cols-4", !withInitialTerm && "pointer-events-none opacity-40")} aria-disabled={!withInitialTerm}>
            <Field label="Committee" required error={e.initialTerm?.committeeId?.message}>
              <Select {...register("initialTerm.committeeId")} {...err(e.initialTerm?.committeeId?.message)} placeholder="Choose…" options={refOptions(db.committees)} disabled={!withInitialTerm} />
            </Field>
            <Field label="Position" required error={e.initialTerm?.positionId?.message}>
              <Select {...register("initialTerm.positionId")} {...err(e.initialTerm?.positionId?.message)} placeholder="Choose…" options={refOptions(db.positions)} disabled={!withInitialTerm} />
            </Field>
            <Field label="Role within committee">
              <Select {...register("initialTerm.committeeRoleId")} placeholder="Choose…" options={refOptions(db.committeeRoles)} disabled={!withInitialTerm} />
            </Field>
            <Field label="Branch" required error={e.initialTerm?.branchId?.message}>
              <Select {...register("initialTerm.branchId")} {...err(e.initialTerm?.branchId?.message)} placeholder="Choose…" options={refOptions(db.branches)} disabled={!withInitialTerm} />
            </Field>
            <Field label="Unit">
              <Select {...register("initialTerm.unitId")} placeholder="None" options={refOptions(db.units)} disabled={!withInitialTerm} />
            </Field>
            <Field label="Term start" required error={e.initialTerm?.termStart?.message}>
              <Input type="date" {...register("initialTerm.termStart")} {...err(e.initialTerm?.termStart?.message)} disabled={!withInitialTerm} />
            </Field>
            <Field label="Term end" error={e.initialTerm?.termEnd?.message} hint="Leave blank if open-ended">
              <Input type="date" {...register("initialTerm.termEnd")} {...err(e.initialTerm?.termEnd?.message)} disabled={!withInitialTerm} />
            </Field>
          </div>
          {holders.length > 0 && (
            <div role="status" className="mt-4 flex gap-2 rounded-md border border-amber-200 bg-amber-50 px-3 py-2.5 text-[13px] text-amber-900">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden />
              <span>
                This position already has a current holder in the same committee and branch: <strong>{holders.join(", ")}</strong>. You can still save; close their term from their profile if this is a replacement.
              </span>
            </div>
          )}
          <Field label="Remarks" className="mt-4">
            <Textarea {...register("initialTerm.remarks")} placeholder="e.g. Elected at the 2027 General Assembly" disabled={!withInitialTerm} className="min-h-[60px]" />
          </Field>
        </Panel>
      )}

      <div className="sticky bottom-0 z-10 -mx-4 flex justify-end gap-2 border-t border-line bg-page/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
        <Button type="button" variant="secondary" onClick={() => router.back()}>
          Cancel
        </Button>
        <Button type="submit" loading={saving}>
          {isEdit ? "Save changes" : "Add officer"}
        </Button>
      </div>
    </form>
  );
}
