import type { Metadata } from "next";
import { AccessDenied } from "@/components/access-denied";
import { loadOfficer } from "@/lib/server/data";
import { pageCtx } from "@/lib/server/session";
import { PageData } from "@/lib/store";
import { OfficerProfileView } from "./view";

export const metadata: Metadata = { title: "Officer profile" };

export default async function Page({ params }: PageProps<"/dashboard/officers/[id]">) {
  if (!(await pageCtx("officers.view"))) return <AccessDenied />;
  return (
    <PageData db={await loadOfficer((await params).id)}>
      <OfficerProfileView />
    </PageData>
  );
}
