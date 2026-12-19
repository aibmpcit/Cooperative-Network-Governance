import type { Metadata } from "next";
import { AccessDenied } from "@/components/access-denied";
import { loadUsers } from "@/lib/server/data";
import { pageCtx } from "@/lib/server/session";
import { readParams } from "@/lib/server/where";
import { PageData } from "@/lib/store";
import { UsersView } from "./view";

export const metadata: Metadata = { title: "User management" };

export default async function Page({ searchParams }: PageProps<"/dashboard/users">) {
  if (!(await pageCtx("users.manage"))) return <AccessDenied />;
  const { db, ...rest } = await loadUsers(await readParams(searchParams));
  return (
    <PageData db={db}>
      <UsersView {...rest} />
    </PageData>
  );
}
