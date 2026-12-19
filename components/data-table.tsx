"use client";

import { useMemo } from "react";
import {
  rowSortingFeature,
  tableFeatures,
  useTable,
  type ColumnDef,
  type SortingState,
  type Updater,
  type RowData,
} from "@tanstack/react-table";
import { ArrowDown, ArrowUp, ChevronLeft, ChevronRight, ChevronsUpDown, Search, SlidersHorizontal, X } from "lucide-react";
import { useEffect, useId, useState } from "react";
import { useQueryState } from "@/lib/use-query-state";
import type { Paging } from "@/lib/types";
import { cn } from "@/lib/utils";
import { Button, EmptyState, Input, Select, type Option } from "./ui";

const features = tableFeatures({ rowSortingFeature });

export type Col<T> = {
  id: string;
  header: string;
  cell: (row: T) => React.ReactNode;
  /** The server sorts by this column's id. */
  sortable?: boolean;
  className?: string;
};

export function DataTable<T extends RowData>({
  rows,
  columns,
  getRowId,
  defaultSort,
  empty,
  paging,
  pageSize = 10,
  rowClassName,
}: {
  /** The current page only; the server has already filtered and sorted it. */
  rows: T[];
  paging: Paging;
  columns: Col<T>[];
  getRowId: (row: T) => string;
  defaultSort?: { id: string; desc?: boolean };
  empty: React.ReactNode;
  pageSize?: number;
  rowClassName?: (row: T) => string | undefined;
}) {
  const q = useQueryState();
  const sortId = q.get("sort") || defaultSort?.id || "";
  const desc = q.get("sort") ? q.get("dir") === "desc" : !!defaultSort?.desc;
  const sorting: SortingState = useMemo(() => (sortId ? [{ id: sortId, desc }] : []), [sortId, desc]);
  const { total, page, size } = paging;
  const pageCount = Math.max(1, Math.ceil(total / size));

  const tsColumns = useMemo<ColumnDef<typeof features, T>[]>(
    () =>
      columns.map((c) => ({
        id: c.id,
        header: c.header,
        enableSorting: !!c.sortable,
        cell: ({ row }) => c.cell(row.original),
      })),
    [columns],
  );

  const onSortingChange = (updater: Updater<SortingState>) => {
    const next = typeof updater === "function" ? updater(sorting) : updater;
    const s = next[0];
    q.set({ sort: s?.id ?? null, dir: s ? (s.desc ? "desc" : "asc") : null });
  };

  const table = useTable({
    features,
    columns: tsColumns,
    data: rows,
    getRowId: (r: T) => getRowId(r),
    state: { sorting },
    onSortingChange,
    manualSorting: true,
    enableSortingRemoval: false,
  });

  const classFor = (id: string) => columns.find((c) => c.id === id)?.className;
  const from = total === 0 ? 0 : (page - 1) * size + 1;
  const to = Math.min(page * size, total);

  return (
    <div>
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px] border-collapse text-sm">
          <thead>
            {table.getHeaderGroups().map((group) => (
              <tr key={group.id} className="border-b border-line bg-stone-50/70">
                {group.headers.map((header) => {
                  const sorted = header.column.getIsSorted();
                  const canSort = header.column.getCanSort();
                  return (
                    <th
                      key={header.id}
                      scope="col"
                      aria-sort={sorted ? (sorted === "asc" ? "ascending" : "descending") : undefined}
                      className={cn("px-4 py-2.5 text-left text-[12.5px] font-semibold text-ink-soft", classFor(header.column.id))}
                    >
                      {canSort ? (
                        <button
                          type="button"
                          onClick={header.column.getToggleSortingHandler()}
                          className="inline-flex items-center gap-1 rounded hover:text-ink focus-visible:outline-2 focus-visible:outline-brand-600"
                        >
                          <table.FlexRender header={header} />
                          {sorted === "asc" ? <ArrowUp className="h-3.5 w-3.5" /> : sorted === "desc" ? <ArrowDown className="h-3.5 w-3.5" /> : <ChevronsUpDown className="h-3.5 w-3.5 opacity-40" />}
                        </button>
                      ) : (
                        <table.FlexRender header={header} />
                      )}
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody>
            {table.getRowModel().rows.map((row) => (
              <tr key={row.id} className={cn("border-b border-line/70 last:border-b-0 hover:bg-brand-50/40", rowClassName?.(row.original))}>
                {row.getAllCells().map((cell) => (
                  <td key={cell.id} className={cn("px-4 py-3 align-middle text-ink", classFor(cell.column.id))}>
                    <table.FlexRender cell={cell} />
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {total === 0 && empty}
      </div>
      {total > 0 && (
        <div className="no-print flex flex-wrap items-center justify-between gap-3 border-t border-line px-4 py-3 text-[13px] text-ink-soft">
          <div className="flex items-center gap-2">
            <span>
              Showing <strong className="font-semibold text-ink">{from}–{to}</strong> of {total}
            </span>
            <Select
              aria-label="Rows per page"
              className="h-8 w-[132px] py-0 text-[13px]"
              value={String(size)}
              onChange={(e) => q.set({ size: e.target.value === String(pageSize) ? null : e.target.value })}
              options={[10, 25, 50].map((n) => ({ value: String(n), label: `${n} / page` }))}
            />
          </div>
          <div className="flex items-center gap-1">
            <Button variant="secondary" size="sm" aria-label="Previous page" disabled={page <= 1} onClick={() => q.set({ page: String(page - 1) })}>
              <ChevronLeft className="h-4 w-4" />
            </Button>
            <span className="px-2">
              Page {page} of {pageCount}
            </span>
            <Button variant="secondary" size="sm" aria-label="Next page" disabled={page >= pageCount} onClick={() => q.set({ page: String(page + 1) })}>
              <ChevronRight className="h-4 w-4" />
            </Button>
          </div>
        </div>
      )}
    </div>
  );
}

/* ───────────── Filter controls bound to the URL ───────────── */

export function SearchBox({ param = "q", placeholder }: { param?: string; placeholder: string }) {
  const q = useQueryState();
  const urlValue = q.get(param);
  const [value, setValue] = useState(urlValue);
  const [seen, setSeen] = useState(urlValue);
  const [sent, setSent] = useState(urlValue);
  // Follow outside changes such as "Clear filters", but never let a slow response undo newer typing.
  if (urlValue !== seen) {
    setSeen(urlValue);
    if (urlValue !== sent) {
      setValue(urlValue);
      setSent(urlValue);
    }
  }
  useEffect(() => {
    const next = value.trim();
    if (next === sent) return;
    const t = setTimeout(() => {
      setSent(next);
      q.set({ [param]: next || null });
    }, 300);
    return () => clearTimeout(t);
  }, [value, sent, param, q]);
  return (
    <div className="relative min-w-[220px] flex-1">
      <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-stone-400" aria-hidden />
      <Input aria-label={placeholder} value={value} onChange={(e) => setValue(e.target.value)} placeholder={placeholder} className="pl-9" />
    </div>
  );
}

export function FilterSelect({ param, label, options }: { param: string; label: string; options: Option[] }) {
  const q = useQueryState();
  return (
    <label className="block min-w-[150px] flex-1 sm:flex-none">
      <span className="sr-only">{label}</span>
      <Select aria-label={label} value={q.get(param)} onChange={(e) => q.set({ [param]: e.target.value || null })} options={options} placeholder={`All ${label.toLowerCase()}`} className="text-[13px]" />
    </label>
  );
}

export function FilterDateRange({ fromParam = "from", toParam = "to", label }: { fromParam?: string; toParam?: string; label: string }) {
  const q = useQueryState();
  return (
    <fieldset className="flex flex-wrap items-center gap-1.5">
      <legend className="sr-only">{label}</legend>
      <span className="whitespace-nowrap text-[13px] text-ink-soft">{label}</span>
      <Input type="date" aria-label={`${label} from`} value={q.get(fromParam)} onChange={(e) => q.set({ [fromParam]: e.target.value || null })} className="h-10 w-[150px] min-w-0 flex-1 text-[13px] sm:flex-none" />
      <span className="text-ink-soft">to</span>
      <Input type="date" aria-label={`${label} to`} value={q.get(toParam)} onChange={(e) => q.set({ [toParam]: e.target.value || null })} className="h-10 w-[150px] min-w-0 flex-1 text-[13px] sm:flex-none" />
    </fieldset>
  );
}

/** `more` holds the less-used filters. It starts open when one of them is already set. */
export function FilterBar({ children, keys, more, moreKeys = [] }: { children: React.ReactNode; keys: string[]; more?: React.ReactNode; moreKeys?: string[] }) {
  const q = useQueryState();
  const moreActive = moreKeys.filter((k) => q.get(k)).length;
  const [opened, setOpened] = useState(moreActive > 0);
  const moreId = useId();
  const active = keys.filter((k) => q.get(k)).length;
  return (
    <div className="no-print flex flex-wrap items-center gap-2 border-b border-line p-4">
      {children}
      {more && (
        <Button variant="secondary" className="px-3 text-[13px]" aria-expanded={opened} aria-controls={moreId} onClick={() => setOpened((o) => !o)}>
          <SlidersHorizontal className="h-4 w-4 text-ink-soft" /> {opened ? "Fewer filters" : "More filters"}
          {!opened && moreActive > 0 && <span className="rounded-full bg-brand-700 px-1.5 text-xs leading-5 text-white">{moreActive}</span>}
        </Button>
      )}
      {more && (
        <div id={moreId} hidden={!opened} className={cn("order-last w-full flex-wrap items-center gap-2 pt-1", opened && "flex")}>
          {more}
        </div>
      )}
      {active > 0 && (
        <Button variant="ghost" size="sm" onClick={() => q.set(Object.fromEntries(keys.map((k) => [k, null])))}>
          <X className="h-3.5 w-3.5" /> Clear {active} filter{active > 1 ? "s" : ""}
        </Button>
      )}
    </div>
  );
}

export { EmptyState };
