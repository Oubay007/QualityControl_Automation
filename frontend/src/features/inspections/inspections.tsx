import {
  CheckCircle2,
  Clock3,
  Filter,
  Plus,
  Search,
  X,
  XCircle,
} from "lucide-react";

import { useState } from "react";

const inspections = [
  {
    id: "INS-2026-084",
    machine: "M-001",
    article: "PRD-1042",
    scheduled: "14:00",
    inspector: "O. El Mansouri",
    status: "scheduled",
    result: "pending",
  },
  {
    id: "INS-2026-083",
    machine: "M-002",
    article: "PRD-2087",
    scheduled: "12:00",
    inspector: "S. Amrani",
    status: "completed",
    result: "pass",
  },
  {
    id: "INS-2026-082",
    machine: "M-003",
    article: "PRD-3104",
    scheduled: "12:00",
    inspector: "O. El Mansouri",
    status: "completed",
    result: "pass",
  },
  {
    id: "INS-2026-081",
    machine: "M-002",
    article: "PRD-2087",
    scheduled: "10:00",
    inspector: "S. Amrani",
    status: "completed",
    result: "fail",
  },
  {
    id: "INS-2026-080",
    machine: "M-004",
    article: "—",
    scheduled: "10:00",
    inspector: "Y. Alaoui",
    status: "missed",
    result: "pending",
  },
];

const statusStyles: Record<string, string> = {
  scheduled: "bg-blue-50 text-blue-700",
  completed: "bg-emerald-50 text-emerald-700",
  missed: "bg-red-50 text-red-700",
  in_progress: "bg-amber-50 text-amber-700",
};

const resultStyles: Record<string, string> = {
  pass: "bg-emerald-50 text-emerald-700",
  fail: "bg-red-50 text-red-700",
  pending: "bg-slate-100 text-slate-600",
};

export function Inspections() {
  const [showNewInspection, setShowNewInspection] = useState(false);

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="mx-auto max-w-7xl space-y-6 p-6 lg:p-8">

        {/* Header */}
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
              Quality Control
            </p>

            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-950">
              Inspections
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              Schedule, perform and monitor quality inspections.
            </p>
          </div>

         <button
  onClick={() => setShowNewInspection(true)}
  className="flex items-center justify-center gap-2 rounded-lg bg-slate-950 px-4 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-slate-800"
>
  <Plus className="h-4 w-4" />
  New inspection
</button>
        </div>

        {/* Summary */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ["Scheduled", "18", Clock3],
            ["Completed", "46", CheckCircle2],
            ["In progress", "2", Clock3],
            ["Missed", "0", XCircle],
          ].map(([label, value, Icon]) => {
            const Component = Icon as typeof Clock3;

            return (
              <div
                key={label as string}
                className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
              >
                <div className="flex items-center justify-between">
                  <p className="text-sm text-slate-500">{label as string}</p>

                  <Component className="h-4 w-4 text-slate-400" />
                </div>

                <p className="mt-3 text-2xl font-semibold text-slate-950">
                  {value as string}
                </p>
              </div>
            );
          })}
        </div>

        {/* Filters */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="flex flex-col gap-3 lg:flex-row">

            <div className="relative flex-1">
              <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

              <input
                placeholder="Search inspection, machine or article..."
                className="w-full rounded-lg border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-slate-400"
              />
            </div>

            <select className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-600">
              <option>All machines</option>
              <option>M-001</option>
              <option>M-002</option>
              <option>M-003</option>
              <option>M-004</option>
            </select>

            <select className="rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-600">
              <option>All statuses</option>
              <option>Scheduled</option>
              <option>In progress</option>
              <option>Completed</option>
              <option>Missed</option>
            </select>

            <button className="flex items-center justify-center gap-2 rounded-lg border border-slate-200 px-3 py-2.5 text-sm text-slate-600 hover:bg-slate-50">
              <Filter className="h-4 w-4" />
              More filters
            </button>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 px-5 py-4">
            <h2 className="text-sm font-semibold text-slate-950">
              Inspection schedule
            </h2>

            <p className="mt-1 text-xs text-slate-500">
              Today's quality inspection activity
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-slate-100">
                  {[
                    "Inspection",
                    "Machine",
                    "Article",
                    "Scheduled",
                    "Inspector",
                    "Status",
                    "Result",
                  ].map((heading) => (
                    <th
                      key={heading}
                      className="px-5 py-3 text-[11px] font-semibold uppercase tracking-wide text-slate-400"
                    >
                      {heading}
                    </th>
                  ))}
                </tr>
              </thead>

              <tbody>
                {inspections.map((inspection) => (
                  <tr
                    key={inspection.id}
                    className="border-b border-slate-50 transition hover:bg-slate-50"
                  >
                    <td className="px-5 py-4 text-sm font-medium text-slate-900">
                      {inspection.id}
                    </td>

                    <td className="px-5 py-4 text-sm text-slate-600">
                      {inspection.machine}
                    </td>

                    <td className="px-5 py-4 text-sm text-slate-600">
                      {inspection.article}
                    </td>

                    <td className="px-5 py-4 text-sm text-slate-600">
                      {inspection.scheduled}
                    </td>

                    <td className="px-5 py-4 text-sm text-slate-600">
                      {inspection.inspector}
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-2.5 py-1 text-[11px] font-medium capitalize ${
                          statusStyles[inspection.status]
                        }`}
                      >
                        {inspection.status.replace("_", " ")}
                      </span>
                    </td>

                    <td className="px-5 py-4">
                      <span
                        className={`rounded-full px-2.5 py-1 text-[11px] font-medium uppercase ${
                          resultStyles[inspection.result]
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
        </div>

      </div>

      {showNewInspection && (
  <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4">
    <div className="w-full max-w-lg rounded-2xl bg-white shadow-xl">

      <div className="flex items-center justify-between border-b p-5">
        <div>
          <h2 className="text-base font-semibold text-slate-950">
            New inspection
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Create a quality inspection for a production machine.
          </p>
        </div>

        <button
          onClick={() => setShowNewInspection(false)}
          className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="space-y-5 p-5">

        <div>
          <label className="text-xs font-medium text-slate-700">
            Machine
          </label>

          <select className="mt-2 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm">
            <option>Select machine</option>
            <option>M-001 — Injection Press 01</option>
            <option>M-002 — CNC Machine 02</option>
            <option>M-003 — Assembly Cell 03</option>
            <option>M-004 — Press Station 04</option>
          </select>
        </div>

        <div>
          <label className="text-xs font-medium text-slate-700">
            Article
          </label>

          <select className="mt-2 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm">
            <option>Select article</option>
            <option>PRD-1042 — Housing Assembly A</option>
            <option>PRD-2087 — Valve Body B</option>
            <option>PRD-3104 — Connector C</option>
          </select>
        </div>

        <div>
          <label className="text-xs font-medium text-slate-700">
            Scheduled time
          </label>

          <input
            type="datetime-local"
            className="mt-2 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm"
          />
        </div>

      </div>

      <div className="flex justify-end gap-3 border-t bg-slate-50 p-5">
        <button
          onClick={() => setShowNewInspection(false)}
          className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700"
        >
          Cancel
        </button>

        <button className="rounded-lg bg-slate-950 px-4 py-2 text-sm font-medium text-white">
          Create inspection
        </button>
      </div>

    </div>
  </div>
)}
    </div>
  );
}