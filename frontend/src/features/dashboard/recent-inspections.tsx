const inspections = [
  {
    machine: "MC-104",
    article: "A-204",
    time: "10:00",
    inspector: "O. El Mansouri",
    result: "PASS",
  },
  {
    machine: "MC-208",
    article: "A-118",
    time: "10:00",
    inspector: "S. Amrani",
    result: "PASS",
  },
  {
    machine: "MC-117",
    article: "A-204",
    time: "08:00",
    inspector: "O. El Mansouri",
    result: "REVIEW",
  },
  {
    machine: "MC-301",
    article: "A-091",
    time: "08:00",
    inspector: "Y. Alaoui",
    result: "PASS",
  },
];

export function RecentInspections() {
  return (
    <section className="rounded-xl border border-slate-200 bg-white shadow-sm">
      <div className="border-b border-slate-100 p-5">
        <h2 className="text-sm font-semibold text-slate-950">
          Recent inspections
        </h2>

        <p className="mt-1 text-xs text-slate-500">
          Latest quality checks recorded today
        </p>
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left">
          <thead>
            <tr className="border-b border-slate-100">
              <th className="px-5 py-3 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                Machine
              </th>
              <th className="px-5 py-3 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                Article
              </th>
              <th className="px-5 py-3 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                Time
              </th>
              <th className="px-5 py-3 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                Inspector
              </th>
              <th className="px-5 py-3 text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                Result
              </th>
            </tr>
          </thead>

          <tbody>
            {inspections.map((inspection) => (
              <tr
                key={`${inspection.machine}-${inspection.time}`}
                className="border-b border-slate-50 last:border-0"
              >
                <td className="px-5 py-3.5 text-sm font-medium text-slate-900">
                  {inspection.machine}
                </td>

                <td className="px-5 py-3.5 text-sm text-slate-600">
                  {inspection.article}
                </td>

                <td className="px-5 py-3.5 text-sm text-slate-600">
                  {inspection.time}
                </td>

                <td className="px-5 py-3.5 text-sm text-slate-600">
                  {inspection.inspector}
                </td>

                <td className="px-5 py-3.5">
                  <span
                    className={`rounded-full px-2 py-1 text-[11px] font-semibold ${
                      inspection.result === "PASS"
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-amber-50 text-amber-700"
                    }`}
                  >
                    {inspection.result}
                  </span>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  );
}