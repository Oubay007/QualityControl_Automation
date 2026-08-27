import type { LucideIcon } from "lucide-react";
import { ArrowDownRight, ArrowUpRight } from "lucide-react";

interface KpiCardProps {
  label: string;
  value: string;
  change: string;
  trend: "up" | "down";
  icon: LucideIcon;
}

export function KpiCard({
  label,
  value,
  change,
  trend,
  icon: Icon,
}: KpiCardProps) {
  const positive =
    label === "Open Defects" ? trend === "down" : trend === "up";

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between">
        <div>
          <p className="text-sm font-medium text-slate-500">{label}</p>

          <p className="mt-2 text-2xl font-semibold tracking-tight text-slate-950">
            {value}
          </p>
        </div>

        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100">
          <Icon className="h-[18px] w-[18px] text-slate-600" strokeWidth={1.8} />
        </div>
      </div>

      <div className="mt-4 flex items-center gap-1.5 text-xs">
        {positive ? (
          <ArrowUpRight className="h-3.5 w-3.5 text-emerald-600" />
        ) : (
          <ArrowDownRight className="h-3.5 w-3.5 text-emerald-600" />
        )}

        <span className="font-medium text-emerald-600">{change}</span>

        <span className="text-slate-400">vs previous period</span>
      </div>
    </div>
  );
}