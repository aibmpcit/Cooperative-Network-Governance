import { cn } from "@/lib/utils";

/** Cooperative seal: two clasped arcs (members) around a rice stalk, in ochre on green. */
export function Seal({ size = 36, className }: { size?: number; className?: string }) {
  return (
    <svg width={size} height={size} viewBox="0 0 48 48" aria-hidden className={cn("shrink-0", className)}>
      <circle cx="24" cy="24" r="23" fill="#144a33" />
      <circle cx="24" cy="24" r="19.5" fill="none" stroke="#d3a14a" strokeWidth="1.2" />
      <path d="M13 29c3 5 8 7 11 7s8-2 11-7" fill="none" stroke="#d3a14a" strokeWidth="2.2" strokeLinecap="round" />
      <path d="M24 34V15" stroke="#f3e3bb" strokeWidth="1.8" strokeLinecap="round" />
      {[17, 21, 25].map((y) => (
        <g key={y}>
          <path d={`M24 ${y + 3}c-3.2-.4-5-2.4-5.4-5 3 .3 5 2 5.4 5z`} fill="#f3e3bb" />
          <path d={`M24 ${y + 3}c3.2-.4 5-2.4 5.4-5-3 .3-5 2-5.4 5z`} fill="#f3e3bb" />
        </g>
      ))}
    </svg>
  );
}

export function Wordmark({ light = false, compact = false }: { light?: boolean; compact?: boolean }) {
  return (
    <div className="flex min-w-0 items-center gap-2.5">
      <Seal size={compact ? 32 : 36} />
      {!compact && (
        <div className="min-w-0 leading-tight">
          <div className={cn("truncate font-serif text-[15px] font-semibold", light ? "text-white" : "text-ink")}>Barbaza MPC</div>
          <div className={cn("truncate text-[11.5px]", light ? "text-brand-200" : "text-ink-soft")}>Officers Information System</div>
        </div>
      )}
    </div>
  );
}
