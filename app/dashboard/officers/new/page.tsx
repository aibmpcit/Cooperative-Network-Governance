import type { Metadata } from "next";
import { AccessDenied } from "@/components/access-denied";
import { suggestOfficerNo } from "@/lib/server/data";
import { pageCtx } from "@/lib/server/session";
import { NewOfficerView } from "./view";

export const metadata: Metadata = { title: "Add officer" };

export default async function Page() {
  if (!(await pageCtx("officers.write"))) return <AccessDenied />;
  return <NewOfficerView officerNo={await suggestOfficerNo()} />;
}
