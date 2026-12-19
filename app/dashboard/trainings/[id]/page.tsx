import type { Metadata } from "next";
import { AccessDenied } from "@/components/access-denied";
import { loadTraining } from "@/lib/server/data";
import { pageCtx } from "@/lib/server/session";
import { PageData } from "@/lib/store";
import { TrainingDetailView } from "./view";

export const metadata: Metadata = { title: "Training" };

export default async function Page({ params }: PageProps<"/dashboard/trainings/[id]">) {
  if (!(await pageCtx("trainings.view"))) return <AccessDenied />;
  return (
    <PageData db={await loadTraining((await params).id, true)}>
      <TrainingDetailView />
    </PageData>
  );
}
