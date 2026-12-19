"use client";

import Link from "next/link";
import { useParams } from "next/navigation";
import { ChevronLeft } from "lucide-react";
import { useStore } from "@/lib/store";
import { EmptyState, PageHeader } from "@/components/ui";
import { TrainingForm, trainingToInput } from "@/components/trainings/training-form";

export function EditTrainingView() {
  const { id } = useParams<{ id: string }>();
  const { db } = useStore();
  const t = db.trainings.find((x) => x.id === id && !x.deletedAt);
  if (!t) return <EmptyState title="Training not found">It may have been moved to the recycle bin.</EmptyState>;
  return (
    <>
      <PageHeader
        title="Edit training"
        description={t.title}
        back={
          <Link href={`/dashboard/trainings/${t.id}`} className="inline-flex items-center gap-1 text-brand-700 hover:underline">
            <ChevronLeft className="h-4 w-4" /> Back to training
          </Link>
        }
      />
      <TrainingForm training={t} defaults={trainingToInput(t)} />
    </>
  );
}
