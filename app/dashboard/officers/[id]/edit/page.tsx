import type { Metadata } from "next";
import { AccessDenied } from "@/components/access-denied";
import { loadOfficer } from "@/lib/server/data";
import { pageCtx } from "@/lib/server/session";
import { PageData } from "@/lib/store";
import { EditOfficerView } from "./view";

export const metadata: Metadata = { title: "Edit officer" };

export default async function Page({ params }: PageProps<"/dashboard/officers/[id]/edit">) {
  if (!(await pageCtx("officers.write"))) return <AccessDenied />;
  return (
    <PageData db={await loadOfficer((await params).id)}>
      <EditOfficerView />
    </PageData>
  );
}
