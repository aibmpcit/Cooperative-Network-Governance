"use client";

import { usePathname, useRouter } from "next/navigation";
import { useSession } from "next-auth/react";
import { Bell, Search, LogOut, User } from "lucide-react";
import { useState, useEffect } from "react";
import { markAsReadAction, markAllAsReadAction } from "@/app/dashboard/notifications-actions";

const routeTitles: Record<string, string> = {
  "/dashboard": "Dashboard",
  "/dashboard/officers": "Officers Management",
  "/dashboard/trainings": "Trainings Management",
  "/dashboard/users": "User Management",
  "/dashboard/reference-data": "Reference Data",
  "/dashboard/audit-trail": "Audit Trail",
};

export function Header() {
  const pathname = usePathname();
  const router = useRouter();
  const { data: session } = useSession();
  const [showNotifications, setShowNotifications] = useState(false);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [searchQuery, setSearchQuery] = useState("");

  const fetchNotifications = async () => {
    try {
      const res = await fetch("/api/notifications");
      if (res.ok) {
        const data = await res.json();
        setNotifications(data);
      }
    } catch (error) {
      console.error("Failed to fetch notifications:", error);
    }
  };

  useEffect(() => {
    if (session) {
      fetchNotifications();
      const interval = setInterval(fetchNotifications, 30000); // Poll every 30s
      return () => clearInterval(interval);
    }
  }, [session]);

  const handleMarkAsRead = async (id: number, link?: string) => {
    await markAsReadAction(id);
    setNotifications(prev => prev.map(n => n.id === id ? { ...n, isRead: true } : n));
    if (link) {
      router.push(link);
      setShowNotifications(false);
    }
  };

  const handleMarkAllAsRead = async () => {
    await markAllAsReadAction();
    setNotifications(prev => prev.map(n => ({ ...n, isRead: true })));
  };

  const unreadCount = notifications.filter(n => !n.isRead).length;

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      router.push(`/dashboard/officers?search=${encodeURIComponent(searchQuery)}`);
    }
  };

  // Find the most specific matching route title
  let title = "Dashboard";
  const sortedRoutes = Object.keys(routeTitles).sort(
    (a, b) => b.length - a.length
  );
  for (const route of sortedRoutes) {
    if (pathname.startsWith(route)) {
      title = routeTitles[route];
      break;
    }
  }

  const now = new Date();
  const greeting = now.getHours() < 12 ? "Good morning" : now.getHours() < 18 ? "Good afternoon" : "Good evening";

  const getTimeAgo = (date: string) => {
    const seconds = Math.floor((new Date().getTime() - new Date(date).getTime()) / 1000);
    if (seconds < 60) return "Just now";
    const minutes = Math.floor(seconds / 60);
    if (minutes < 60) return `${minutes}m ago`;
    const hours = Math.floor(minutes / 60);
    if (hours < 24) return `${hours}h ago`;
    return new Date(date).toLocaleDateString();
  };

  return (
    <header className="sticky top-0 z-30 bg-white/80 backdrop-blur-xl border-b border-slate-200/60">
      <div className="flex items-center justify-between px-6 py-4">
        <div>
          <h1 className="text-xl font-bold text-slate-800">{title}</h1>
          <p className="text-sm text-slate-500 mt-0.5">
            {greeting}, <span className="font-medium text-slate-700">{session?.user?.name?.split(" ")[0]}</span>
          </p>
        </div>
        <div className="flex items-center gap-3">
          {/* Search */}
          <form onSubmit={handleSearch} className="hidden md:flex items-center gap-2 bg-slate-100 rounded-xl px-3 py-2 text-sm text-slate-500 w-64 focus-within:ring-2 focus-within:ring-blue-500/20 transition-all">
            <Search className="w-4 h-4" />
            <input
              type="text"
              placeholder="Search officers..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="bg-transparent border-none outline-none w-full text-slate-700 placeholder-slate-400"
            />
          </form>

          {/* Notifications */}
          <div className="relative">
            <button 
              onClick={() => setShowNotifications(!showNotifications)}
              className={`relative p-2 rounded-xl transition-colors ${showNotifications ? 'bg-blue-50 text-blue-600' : 'hover:bg-slate-100 text-slate-500 hover:text-slate-700'}`}
            >
              <Bell className="w-5 h-5" />
              {unreadCount > 0 && (
                <span className="absolute top-1.5 right-1.5 w-2 h-2 bg-blue-500 rounded-full animate-pulse" />
              )}
            </button>

            {showNotifications && (
              <>
                <div className="fixed inset-0 z-10" onClick={() => setShowNotifications(false)} />
                <div className="absolute right-0 mt-2 w-80 bg-white rounded-2xl shadow-xl border border-slate-200/60 overflow-hidden z-20 animate-scale-in origin-top-right">
                  <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
                    <h3 className="font-semibold text-slate-800 text-sm">Notifications</h3>
                    {unreadCount > 0 && (
                      <span className="text-[10px] font-bold text-blue-600 bg-blue-100 px-2 py-0.5 rounded-full uppercase">
                        {unreadCount} New
                      </span>
                    )}
                  </div>
                  <div className="divide-y divide-slate-100 max-h-96 overflow-y-auto">
                    {notifications.length === 0 ? (
                      <div className="p-8 text-center text-slate-400 text-sm italic">
                        No notifications yet.
                      </div>
                    ) : (
                      notifications.map((n) => (
                        <div 
                          key={n.id} 
                          onClick={() => handleMarkAsRead(n.id, n.link)}
                          className={`p-4 hover:bg-slate-50 transition-colors cursor-pointer group relative ${!n.isRead ? 'bg-blue-50/30' : ''}`}
                        >
                          {!n.isRead && (
                            <div className="absolute top-4 right-4 w-1.5 h-1.5 bg-blue-500 rounded-full" />
                          )}
                          <p className={`text-sm font-medium ${!n.isRead ? 'text-slate-900' : 'text-slate-600'} group-hover:text-blue-600 transition-colors`}>
                            {n.title}
                          </p>
                          <p className="text-xs text-slate-500 mt-0.5">{n.description}</p>
                          <p className="text-[10px] text-slate-400 mt-2">{getTimeAgo(n.createdAt)}</p>
                        </div>
                      ))
                    )}
                  </div>
                  <div className="p-3 bg-slate-50/50 border-t border-slate-100 text-center">
                    <button 
                      onClick={handleMarkAllAsRead}
                      className="text-xs font-medium text-blue-600 hover:text-blue-700 transition-colors"
                    >
                      Mark all as read
                    </button>
                  </div>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
}
