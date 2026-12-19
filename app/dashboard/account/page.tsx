import type { Metadata } from "next";
import { pageCtx } from "@/lib/server/session";
import { AccountView } from "./view";

export const metadata: Metadata = { title: "My account" };

export default async function Page() {
  await pageCtx();
  return <AccountView />;
}
