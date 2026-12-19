"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { Bell, CalendarClock, CheckCheck, ChevronDown, GraduationCap, LogOut, Menu, Search, UserRound } from "lucide-react";
import { toast } from "sonner";
import { useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { Avatar, run } from "../ui";
import { Wordmark } from "./logo";

function useOutside(open: boolean, close: () => void) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!open) return;
    const onDown = (e: MouseEvent) => ref.current && !ref.current.contains(e.target as Node) && close();
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && close();
    document.addEventListener("mousedown", onDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open, close]);
  return ref;
}

function NotificationBell() {
  const { notifications: list, actions } = useStore();
  const [open, setOpen] = useState(false);
  const ref = useOutside(open, () => setOpen(false));
  const router = useRouter();
  const unread = list.filter((n) => !n.read);
  const markRead = (keys: string[]) => void run(() => actions.markNotificationsRead(keys));

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((o) => !o)}
        className="relative rounded-md p-2 text-ink-soft hover:bg-stone-100 hover:text-ink"
        aria-label={`Notifications, ${unread.length} unread`}
        aria-expanded={open}
      >
        <Bell className="h-5 w-5" />
        {unread.length > 0 && (
          <span className="absolute right-1 top-1 flex h-4 min-w-4 items-center justify-center rounded-full bg-red-700 px-1 text-[10px] font-semibold text-white">{unread.length}</span>
        )}
      </button>
      {open && (
        <div className="absolute right-0 z-30 mt-2 w-[min(380px,calc(100vw-24px))] overflow-hidden rounded-lg border border-line bg-white shadow-lg">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <span className="text-sm font-semibold">Notifications</span>
            {unread.length > 0 && (
              <button onClick={() => markRead(unread.map((n) => n.key))} className="inline-flex items-center gap-1 text-[13px] text-brand-700 hover:underline">
                <CheckCheck className="h-3.5 w-3.5" /> Mark all as read
              </button>
            )}
          </div>
          <ul className="max-h-[360px] overflow-y-auto">
            {list.length === 0 && <li className="px-4 py-8 text-center text-sm text-ink-soft">Nothing needs your attention right now.</li>}
            {list.map((n) => {
              const isUnread = !n.read;
              const Icon = n.kind === "term" ? CalendarClock : GraduationCap;
              return (
                <li key={n.key} className={cn("flex gap-3 border-b border-line/70 px-4 py-3 last:border-0", isUnread && "bg-brand-50/50")}>
                  <Icon className={cn("mt-0.5 h-4 w-4 shrink-0", n.kind === "term" ? "text-ochre-600" : "text-brand-600")} aria-hidden />
                  <div className="min-w-0 flex-1">
                    <button
                      className="text-left"
                      onClick={() => {
                        if (isUnread) markRead([n.key]);
                        setOpen(false);
                        router.push(n.href);
                      }}
                    >
                      <div className={cn("text-[13px]", isUnread ? "font-semibold text-ink" : "text-ink")}>{n.title}</div>
                      <div className="mt-0.5 text-[13px] text-ink-soft">{n.body}</div>
                    </button>
                    {isUnread && (
                      <button onClick={() => markRead([n.key])} className="mt-1 text-xs text-brand-700 hover:underline">
                        Mark as read
                      </button>
                    )}
                  </div>
                </li>
              );
            })}
          </ul>
        </div>
      )}
    </div>
  );
}

function UserMenu() {
  const { user, roleName, actions } = useStore();
  const [open, setOpen] = useState(false);
  const ref = useOutside(open, () => setOpen(false));
  const router = useRouter();

  return (
    <div className="relative" ref={ref}>
      <button onClick={() => setOpen((o) => !o)} aria-expanded={open} className="flex items-center gap-2 rounded-md py-1 pl-1 pr-2 hover:bg-stone-100">
        <Avatar name={user.fullName} size={32} />
        <span className="hidden text-left leading-tight sm:block">
          <span className="block text-[13px] font-medium text-ink">{user.fullName}</span>
          <span className="block text-xs text-ink-soft">{roleName}</span>
        </span>
        <ChevronDown className="h-4 w-4 text-ink-soft" />
      </button>
      {open && (
        <div className="absolute right-0 z-30 mt-2 w-56 overflow-hidden rounded-lg border border-line bg-white py-1 shadow-lg">
          <div className="border-b border-line px-4 py-2.5 sm:hidden">
            <div className="text-[13px] font-medium">{user.fullName}</div>
            <div className="text-xs text-ink-soft">{roleName}</div>
          </div>
          <Link href="/dashboard/account" onClick={() => setOpen(false)} className="flex items-center gap-2 px-4 py-2 text-sm hover:bg-stone-50">
            <UserRound className="h-4 w-4 text-ink-soft" /> My account
          </Link>
          <button
            onClick={async () => {
              if (!(await run(() => actions.logout()))) return;
              toast.success("Signed out");
              router.replace("/login");
            }}
            className="flex w-full items-center gap-2 border-t border-line px-4 py-2 text-left text-sm text-red-700 hover:bg-red-50"
          >
            <LogOut className="h-4 w-4" /> Log out
          </button>
        </div>
      )}
    </div>
  );
}

/** Finds a record from any page. HR can't open officer profiles, so it searches trainings. */
function QuickSearch() {
  const { can } = useStore();
  const router = useRouter();
  const [value, setValue] = useState("");
  const list = can("officers.view") ? "officers" : "trainings";
  const label = list === "officers" ? "Find an officer by name or ID" : "Find a training";
  return (
    <form
      role="search"
      className="relative hidden w-full max-w-[340px] md:block"
      onSubmit={(e) => {
        e.preventDefault();
        if (!value.trim()) return;
        router.push(`/dashboard/${list}?q=${encodeURIComponent(value.trim())}`);
        setValue("");
      }}
    >
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-soft" aria-hidden />
      <input
        type="search"
        aria-label={label}
        placeholder={label}
        value={value}
        onChange={(e) => setValue(e.target.value)}
        className="h-10 w-full rounded-md bg-page pl-9 pr-3 text-sm text-ink placeholder:text-ink-soft focus:bg-white focus:outline-2 focus:outline-brand-600"
      />
    </form>
  );
}

export function Header({ onOpenMobile }: { onOpenMobile: () => void }) {
  return (
    <header className="no-print sticky top-0 z-20 flex h-16 items-center gap-3 border-b border-line bg-white/95 px-4 backdrop-blur sm:px-6">
      <button onClick={onOpenMobile} className="rounded-md p-2 text-ink-soft hover:bg-stone-100 lg:hidden" aria-label="Open menu">
        <Menu className="h-5 w-5" />
      </button>
      <div className="lg:hidden">
        <Wordmark compact />
      </div>
      <QuickSearch />
      <div className="ml-auto flex items-center gap-1 sm:gap-2">
        <NotificationBell />
        <UserMenu />
      </div>
    </header>
  );
}
