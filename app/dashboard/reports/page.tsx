import type { Metadata } from "next";
import { AccessDenied } from "@/components/access-denied";
import { can } from "@/lib/permissions";
import { REPORTS } from "@/lib/reports";
import { loadReportSource, loadShell } from "@/lib/server/data";
import { pageCtx } from "@/lib/server/session";
import { readParams } from "@/lib/server/where";
import { PageData } from "@/lib/store";
import { EMPTY_DB } from "@/lib/types";
import { ReportsView } from "./view";

export const metadata: Metadata = { title: "Reports" };

export default async function Page({ searchParams }: PageProps<"/dashboard/reports">) {
  const ctx = await pageCtx("reports.officers", "reports.trainings");
  if (!ctx) return <AccessDenied />;
  const params = await readParams(searchParams);
  const available = REPORTS.filter((r) => can(ctx.role, r.perm));
  const def = available.find((r) => r.id === params.report) ?? available[0]!;
  const kind = def.perm === "reports.trainings" ? "trainings" : "officers";
  const [source, shell] = await Promise.all([loadReportSource(kind), loadShell(ctx)]);
  const data = def.build({ ...EMPTY_DB, ...shell.db, ...source }, Object.fromEntries(def.filters.map((k) => [k, params[k] ?? ""])));
  // The attendance report's dropdowns list trainings and officer names; the other reports need no records in the browser.
  const pickers = def.id === "attendance" ? { trainings: source.trainings, officers: source.officers } : {};
  return (
    <PageData db={pickers}>
      <ReportsView reportId={def.id} data={data} generatedAt={new Date().toISOString()} />
    </PageData>
  );
}
