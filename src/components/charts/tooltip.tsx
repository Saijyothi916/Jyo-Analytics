"use client";

type Item = { name?: string | number; value?: unknown; color?: string; dataKey?: unknown };

export function ChartTooltip({
  active, payload, label, unit = "", labelFormatter,
}: {
  active?: boolean;
  payload?: readonly Item[];
  label?: string | number;
  unit?: string;
  labelFormatter?: (l: string) => string;
}) {
  if (!active || !payload?.length) return null;
  return (
    <div className="rounded-xl border bg-surface px-3 py-2 text-xs shadow-pop">
      <p className="mb-1 font-semibold text-foreground">{labelFormatter ? labelFormatter(String(label)) : label}</p>
      {payload.map((p) => (
        <p key={String(p.dataKey)} className="flex items-center gap-2 text-muted-foreground">
          <span className="size-2 rounded-full" style={{ background: p.color }} aria-hidden />
          {p.name}: <span className="font-medium tabular-nums text-foreground">{String(p.value)}{unit}</span>
        </p>
      ))}
    </div>
  );
}
