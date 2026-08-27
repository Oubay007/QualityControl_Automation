import { AlertTriangle, ChevronRight } from "lucide-react";

const alerts = [
  {
    title: "MC-117 requires attention",
    description:
      "Dimensional measurement exceeded the configured tolerance.",
    severity: "High",
  },
  {
    title: "Article A-204 defect rate increased",
    description:
      "Current defect rate is above the configured threshold.",
    severity: "Medium",
  },
];

export function QualityAlerts() {
  return (
    <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center justify-between border-b border-slate-100 p-5">
        <div>
          <h2 className="text-sm font-semibold text-slate-950">
            Quality alerts
          </h2>

          <p className="mt-1 text-xs text-slate-500">
            Issues requiring quality team attention
          </p>
        </div>

        <button className="text-xs font-medium text-slate-600 hover:text-slate-950">
          View all
        </button>
      </div>

      <div className="divide-y divide-slate-100">
        {alerts.map((alert) => (
          <div
            key={alert.title}
            className="flex items-center gap-4 p-4 transition hover:bg-slate-50"
          >
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-50">
              <AlertTriangle
                className="h-4 w-4 text-amber-600"
                strokeWidth={1.8}
              />
            </div>

            <div className="min-w-0 flex-1">
              <p className="text-sm font-medium text-slate-900">
                {alert.title}
              </p>

              <p className="mt-0.5 truncate text-xs text-slate-500">
                {alert.description}
              </p>
            </div>

            <span className="hidden text-xs font-medium text-slate-500 sm:block">
              {alert.severity}
            </span>

            <ChevronRight className="h-4 w-4 text-slate-300" />
          </div>
        ))}
      </div>
    </section>
  );
}