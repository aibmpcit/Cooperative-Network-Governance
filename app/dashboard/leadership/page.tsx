import type { Metadata } from "next";
import { AccessDenied } from "@/components/access-denied";
import { loadLeadership } from "@/lib/server/data";
import { pageCtx } from "@/lib/server/session";
import { readParams } from "@/lib/server/where";
import { PageData } from "@/lib/store";
import { LeadershipView } from "./view";

export const metadata: Metadata = { title: "Leadership history" };

export default async function Page({ searchParams }: PageProps<"/dashboard/leadership">) {
  if (!(await pageCtx("officers.view"))) return <AccessDenied />;
  const { db, ...rest } = await loadLeadership(await readParams(searchParams));
  return (
    <PageData db={db}>
      <LeadershipView {...rest} />
    </PageData>
  );
}
