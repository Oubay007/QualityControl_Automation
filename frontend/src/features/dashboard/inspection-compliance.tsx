import { CheckCircle2, Clock3, XCircle } from "lucide-react";

const data = [
  {
    label: "Completed on schedule",
    value: 46,
    icon: CheckCircle2,
  },
  {
    label: "Late inspections",
    value: 2,
    icon: Clock3,
  },
  {
    label: "Missed inspections",
    value: 0,
    icon: XCircle,
  },
];

export function InspectionCompliance() {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between">
        <div>
          <h2 className="text-sm font-semibold text-slate-950">
            Inspection compliance
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Scheduled inspections for today
          </p>
        </div>

        <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700">
          95.8%
        </span>
      </div>

      <div className="mt-6">
        <div className="h-2 overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-slate-900"
            style={{ width: "95.8%" }}
          />
        </div>
      </div>

      <div className="mt-6 divide-y divide-slate-100">
        {data.map((item) => {
          const Icon = item.icon;

          return (
            <div
              key={item.label}
              className="flex items-center justify-between py-3 first:pt-0 last:pb-0"
            >
              <div className="flex items-center gap-2.5">
                <Icon
                  className="h-4 w-4 text-slate-400"
                  strokeWidth={1.8}
                />

                <span className="text-sm text-slate-600">
                  {item.label}
                </span>
              </div>

              <span className="text-sm font-semibold text-slate-950">
                {item.value}
              </span>
            </div>
          );
        })}
      </div>
    </section>
  );
}