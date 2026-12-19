"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ChevronsLeft,
  ChevronsRight,
  Database,
  FileBarChart2,
  GraduationCap,
  Landmark,
  LayoutDashboard,
  ScrollText,
  Trash2,
  UserCog,
  Users,
  X,
} from "lucide-react";
import type { Perm } from "@/lib/permissions";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { Wordmark } from "./logo";

type NavItem = { href: string; label: string; icon: React.ElementType; perms?: Perm[] };

const NAV: { group: string; items: NavItem[] }[] = [
  {
    group: "Records",
    items: [
      { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
      { href: "/dashboard/officers", label: "Officers", icon: Users, perms: ["officers.view"] },
      { href: "/dashboard/leadership", label: "Leadership history", icon: Landmark, perms: ["officers.view"] },
      { href: "/dashboard/trainings", label: "Trainings", icon: GraduationCap, perms: ["trainings.view"] },
      { href: "/dashboard/reports", label: "Reports", icon: FileBarChart2, perms: ["reports.officers", "reports.trainings"] },
    ],
  },
  {
    group: "Administration",
    items: [
      { href: "/dashboard/reference", label: "Reference data", icon: Database, perms: ["reference.manage"] },
      { href: "/dashboard/users", label: "User management", icon: UserCog, perms: ["users.manage"] },
      { href: "/dashboard/audit", label: "Audit trail", icon: ScrollText, perms: ["audit.view"] },
      { href: "/dashboard/recycle-bin", label: "Recycle bin", icon: Trash2, perms: ["recycle.view"] },
    ],
  },
];

export function Sidebar({ collapsed, onToggle, mobileOpen, onCloseMobile }: { collapsed: boolean; onToggle: () => void; mobileOpen: boolean; onCloseMobile: () => void }) {
  const pathname = usePathname();
  const { can, roleName } = useStore();

  const isActive = (href: string) => (href === "/dashboard" ? pathname === href : pathname === href || pathname.startsWith(href + "/"));

  const nav = (compact: boolean) => (
    <nav aria-label="Main" className="flex-1 overflow-y-auto px-3 py-4">
      {NAV.map(({ group, items }) => {
        const visible = items.filter((i) => !i.perms || i.perms.some((p) => can(p)));
        if (!visible.length) return null;
        return (
          <div key={group} className="mb-5">
            {!compact && <div className="mb-1.5 px-3 text-xs text-brand-300">{group}</div>}
            <ul className="space-y-0.5">
              {visible.map((item) => {
                const active = isActive(item.href);
                return (
                  <li key={item.href}>
                    <Link
                      href={item.href}
                      onClick={onCloseMobile}
                      title={compact ? item.label : undefined}
                      aria-current={active ? "page" : undefined}
                      className={cn(
                        "relative flex items-center gap-3 rounded-md px-3 py-2 text-[14px] transition-colors focus-visible:outline-2 focus-visible:outline-ochre-400",
                        compact && "justify-center px-0",
                        active ? "bg-white/10 font-medium text-white" : "text-brand-100 hover:bg-white/5 hover:text-white",
                      )}
                    >
                      {active && <span className="absolute inset-y-1.5 left-0 w-[3px] rounded-r bg-ochre-400" aria-hidden />}
                      <item.icon className="h-[18px] w-[18px] shrink-0" aria-hidden />
                      {!compact && <span className="truncate">{item.label}</span>}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        );
      })}
    </nav>
  );

  return (
    <>
      {/* Desktop */}
      <aside className={cn("no-print sticky top-0 hidden h-screen shrink-0 flex-col bg-brand-900 transition-[width] duration-200 lg:flex", collapsed ? "w-[72px]" : "w-[248px]")}>
        <div className={cn("flex h-16 items-center border-b border-white/10", collapsed ? "justify-center" : "px-5")}>
          <Wordmark light compact={collapsed} />
        </div>
        {nav(collapsed)}
        <div className="border-t border-white/10 p-3">
          {!collapsed && <div className="mb-2 px-3 text-xs text-brand-300">Signed in as {roleName}</div>}
          <button onClick={onToggle} className={cn("flex w-full items-center gap-3 rounded-md px-3 py-2 text-[13px] text-brand-200 hover:bg-white/5 hover:text-white", collapsed && "justify-center px-0")} aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}>
            {collapsed ? <ChevronsRight className="h-4 w-4" /> : <ChevronsLeft className="h-4 w-4" />}
            {!collapsed && "Collapse"}
          </button>
        </div>
      </aside>

      {/* Mobile drawer */}
      {mobileOpen && (
        <div className="no-print fixed inset-0 z-40 lg:hidden">
          <div className="absolute inset-0 bg-brand-950/50" onClick={onCloseMobile} />
          <aside className="absolute inset-y-0 left-0 flex w-[272px] flex-col bg-brand-900 shadow-xl">
            <div className="flex h-16 items-center justify-between border-b border-white/10 px-5">
              <Wordmark light />
              <button onClick={onCloseMobile} className="rounded p-1 text-brand-200 hover:text-white" aria-label="Close menu">
                <X className="h-5 w-5" />
              </button>
            </div>
            {nav(false)}
            <div className="border-t border-white/10 px-6 py-3 text-xs text-brand-300">Signed in as {roleName}</div>
          </aside>
        </div>
      )}
    </>
  );
}
