import type { Metadata } from "next";
import { AccessDenied } from "@/components/access-denied";
import { pageCtx } from "@/lib/server/session";
import { NewTrainingView } from "./view";

export const metadata: Metadata = { title: "Schedule training" };

export default async function Page() {
  if (!(await pageCtx("trainings.write"))) return <AccessDenied />;
  return <NewTrainingView />;
}
