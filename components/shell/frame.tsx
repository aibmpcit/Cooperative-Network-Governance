"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { toast } from "sonner";
import { useStore } from "@/lib/store";
import { Header } from "./header";
import { Sidebar } from "./sidebar";

const SIDEBAR = "bmpc-ois:sidebar";
const sidebarCollapsed = () => localStorage.getItem(SIDEBAR) === "collapsed";
function onSidebarChange(notify: () => void) {
  window.addEventListener(SIDEBAR, notify);
  return () => window.removeEventListener(SIDEBAR, notify);
}

export function AppFrame({ children }: { children: React.ReactNode }) {
  const { session, actions } = useStore();
  const router = useRouter();
  const collapsed = useSyncExternalStore(onSidebarChange, sidebarCollapsed, () => false);
  const [mobileOpen, setMobileOpen] = useState(false);

  // 8-hour session timeout.
  useEffect(() => {
    const ms = new Date(session.expiresAt).getTime() - Date.now();
    const t = setTimeout(async () => {
      await actions.logout().catch(() => {});
      toast.info("Your session expired after 8 hours. Sign in again to continue.");
      router.replace("/login");
    }, Math.max(0, ms));
    return () => clearTimeout(t);
  }, [session.expiresAt, actions, router]);

  const toggle = () => {
    localStorage.setItem(SIDEBAR, collapsed ? "expanded" : "collapsed");
    window.dispatchEvent(new Event(SIDEBAR));
  };

  return (
    <div className="flex min-h-screen">
      <Sidebar collapsed={collapsed} onToggle={toggle} mobileOpen={mobileOpen} onCloseMobile={() => setMobileOpen(false)} />
      <div className="flex min-w-0 flex-1 flex-col">
        <Header onOpenMobile={() => setMobileOpen(true)} />
        <main className="print-shell mx-auto w-full max-w-[1400px] flex-1 px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}
