import type { Metadata } from "next";
import { AccessDenied } from "@/components/access-denied";
import { REF_TABLES } from "@/lib/queries";
import { loadReferenceUsage } from "@/lib/server/data";
import { pageCtx } from "@/lib/server/session";
import { readParams } from "@/lib/server/where";
import { ReferenceView } from "./view";

export const metadata: Metadata = { title: "Reference data" };

export default async function Page({ searchParams }: PageProps<"/dashboard/reference">) {
  if (!(await pageCtx("reference.manage"))) return <AccessDenied />;
  const { tab } = await readParams(searchParams);
  const table = REF_TABLES.find((t) => t.key === tab)?.key ?? "positions";
  return <ReferenceView usage={await loadReferenceUsage(table)} />;
}
