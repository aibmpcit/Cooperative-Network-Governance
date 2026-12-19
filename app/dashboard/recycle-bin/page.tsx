import type { Metadata } from "next";
import { AccessDenied } from "@/components/access-denied";
import { loadRecycleBin } from "@/lib/server/data";
import { pageCtx } from "@/lib/server/session";
import { PageData } from "@/lib/store";
import { RecycleBinView } from "./view";

export const metadata: Metadata = { title: "Recycle bin" };

export default async function Page() {
  if (!(await pageCtx("recycle.view"))) return <AccessDenied />;
  return (
    <PageData db={await loadRecycleBin()}>
      <RecycleBinView />
    </PageData>
  );
}
