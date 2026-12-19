"use client";

import Link from "next/link";
import { ChevronLeft } from "lucide-react";
import { PageHeader } from "@/components/ui";
import { TrainingForm, emptyTraining } from "@/components/trainings/training-form";

export function NewTrainingView() {
  return (
    <>
      <PageHeader
        title="Schedule training"
        description="Add attendees after saving."
        back={
          <Link href="/dashboard/trainings" className="inline-flex items-center gap-1 text-brand-700 hover:underline">
            <ChevronLeft className="h-4 w-4" /> Trainings
          </Link>
        }
      />
      <TrainingForm defaults={emptyTraining()} />
    </>
  );
}
