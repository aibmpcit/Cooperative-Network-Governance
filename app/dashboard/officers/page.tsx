import type { Metadata } from "next";
import { AccessDenied } from "@/components/access-denied";
import { loadOfficers } from "@/lib/server/data";
import { pageCtx } from "@/lib/server/session";
import { readParams } from "@/lib/server/where";
import { PageData } from "@/lib/store";
import { OfficersView } from "./view";

export const metadata: Metadata = { title: "Officers" };

export default async function Page({ searchParams }: PageProps<"/dashboard/officers">) {
  if (!(await pageCtx("officers.view"))) return <AccessDenied />;
  const { db, ...rest } = await loadOfficers(await readParams(searchParams));
  return (
    <PageData db={db}>
      <OfficersView {...rest} />
    </PageData>
  );
}
