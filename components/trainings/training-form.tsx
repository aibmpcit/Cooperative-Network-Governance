"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { toast } from "sonner";
import { useStore } from "@/lib/store";
import { trainingSchema, type TrainingInput } from "@/lib/schemas";
import { refOptions } from "@/lib/queries";
import type { Training } from "@/lib/types";
import { errorMessage } from "@/lib/utils";
import { Button, Field, Input, Panel, Segmented, Select, Textarea } from "../ui";

export const emptyTraining = (): TrainingInput => ({
  title: "",
  description: "",
  venue: "",
  startDate: "",
  endDate: "",
  trainingTypeId: "",
  mode: "F2F",
  organizer: "",
  resourceSpeaker: "",
  status: "UPCOMING",
  cancelReason: "",
});

export function trainingToInput(t: Training): TrainingInput {
  return { title: t.title, description: t.description, venue: t.venue, startDate: t.startDate, endDate: t.endDate ?? "", trainingTypeId: t.trainingTypeId, mode: t.mode, organizer: t.organizer, resourceSpeaker: t.resourceSpeaker, status: t.status, cancelReason: t.cancelReason };
}

export function TrainingForm({ training, defaults }: { training?: Training; defaults: TrainingInput }) {
  const { db, actions } = useStore();
  const router = useRouter();
  const [saving, setSaving] = useState(false);
  const form = useForm<TrainingInput>({ resolver: zodResolver(trainingSchema), defaultValues: defaults, mode: "onTouched" });
  const { register, formState, control, setValue } = form;
  const e = formState.errors;
  const [mode, status] = useWatch({ control, name: ["mode", "status"] });

  const onSubmit = form.handleSubmit(
    async (data) => {
      setSaving(true);
      try {
        if (training) {
          await actions.updateTraining(training.id, data);
          toast.success("Training saved");
          router.push(`/dashboard/trainings/${training.id}`);
        } else {
          const id = await actions.createTraining(data);
          toast.success("Training scheduled");
          router.push(`/dashboard/trainings/${id}`);
        }
      } catch (err) {
        toast.error(errorMessage(err));
        setSaving(false);
      }
    },
    () => toast.error("Some fields need attention."),
  );

  return (
    <form onSubmit={onSubmit} noValidate className="space-y-6">
      <Panel title="Training details">
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          <Field label="Topic / title" required error={e.title?.message} className="md:col-span-2 xl:col-span-4">
            <Input {...register("title")} aria-invalid={!!e.title} />
          </Field>
          <Field label="Description" className="md:col-span-2 xl:col-span-4">
            <Textarea {...register("description")} placeholder="What the training covers and who should attend" />
          </Field>
          <Field label="Training type" required error={e.trainingTypeId?.message}>
            <Select {...register("trainingTypeId")} aria-invalid={!!e.trainingTypeId} placeholder="Choose…" options={refOptions(db.trainingTypes, defaults.trainingTypeId)} />
          </Field>
          <Field label="Mode" required>
            <div>
              <Segmented label="Mode" value={mode} onChange={(v) => setValue("mode", v, { shouldDirty: true })} options={[{ value: "F2F", label: "Face-to-face" }, { value: "VIRTUAL", label: "Virtual" }]} />
            </div>
          </Field>
          <Field label="Venue" required error={e.venue?.message} className="md:col-span-2" hint={mode === "VIRTUAL" ? "Platform or meeting link, e.g. Zoom" : undefined}>
            <Input {...register("venue")} aria-invalid={!!e.venue} />
          </Field>
          <Field label="Training date" required error={e.startDate?.message} hint="Future dates can be scheduled">
            <Input type="date" {...register("startDate")} aria-invalid={!!e.startDate} />
          </Field>
          <Field label="End date" error={e.endDate?.message} hint="For multi-day trainings">
            <Input type="date" {...register("endDate")} aria-invalid={!!e.endDate} />
          </Field>
          <Field label="Organizer" required error={e.organizer?.message}>
            <Input {...register("organizer")} aria-invalid={!!e.organizer} />
          </Field>
          <Field label="Resource speaker">
            <Input {...register("resourceSpeaker")} />
          </Field>
        </div>
      </Panel>
      <Panel title="Status">
        <div className="grid gap-4 md:grid-cols-[auto_1fr]">
          <Field label="Status" error={e.status?.message}>
            <div>
              <Segmented
                label="Status"
                value={status}
                onChange={(v) => setValue("status", v, { shouldDirty: true, shouldValidate: formState.isSubmitted })}
                options={[
                  { value: "UPCOMING", label: "Upcoming" },
                  { value: "COMPLETED", label: "Completed" },
                  { value: "CANCELLED", label: "Cancelled", tone: "bg-red-700 text-white" },
                ]}
              />
            </div>
          </Field>
          {status === "CANCELLED" && (
            <Field label="Reason for cancelling" required error={e.cancelReason?.message}>
              <Textarea {...register("cancelReason")} aria-invalid={!!e.cancelReason} className="min-h-[60px]" />
            </Field>
          )}
        </div>
      </Panel>
      <div className="sticky bottom-0 z-10 -mx-4 flex justify-end gap-2 border-t border-line bg-page/95 px-4 py-3 backdrop-blur sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
        <Button type="button" variant="secondary" onClick={() => router.back()}>
          Cancel
        </Button>
        <Button type="submit" loading={saving}>
          {training ? "Save changes" : "Schedule training"}
        </Button>
      </div>
    </form>
  );
}
