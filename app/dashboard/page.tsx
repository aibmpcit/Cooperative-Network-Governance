import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { loadDashboard } from "@/lib/server/data";
import { pageCtx } from "@/lib/server/session";
import { PageData } from "@/lib/store";
import { DashboardView } from "./view";

export const metadata: Metadata = { title: "Dashboard" };

export default async function Page() {
  const ctx = await pageCtx();
  if (!ctx) redirect("/login");
  const { db, audit } = await loadDashboard(ctx);
  return (
    <PageData db={db}>
      <DashboardView audit={audit} />
    </PageData>
  );
}
