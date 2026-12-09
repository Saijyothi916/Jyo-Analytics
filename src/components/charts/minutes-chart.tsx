"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ChartTooltip } from "./tooltip";
import { ChartTable } from "./chart-table";

export type MinutesPoint = { label: string; full: string; planned: number; actual: number };

/** Planned vs actual learning minutes per day (two series → legend + tooltip). */
export function MinutesChart({ data, height = 240 }: { data: MinutesPoint[]; height?: number }) {
  return (
    <figure>
      <div className="mb-3 flex items-center gap-4 text-xs text-muted-foreground" aria-hidden>
        <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-[var(--chart-1)]" /> Actual</span>
        <span className="inline-flex items-center gap-1.5"><span className="size-2.5 rounded-sm bg-[var(--chart-2)]" /> Planned</span>
      </div>
      <div style={{ height }} aria-hidden>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} barGap={2} barCategoryGap="28%" margin={{ top: 4, right: 4, bottom: 0, left: -18 }}>
            <CartesianGrid vertical={false} stroke="var(--border)" />
            <XAxis dataKey="label" tickLine={false} axisLine={false} tick={{ fill: "var(--muted-foreground)", fontSize: 12 }} />
            <YAxis tickLine={false} axisLine={false} allowDecimals={false} tick={{ fill: "var(--muted-foreground)", fontSize: 12 }} />
            <Tooltip
              cursor={{ fill: "var(--surface-2)" }}
              content={(p) => (
                <ChartTooltip active={p.active} payload={p.payload as never} label={p.label as string} unit=" min"
                  labelFormatter={(l) => data.find((d) => d.label === l)?.full ?? l} />
              )}
            />
            <Bar dataKey="actual" name="Actual" fill="var(--chart-1)" radius={[4, 4, 0, 0]} maxBarSize={22} />
            <Bar dataKey="planned" name="Planned" fill="var(--chart-2)" radius={[4, 4, 0, 0]} maxBarSize={22} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <ChartTable caption="Learning minutes per day" columns={["Day", "Actual minutes", "Planned minutes"]} rows={data.map((d) => [d.full, d.actual, d.planned])} />
    </figure>
  );
}
