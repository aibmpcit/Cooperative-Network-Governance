"use client";

import { useState } from "react";
import { FileSpreadsheet, FileText, Printer, Sheet, X } from "lucide-react";
import { toast } from "sonner";
import { useStore } from "@/lib/store";
import { useQueryState } from "@/lib/use-query-state";
import { describeFilters, FILTER_FIELDS, REPORTS, type ReportData, type ReportDef } from "@/lib/reports";
import { COOP_NAME, exportCSV, exportPDF, exportXLSX, type ReportMeta } from "@/lib/export";
import { cn, errorMessage, fmtDateTime } from "@/lib/utils";
import { Button, EmptyState, Input, PageHeader, Select } from "@/components/ui";

const MAX_PREVIEW = 200;

export function ReportsView({ reportId, data, generatedAt }: { reportId: string; data: ReportData; generatedAt: string }) {
  const { db, can, user, actions } = useStore();
  const q = useQueryState();
  const [busy, setBusy] = useState<string | null>(null);
  const available = REPORTS.filter((r) => can(r.perm));
  const def: ReportDef = available.find((r) => r.id === reportId)!;
  const f = Object.fromEntries(def.filters.map((k) => [k, q.get(k)]));
  const filters = describeFilters(db, def, f);
  const meta = (): ReportMeta => ({ title: def.title, filters, generatedBy: user.fullName, generatedAt: new Date() });

  const doExport = async (kind: "PDF" | "Excel" | "CSV" | "Print") => {
    setBusy(kind);
    try {
      await actions.logExport(def.id, kind, filters);
      if (kind === "PDF") await exportPDF(data, meta());
      if (kind === "Excel") await exportXLSX(data, meta());
      if (kind === "CSV") exportCSV(data, meta());
      if (kind === "Print") setTimeout(() => window.print(), 50);
      else toast.success(`${def.title} exported as ${kind}`);
    } catch (e) {
      toast.error(errorMessage(e));
    } finally {
      setBusy(null);
    }
  };

  const activeFilters = def.filters.filter((k) => f[k]).length;

  return (
    <>
      <PageHeader title="Reports" description="Choose a report, set filters, then print or export. Every export is recorded in the audit trail." />
      <div className="grid gap-6 lg:grid-cols-[260px_1fr]">
        <nav aria-label="Reports" className="no-print space-y-1">
          {available.map((r) => (
            <button
              key={r.id}
              aria-current={r.id === def.id ? "page" : undefined}
              onClick={() => q.set({ report: r.id, ...Object.fromEntries(Object.keys(FILTER_FIELDS).map((k) => [k, null])) })}
              className={cn("block w-full rounded-md px-3 py-2.5 text-left transition-colors", r.id === def.id ? "bg-white ring-1 ring-line" : "hover:bg-white/60")}
            >
              <div className={cn("text-sm", r.id === def.id ? "font-semibold text-brand-800" : "text-ink")}>{r.title}</div>
              <div className="mt-0.5 text-xs leading-snug text-ink-soft">{r.description}</div>
            </button>
          ))}
        </nav>

        <div className="min-w-0 space-y-4">
          <div className="no-print rounded-lg border border-line bg-white p-4">
            <div className="flex flex-wrap items-end gap-3">
              {def.filters.map((k) => {
                const field = FILTER_FIELDS[k];
                return (
                  <label key={k} className="block w-full sm:w-auto">
                    <span className="mb-1 block text-xs text-ink-soft">{field.label}</span>
                    {field.kind === "date" ? (
                      <Input type="date" value={f[k]} onChange={(e) => q.set({ [k]: e.target.value || null })} className="w-full text-[13px] sm:w-[150px]" />
                    ) : (
                      <Select value={f[k]} onChange={(e) => q.set({ [k]: e.target.value || null })} options={field.options!(db, f[k]!)} placeholder="All" className="w-full text-[13px] sm:w-[190px]" />
                    )}
                  </label>
                );
              })}
              {activeFilters > 0 && (
                <Button variant="ghost" size="sm" className="mb-1" onClick={() => q.set(Object.fromEntries(def.filters.map((k) => [k, null])))}>
                  <X className="h-3.5 w-3.5" /> Clear filters
                </Button>
              )}
            </div>
            <div className="mt-4 flex flex-wrap gap-2 border-t border-line pt-4">
              <Button variant="secondary" size="sm" onClick={() => doExport("Print")} disabled={!!busy}>
                <Printer className="h-4 w-4" /> Print
              </Button>
              <Button variant="secondary" size="sm" onClick={() => doExport("PDF")} loading={busy === "PDF"} disabled={!!busy || !data.rows.length}>
                <FileText className="h-4 w-4" /> Export PDF
              </Button>
              <Button variant="secondary" size="sm" onClick={() => doExport("Excel")} loading={busy === "Excel"} disabled={!!busy || !data.rows.length}>
                <FileSpreadsheet className="h-4 w-4" /> Export Excel
              </Button>
              <Button variant="secondary" size="sm" onClick={() => doExport("CSV")} loading={busy === "CSV"} disabled={!!busy || !data.rows.length}>
                <Sheet className="h-4 w-4" /> Export CSV
              </Button>
            </div>
          </div>

          {/* The report document: identical on screen and in print */}
          <article className="rounded-lg border border-line bg-white">
            <header className="border-b border-line px-6 py-5">
              <div className="text-[13px] font-semibold text-brand-700">{COOP_NAME}</div>
              <h2 className="mt-1 font-serif text-2xl font-semibold text-ink">{def.title}</h2>
              <dl className="mt-3 grid gap-x-8 gap-y-1 text-[12.5px] sm:grid-cols-2">
                <div>
                  <dt className="inline text-ink-soft">Filters: </dt>
                  <dd className="inline text-ink">{filters}</dd>
                </div>
                <div>
                  <dt className="inline text-ink-soft">Generated: </dt>
                  <dd className="inline text-ink">
                    {fmtDateTime(generatedAt)} by {user.fullName}
                  </dd>
                </div>
                {data.summary && (
                  <div>
                    <dt className="inline text-ink-soft">Summary: </dt>
                    <dd className="inline text-ink">{data.summary}</dd>
                  </div>
                )}
              </dl>
            </header>
            {data.rows.length === 0 ? (
              <EmptyState title="No records match these filters">Clear a filter or widen the date range.</EmptyState>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-[13px]">
                  <thead>
                    <tr className="border-b border-line bg-stone-50/70 text-left">
                      {data.columns.map((c) => (
                        <th key={c} scope="col" className="whitespace-nowrap px-4 py-2.5 text-[12px] font-semibold text-ink-soft">
                          {c}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {data.rows.slice(0, MAX_PREVIEW).map((row, i) => (
                      <tr key={i} className="border-b border-line/70 last:border-0">
                        {row.map((cell, j) => (
                          <td key={j} className={cell.length < 28 ? "whitespace-nowrap px-4 py-2 align-top text-ink" : "px-4 py-2 align-top text-ink"}>
                            {cell}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
                {data.rows.length > MAX_PREVIEW && <p className="no-print px-4 py-3 text-[13px] text-ink-soft">Showing the first {MAX_PREVIEW} of {data.rows.length} rows. Exports include every row.</p>}
              </div>
            )}
          </article>
        </div>
      </div>
    </>
  );
}
