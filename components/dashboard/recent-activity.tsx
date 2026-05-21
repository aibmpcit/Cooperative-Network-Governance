"use client";

import { formatDateTime } from "@/lib/utils";
import {
  LogIn,
  Plus,
  Pencil,
  Trash2,
  RotateCcw,
  ToggleLeft,
  Activity,
} from "lucide-react";

const actionIcons: Record<string, React.ElementType> = {
  LOGIN: LogIn,
  LOGOUT: LogIn,
  CREATE: Plus,
  UPDATE: Pencil,
  DELETE: Trash2,
  RESTORE: RotateCcw,
  STATUS_CHANGE: ToggleLeft,
};

const actionColors: Record<string, string> = {
  LOGIN: "bg-blue-100 text-blue-600",
  LOGOUT: "bg-slate-100 text-slate-600",
  CREATE: "bg-emerald-100 text-emerald-600",
  UPDATE: "bg-amber-100 text-amber-600",
  DELETE: "bg-red-100 text-red-600",
  RESTORE: "bg-purple-100 text-purple-600",
  STATUS_CHANGE: "bg-cyan-100 text-cyan-600",
};

interface AuditLogEntry {
  id: number;
  actionType: string;
  module: string;
  description: string;
  createdAt: Date | string;
  user?: {
    fullName: string;
    username: string;
  } | null;
}

export function RecentActivity({ logs }: { logs: AuditLogEntry[] }) {
  if (!logs || logs.length === 0) {
    return (
      <div className="bg-white rounded-2xl shadow-sm border border-slate-200/60 p-6">
        <h3 className="text-base font-semibold text-slate-800 mb-4 flex items-center gap-2">
          <Activity className="w-5 h-5 text-blue-500" />
          Recent Activity
        </h3>
        <div className="flex items-center justify-center h-40 text-slate-400 text-sm">
          No recent activity
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl shadow-sm border border-slate-200/60 p-6 animate-fade-in">
      <h3 className="text-base font-semibold text-slate-800 mb-4 flex items-center gap-2">
        <Activity className="w-5 h-5 text-blue-500" />
        Recent Activity
      </h3>
      <div className="space-y-3">
        {logs.map((log, index) => {
          const Icon = actionIcons[log.actionType] || Activity;
          const colorClass =
            actionColors[log.actionType] || "bg-slate-100 text-slate-600";

          return (
            <div
              key={log.id}
              className="flex items-start gap-3 py-2 animate-fade-in opacity-0"
              style={{ animationDelay: `${index * 0.05}s` }}
            >
              <div className={`p-1.5 rounded-lg ${colorClass} flex-shrink-0`}>
                <Icon className="w-3.5 h-3.5" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm text-slate-700 truncate">
                  {log.description}
                </p>
                <div className="flex items-center gap-2 mt-0.5">
                  <span className="text-xs text-slate-400">
                    {log.user?.fullName || "System"}
                  </span>
                  <span className="text-xs text-slate-300">•</span>
                  <span className="text-xs text-slate-400">
                    {formatDateTime(log.createdAt)}
                  </span>
                </div>
              </div>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-slate-100 text-slate-500 font-medium flex-shrink-0">
                {log.module}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
