import type { Metadata } from "next";
import { AccessDenied } from "@/components/access-denied";
import { loadTraining } from "@/lib/server/data";
import { pageCtx } from "@/lib/server/session";
import { PageData } from "@/lib/store";
import { EditTrainingView } from "./view";

export const metadata: Metadata = { title: "Edit training" };

export default async function Page({ params }: PageProps<"/dashboard/trainings/[id]/edit">) {
  if (!(await pageCtx("trainings.write"))) return <AccessDenied />;
  return (
    <PageData db={await loadTraining((await params).id, false)}>
      <EditTrainingView />
    </PageData>
  );
}
