"use client";

import * as Icons from "lucide-react";
import { TrendingUp, TrendingDown, Minus } from "lucide-react";

interface StatsCardProps {
  title: string;
  value: number | string;
  iconName: string;
  gradient: string;
  delay?: number;
  trend?: { value: number; label: string };
}

export function StatsCard({
  title,
  value,
  iconName,
  gradient,
  delay = 0,
  trend,
}: StatsCardProps) {
  const Icon = (Icons as any)[iconName] as React.ElementType;

  return (
    <div
      className="animate-fade-in opacity-0"
      style={{ animationDelay: `${delay * 0.1}s` }}
    >
      <div className="relative overflow-hidden bg-white rounded-2xl shadow-sm border border-slate-200/60 p-6 hover:shadow-md transition-shadow duration-300 group">
        <div
          className={`absolute top-0 right-0 w-32 h-32 ${gradient} opacity-[0.06] rounded-full -translate-y-8 translate-x-8 group-hover:opacity-[0.1] transition-opacity duration-300`}
        />
        <div className="flex items-start justify-between relative">
          <div className="space-y-2">
            <p className="text-sm font-medium text-slate-500">{title}</p>
            <p className="text-3xl font-bold text-slate-800">{value}</p>
            {trend && (
              <div className="flex items-center gap-1 text-xs">
                {trend.value > 0 ? (
                  <TrendingUp className="w-3 h-3 text-emerald-500" />
                ) : trend.value < 0 ? (
                  <TrendingDown className="w-3 h-3 text-red-500" />
                ) : (
                  <Minus className="w-3 h-3 text-slate-400" />
                )}
                <span className={trend.value > 0 ? "text-emerald-600" : trend.value < 0 ? "text-red-600" : "text-slate-500"}>
                  {trend.label}
                </span>
              </div>
            )}
          </div>
          <div className={`p-3 rounded-xl ${gradient} shadow-lg`}>
            {Icon && <Icon className="w-6 h-6 text-white" />}
          </div>
        </div>
      </div>
    </div>
  );
}
