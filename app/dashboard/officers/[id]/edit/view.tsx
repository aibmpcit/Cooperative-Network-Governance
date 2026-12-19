"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { useStore } from "@/lib/store";
import type { OfficerInput } from "@/lib/schemas";
import { fullName } from "@/lib/utils";
import { EmptyState, PageHeader } from "@/components/ui";
import { OfficerForm, emptyOfficer } from "@/components/officers/officer-form";

export function EditOfficerView() {
  const { id } = useParams<{ id: string }>();
  const { db } = useStore();
  const o = db.officers.find((x) => x.id === id && !x.deletedAt);
  if (!o) return <EmptyState title="Officer not found">This record may have been deleted.</EmptyState>;

  const defaults: OfficerInput = {
    ...emptyOfficer(),
    officerNo: o.officerNo,
    lastName: o.lastName,
    firstName: o.firstName,
    middleName: o.middleName,
    suffix: o.suffix,
    dateOfBirth: o.dateOfBirth ?? "",
    sex: o.sex,
    civilStatusId: o.civilStatusId ?? "",
    contactNumber: o.contactNumber,
    email: o.email,
    address: o.address,
    photo: o.photo,
    spouseName: o.spouseName,
    occupation: o.occupation,
    employer: o.employer,
    membershipDate: o.membershipDate ?? "",
    dependents: db.dependents.filter((d) => d.officerId === id).map((d) => ({ id: d.id, name: d.name, relationship: d.relationship, dateOfBirth: d.dateOfBirth ?? "" })),
    education: db.education.filter((e) => e.officerId === id).map((e) => ({ id: e.id, attainmentId: e.attainmentId, school: e.school, course: e.course, yearGraduated: e.yearGraduated ? String(e.yearGraduated) : "" })),
    withInitialTerm: false,
  };

  return (
    <>
      <PageHeader
        title={`Edit ${fullName(o)}`}
        description="Positions and committee terms are managed from the profile's leadership timeline."
        back={
          <Link href={`/dashboard/officers/${o.id}`} className="inline-flex items-center gap-1 text-brand-700 hover:underline">
            <ChevronLeft className="h-4 w-4" /> Back to profile
          </Link>
        }
      />
      <OfficerForm officer={o} defaults={defaults} />
    </>
  );
}
