"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";
import { usePathname } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { signOut } from "next-auth/react";
import {
  LayoutDashboard,
  Users,
  GraduationCap,
  UserCog,
  Database,
  ScrollText,
  Menu,
  X,
  LogOut,
  ChevronRight,
  Building2,
  Shield,
  Briefcase,
  BarChart3,
} from "lucide-react";

interface NavItem {
  label: string;
  href: string;
  icon: React.ElementType;
  roles: string[];
}

const navItems: NavItem[] = [
  {
    label: "Dashboard",
    href: "/dashboard",
    icon: LayoutDashboard,
    roles: ["Super Admin", "Board Secretary", "HR Development Specialist"],
  },
  {
    label: "Officers",
    href: "/dashboard/officers",
    icon: Users,
    roles: ["Super Admin", "Board Secretary"],
  },
  {
    label: "Trainings",
    href: "/dashboard/trainings",
    icon: GraduationCap,
    roles: ["Super Admin", "HR Development Specialist"],
  },
  {
    label: "User Management",
    href: "/dashboard/users",
    icon: UserCog,
    roles: ["Super Admin"],
  },
  {
    label: "Reference Data",
    href: "/dashboard/reference-data",
    icon: Database,
    roles: ["Super Admin", "Board Secretary"],
  },
  {
    label: "Audit Trail",
    href: "/dashboard/audit-trail",
    icon: ScrollText,
    roles: ["Super Admin"],
  },
  {
    label: "Reports",
    href: "/dashboard/reports",
    icon: BarChart3,
    roles: ["Super Admin", "Board Secretary", "HR Development Specialist"],
  },
];

const roleIcons: Record<string, React.ElementType> = {
  "Super Admin": Shield,
  "Board Secretary": Briefcase,
  "HR Development Specialist": GraduationCap,
};

const roleBadgeColors:Record<string, string> = {
  "Super Admin": "bg-amber-100 text-amber-700 border-amber-200",
  "Board Secretary": "bg-blue-100 text-blue-700 border-blue-200",
  "HR Development Specialist": "bg-emerald-100 text-emerald-700 border-emerald-200",
};

export function Sidebar() {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const pathname = usePathname();
  const { data: session } = useSession();
  const userRole = session?.user?.role || "";
  const RoleIcon = roleIcons[userRole] || Shield;

  const filteredNavItems = navItems.filter((item) =>
    item.roles.includes(userRole)
  );

  const isActive = (href: string) => {
    if (href === "/dashboard") return pathname === "/dashboard";
    return pathname.startsWith(href);
  };

  const sidebarContent = (
    <div className="flex flex-col h-full">
      {/* Brand */}
      <div className={`p-6 flex flex-col items-center ${collapsed ? "px-2" : "px-6"}`}>
        <div className="flex flex-col items-center gap-3">
          <div className={`flex-shrink-0 flex items-center justify-center rounded-full overflow-hidden ${collapsed ? "w-10 h-10" : "w-24 h-24"}`}>
            <Image src="/logo.png" alt="BMPC CNAG Logo" width={96} height={96} className="w-full h-full object-cover scale-[1.15] mix-blend-multiply" priority />
          </div>
          {!collapsed && (
            <div className="text-center animate-fade-in">
              <h1 className="text-xl font-bold text-slate-800 tracking-tight">
                BMPC CNAG
              </h1>
              <p className="text-[10px] text-slate-500 uppercase tracking-wider">
                Network & Governance
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Divider */}
      <div className="mx-4 h-px bg-slate-200" />

      {/* Navigation */}
      <nav className="flex-1 p-3 space-y-1 overflow-y-auto mt-2">
        {filteredNavItems.map((item) => {
          const active = isActive(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setMobileOpen(false)}
              className={`
                sidebar-item flex items-center gap-3 px-3 py-2.5 rounded-xl text-sm font-medium transition-all duration-200
                ${
                  active
                    ? "bg-blue-500/10 text-blue-700 border-l-0 shadow-sm"
                    : "text-slate-500 hover:text-slate-900"
                }
              `}
            >
              <item.icon
                className={`w-5 h-5 flex-shrink-0 ${
                  active ? "text-blue-600" : ""
                }`}
              />
              {!collapsed && <span>{item.label}</span>}
              {!collapsed && active && (
                <ChevronRight className="w-4 h-4 ml-auto text-blue-400" />
              )}
            </Link>
          );
        })}
      </nav>

      {/* User Profile */}
      <div className="p-4 border-t border-slate-200">
        <div className={`flex items-center ${collapsed ? "justify-center" : "gap-3"}`}>
          <div className="flex-shrink-0 w-9 h-9 rounded-lg bg-gradient-to-br from-blue-500 to-blue-600 flex items-center justify-center text-white font-semibold text-sm shadow-md">
            {session?.user?.name?.[0]?.toUpperCase() || "U"}
          </div>
          {!collapsed && (
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-slate-800 truncate">
                {session?.user?.name || "User"}
              </p>
              <div
                className={`inline-flex items-center gap-1 px-1.5 py-0.5 rounded text-[10px] font-medium border mt-0.5 ${
                  roleBadgeColors[userRole] || "bg-slate-100 text-slate-600 border-slate-200"
                }`}
              >
                <RoleIcon className="w-2.5 h-2.5" />
                {userRole}
              </div>
            </div>
          )}
        </div>
        <button
          onClick={() => signOut({ callbackUrl: "/login" })}
          className={`
            mt-3 w-full flex items-center gap-2 px-3 py-2 rounded-lg text-sm text-slate-500
            hover:text-red-600 hover:bg-red-50 transition-all duration-200
            ${collapsed ? "justify-center" : ""}
          `}
        >
          <LogOut className="w-4 h-4" />
          {!collapsed && <span>Sign Out</span>}
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Mobile Toggle */}
      <button
        onClick={() => setMobileOpen(!mobileOpen)}
        className="lg:hidden fixed top-4 left-4 z-50 p-2 rounded-xl bg-slate-800 text-white shadow-lg"
      >
        {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
      </button>

      {/* Mobile Overlay */}
      {mobileOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-black/50 z-40 backdrop-blur-sm"
          onClick={() => setMobileOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside
        className={`
          sidebar fixed lg:sticky top-0 left-0 z-40 h-screen
          transition-all duration-300 ease-in-out
          ${collapsed ? "w-[72px]" : "w-64"}
          ${mobileOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0"}
        `}
      >
        {sidebarContent}

        {/* Collapse Toggle - Desktop Only */}
        <button
          onClick={() => setCollapsed(!collapsed)}
          className="hidden lg:flex absolute -right-3 top-20 w-6 h-6 rounded-full bg-white border border-slate-200 items-center justify-center text-slate-400 hover:text-blue-600 hover:border-blue-200 transition-all shadow-sm"
        >
          <ChevronRight
            className={`w-3.5 h-3.5 transition-transform ${
              collapsed ? "" : "rotate-180"
            }`}
          />
        </button>
      </aside>
    </>
  );
}
