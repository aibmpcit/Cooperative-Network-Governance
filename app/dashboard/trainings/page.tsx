import type { Metadata } from "next";
import { AccessDenied } from "@/components/access-denied";
import { loadTrainings } from "@/lib/server/data";
import { pageCtx } from "@/lib/server/session";
import { readParams } from "@/lib/server/where";
import { PageData } from "@/lib/store";
import { TrainingsView } from "./view";

export const metadata: Metadata = { title: "Trainings" };

export default async function Page({ searchParams }: PageProps<"/dashboard/trainings">) {
  if (!(await pageCtx("trainings.view"))) return <AccessDenied />;
  const { db, ...rest } = await loadTrainings(await readParams(searchParams));
  return (
    <PageData db={db}>
      <TrainingsView {...rest} />
    </PageData>
  );
}
