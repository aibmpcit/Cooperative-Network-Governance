"use client";

import { useState, useTransition, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Search, ChevronLeft, ChevronRight, Filter, LogIn, Plus, Pencil, Trash2, RotateCcw, ToggleLeft, Activity } from "lucide-react";
import { formatDateTime } from "@/lib/utils";

const actionIcons: Record<string, React.ElementType> = { LOGIN: LogIn, LOGOUT: LogIn, CREATE: Plus, UPDATE: Pencil, DELETE: Trash2, RESTORE: RotateCcw, STATUS_CHANGE: ToggleLeft };
const actionColors: Record<string, string> = {
  LOGIN: "bg-blue-100 text-blue-600",
  LOGOUT: "bg-slate-100 text-slate-600",
  CREATE: "bg-emerald-100 text-emerald-600",
  UPDATE: "bg-amber-100 text-amber-600",
  DELETE: "bg-red-100 text-red-600",
  RESTORE: "bg-purple-100 text-purple-600",
  STATUS_CHANGE: "bg-cyan-100 text-cyan-600",
};

interface Props { logs: any[]; total: number; page: number; totalPages: number; filters: any; }

export function AuditTrailClient({ logs, total, page, totalPages, filters }: Props) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [search, setSearch] = useState(filters.search || "");
  const [actionType, setActionType] = useState(filters.actionType || "");
  const [module, setModule] = useState(filters.module || "");
  const [isPending, startTransition] = useTransition();

  // Sync state with URL props (e.g. when navigating or using back button)
  useEffect(() => {
    setActionType(filters.actionType || "");
    setModule(filters.module || "");
    setSearch(filters.search || "");
  }, [filters.actionType, filters.module, filters.search]);

  const updateFilters = (key: string, value: string) => {
    const params = new URLSearchParams(searchParams.toString());
    if (value) { params.set(key, value); } else { params.delete(key); }
    
    // Always sync the search parameter with the current input state
    // so that if the user cleared the input but didn't press search, it clears the filter.
    if (key !== "search") {
      if (search) { params.set("search", search); } else { params.delete("search"); }
    }
    
    params.set("page", "1");
    startTransition(() => {
      router.push(`/dashboard/audit-trail?${params.toString()}`);
    });
  };

  const handleSearch = (e: React.FormEvent) => { e.preventDefault(); updateFilters("search", search); };
  const goToPage = (p: number) => { const params = new URLSearchParams(searchParams.toString()); params.set("page", String(p)); router.push(`/dashboard/audit-trail?${params.toString()}`); };

  const handleActionChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setActionType(e.target.value);
    updateFilters("actionType", e.target.value);
  };

  const handleModuleChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    setModule(e.target.value);
    updateFilters("module", e.target.value);
  };

  return (
    <div className="space-y-6 animate-fade-in">
      <div>
        <h2 className="text-lg font-semibold text-slate-800">Audit Trail</h2>
        <p className="text-sm text-slate-500">{total} total log entries</p>
      </div>

      {/* Filters */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200/60 p-4">
        <div className="flex flex-col sm:flex-row gap-3">
          <form onSubmit={handleSearch} className="flex-1 flex gap-2">
            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
              <input type="text" value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search logs..." className="w-full pl-10 pr-4 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30" />
            </div>
            <button type="submit" disabled={isPending} className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 rounded-xl text-sm font-medium text-slate-600 disabled:opacity-50">Search</button>
          </form>
          <select value={actionType} onChange={handleActionChange} disabled={isPending} className="px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 disabled:opacity-50">
            <option value="">All Actions</option>
            <option value="LOGIN">Login</option>
            <option value="LOGOUT">Logout</option>
            <option value="CREATE">Create</option>
            <option value="UPDATE">Update</option>
            <option value="DELETE">Delete</option>
            <option value="HARD_DELETE">Hard Delete</option>
            <option value="RESTORE">Restore</option>
            <option value="STATUS_CHANGE">Status Change</option>
          </select>
          <select value={module} onChange={handleModuleChange} disabled={isPending} className="px-3 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/30 disabled:opacity-50">
            <option value="">All Modules</option>
            <option value="Authentication">Authentication</option>
            <option value="Officers">Officers</option>
            <option value="Trainings">Trainings</option>
            <option value="Users">Users</option>
            <option value="Reference Data">Reference Data</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200/60 overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full data-table">
            <thead>
              <tr className="bg-slate-50/80">
                <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase">Action</th>
                <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase">User</th>
                <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase">Module</th>
                <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase">Description</th>
                <th className="text-left px-6 py-3 text-xs font-semibold text-slate-500 uppercase">Date & Time</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {logs.length === 0 ? (
                <tr><td colSpan={5} className="text-center py-12 text-slate-400">No audit logs found</td></tr>
              ) : logs.map((log: any) => {
                const Icon = actionIcons[log.actionType] || Activity;
                const colorClass = actionColors[log.actionType] || "bg-slate-100 text-slate-600";
                return (
                  <tr key={log.id} className="hover:bg-slate-50/50">
                    <td className="px-6 py-3">
                      <div className="flex items-center gap-2">
                        <div className={`p-1.5 rounded-lg ${colorClass}`}><Icon className="w-3.5 h-3.5" /></div>
                        <span className="text-xs font-medium text-slate-600">{log.actionType}</span>
                      </div>
                    </td>
                    <td className="px-6 py-3 text-sm text-slate-600">{log.user?.fullName || "System"}</td>
                    <td className="px-6 py-3"><span className="text-xs px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 font-medium">{log.module}</span></td>
                    <td className="px-6 py-3 text-sm text-slate-600 max-w-xs truncate">{log.description}</td>
                    <td className="px-6 py-3 text-sm text-slate-500">{formatDateTime(log.createdAt)}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {totalPages > 1 && (
          <div className="flex items-center justify-between px-6 py-4 border-t border-slate-100">
            <p className="text-sm text-slate-500">Page {page} of {totalPages}</p>
            <div className="flex gap-2">
              <button onClick={() => goToPage(page - 1)} disabled={page <= 1} className="p-2 rounded-lg hover:bg-slate-100 text-slate-400 disabled:opacity-30"><ChevronLeft className="w-4 h-4" /></button>
              <button onClick={() => goToPage(page + 1)} disabled={page >= totalPages} className="p-2 rounded-lg hover:bg-slate-100 text-slate-400 disabled:opacity-30"><ChevronRight className="w-4 h-4" /></button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
