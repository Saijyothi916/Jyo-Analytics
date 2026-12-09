"use client";

import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from "recharts";
import { ChartTooltip } from "./tooltip";
import { ChartTable } from "./chart-table";

export type CompletionPoint = { label: string; full: string; percent: number; done: number; total: number };

/** Daily completion % (single series → no legend). */
export function CompletionChart({ data, height = 220 }: { data: CompletionPoint[]; height?: number }) {
  return (
    <figure>
      <div style={{ height }} aria-hidden>
        <ResponsiveContainer width="100%" height="100%">
          <BarChart data={data} barCategoryGap="22%" margin={{ top: 4, right: 4, bottom: 0, left: -18 }}>
            <CartesianGrid vertical={false} stroke="var(--border)" />
            <XAxis dataKey="label" tickLine={false} axisLine={false} interval="preserveStartEnd" minTickGap={8} tick={{ fill: "var(--muted-foreground)", fontSize: 12 }} />
            <YAxis tickLine={false} axisLine={false} domain={[0, 100]} ticks={[0, 50, 100]} tick={{ fill: "var(--muted-foreground)", fontSize: 12 }} />
            <Tooltip
              cursor={{ fill: "var(--surface-2)" }}
              content={(p) => (
                <ChartTooltip active={p.active} payload={p.payload as never} label={p.label as string} unit="%"
                  labelFormatter={(l) => {
                    const d = data.find((x) => x.label === l);
                    return d ? `${d.full} · ${d.done}/${d.total} tasks` : l;
                  }} />
              )}
            />
            <Bar dataKey="percent" name="Completed" fill="var(--chart-1)" radius={[4, 4, 0, 0]} maxBarSize={18} />
          </BarChart>
        </ResponsiveContainer>
      </div>
      <ChartTable caption="Daily completion" columns={["Day", "Completion %", "Tasks done", "Tasks planned"]} rows={data.map((d) => [d.full, d.percent, d.done, d.total])} />
    </figure>
  );
}
