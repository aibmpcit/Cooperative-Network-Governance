"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";

// Single-series magnitude charts: one hue (narra green), no legend, recessive grid.
const BAR = "#2a7552";
const GRID = "#e6ebe7";
const AXIS = "#5b6862";

export type Datum = { label: string; value: number };

function ChartTooltip({ active, payload, unit }: { active?: boolean; payload?: { payload: Datum }[]; unit: string }) {
  if (!active || !payload?.length) return null;
  const d = payload[0]!.payload;
  return (
    <div className="rounded-md border border-line bg-white px-3 py-2 text-[13px] shadow-md">
      <div className="text-ink-soft">{d.label}</div>
      <div className="font-semibold tabular-nums text-ink">
        {d.value} {d.value === 1 ? unit : `${unit}s`}
      </div>
    </div>
  );
}

/** Horizontal bars, for category names too long for an x-axis. Every bar carries its value, so there is no axis. */
export function HBarChart({ data, unit = "officer" }: { data: Datum[]; unit?: string }) {
  if (!data.length) return <p className="py-10 text-center text-sm text-ink-soft">No data to chart yet.</p>;
  const max = Math.max(1, ...data.map((d) => d.value));
  return (
    <ul className="space-y-2.5">
      {data.map((d, i) => (
        <li key={i} className="grid grid-cols-[minmax(0,2fr)_minmax(0,3fr)] items-center gap-3 text-[13.5px]">
          <span className="leading-snug text-ink">{d.label}</span>
          <span className="flex items-center gap-2">
            <span aria-hidden className="h-4 min-w-[2px] rounded-r bg-brand-500" style={{ width: `calc((100% - 28px) * ${d.value / max})` }} />
            <span className="tabular-nums text-ink-soft">
              {d.value}
              <span className="sr-only"> {d.value === 1 ? unit : `${unit}s`}</span>
            </span>
          </span>
        </li>
      ))}
    </ul>
  );
}

/** Vertical bars, for short ordered categories (months, action types). */
export function VBarChart({ data, unit = "item", height = 220 }: { data: Datum[]; unit?: string; height?: number }) {
  if (!data.length) return <p className="py-10 text-center text-sm text-ink-soft">No data to chart yet.</p>;
  return (
    <div style={{ height }} role="img" aria-label={`Bar chart: ${data.map((d) => `${d.label} ${d.value}`).join(", ")}`}>
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 16, right: 8, bottom: 0, left: -18 }} barCategoryGap="22%">
          <CartesianGrid vertical={false} stroke={GRID} />
          <XAxis dataKey="label" tick={{ fontSize: 11.5, fill: AXIS }} axisLine={{ stroke: GRID }} tickLine={false} interval={0} />
          <YAxis allowDecimals={false} tick={{ fontSize: 12, fill: AXIS }} axisLine={false} tickLine={false} />
          <Tooltip cursor={{ fill: "rgba(20,74,51,0.06)" }} content={<ChartTooltip unit={unit} />} />
          <Bar dataKey="value" isAnimationActive={false} fill={BAR} radius={[4, 4, 0, 0]} maxBarSize={36} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}
