import { redirect } from "next/navigation";
import { AppFrame } from "@/components/shell/frame";
import { loadShell } from "@/lib/server/data";
import { getCtx } from "@/lib/server/session";
import { StoreProvider } from "@/lib/store";

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const ctx = await getCtx();
  if (!ctx) redirect("/login");
  const { db, notifications } = await loadShell(ctx);
  return (
    <StoreProvider value={{ ...ctx, db, notifications }}>
      <AppFrame>{children}</AppFrame>
    </StoreProvider>
  );
}
