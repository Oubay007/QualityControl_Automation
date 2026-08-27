const machines = [
  { name: "MC-104", line: "Injection Line 04", status: "Running" },
  { name: "MC-208", line: "Assembly Line 02", status: "Running" },
  { name: "MC-117", line: "Injection Line 07", status: "Maintenance" },
  { name: "MC-301", line: "Packaging Line 01", status: "Idle" },
];

export function MachineStatus() {
  return (
    <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div>
        <h2 className="text-sm font-semibold text-slate-950">
          Machine status
        </h2>

        <p className="mt-1 text-xs text-slate-500">
          Current production floor status
        </p>
      </div>

      <div className="mt-5 space-y-3">
        {machines.map((machine) => (
          <div
            key={machine.name}
            className="flex items-center justify-between rounded-lg border border-slate-100 p-3"
          >
            <div className="flex items-center gap-3">
              <span
                className={`h-2 w-2 rounded-full ${
                  machine.status === "Running"
                    ? "bg-emerald-500"
                    : machine.status === "Maintenance"
                      ? "bg-amber-500"
                      : "bg-slate-300"
                }`}
              />

              <div>
                <p className="text-sm font-medium text-slate-900">
                  {machine.name}
                </p>

                <p className="text-xs text-slate-500">
                  {machine.line}
                </p>
              </div>
            </div>

            <span className="text-xs font-medium text-slate-500">
              {machine.status}
            </span>
          </div>
        ))}
      </div>
    </section>
  );
}