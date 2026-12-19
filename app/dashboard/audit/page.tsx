import type { Metadata } from "next";
import { AccessDenied } from "@/components/access-denied";
import { loadAudit } from "@/lib/server/data";
import { pageCtx } from "@/lib/server/session";
import { readParams } from "@/lib/server/where";
import { PageData } from "@/lib/store";
import { AuditView } from "./view";

export const metadata: Metadata = { title: "Audit trail" };

export default async function Page({ searchParams }: PageProps<"/dashboard/audit">) {
  if (!(await pageCtx("audit.view"))) return <AccessDenied />;
  const { db, ...rest } = await loadAudit(await readParams(searchParams));
  return (
    <PageData db={db}>
      <AuditView {...rest} />
    </PageData>
  );
}
