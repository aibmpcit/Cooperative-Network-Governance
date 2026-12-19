"use client";

import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { PageHeader } from "@/components/ui";
import { OfficerForm, emptyOfficer } from "@/components/officers/officer-form";

export function NewOfficerView({ officerNo }: { officerNo: string }) {
  return (
    <>
      <PageHeader
        title="Add officer"
        description="Fields marked * are required. You can add more terms, education, and dependents later."
        back={
          <Link href="/dashboard/officers" className="inline-flex items-center gap-1 text-brand-700 hover:underline">
            <ChevronLeft className="h-4 w-4" /> Officers
          </Link>
        }
      />
      <OfficerForm defaults={{ ...emptyOfficer(), officerNo }} />
    </>
  );
}
