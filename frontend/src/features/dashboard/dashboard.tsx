import {
  ArrowDownRight,
  ArrowUpRight,
  CheckCircle2,
  CircleAlert,
  ClipboardCheck,
  Factory,
  Gauge,
  Package,
  TrendingUp,
} from "lucide-react";

import { InspectionCompliance } from "./inspection-compliance";
import { QualityTrend } from "./quality-trend";


const kpis = [
  {
    label: "Production Today",
    value: "12,480",
    unit: "pcs",
    change: "+8.4%",
    trend: "up",
    icon: Factory,
  },
  {
    label: "First Pass Yield",
    value: "98.7",
    unit: "%",
    change: "+1.2%",
    trend: "up",
    icon: CheckCircle2,
  },
  {
    label: "Inspections",
    value: "94",
    unit: "/ 96",
    change: "97.9%",
    trend: "up",
    icon: ClipboardCheck,
  },
  {
    label: "Open Defects",
    value: "23",
    unit: "",
    change: "-12.0%",
    trend: "down",
    icon: CircleAlert,
  },
];

const machines = [
  { name: "Injection Line 01", status: "Running", value: "98.4%" },
  { name: "Injection Line 02", status: "Running", value: "96.8%" },
  { name: "Assembly Line 01", status: "Maintenance", value: "—" },
  { name: "Assembly Line 02", status: "Running", value: "99.1%" },
];

const inspections = [
  {
    id: "INS-1042",
    machine: "Injection Line 01",
    article: "Housing A42",
    result: "Passed",
    time: "10:00",
  },
  {
    id: "INS-1041",
    machine: "Assembly Line 02",
    article: "Module B18",
    result: "Passed",
    time: "09:45",
  },
  {
    id: "INS-1040",
    machine: "Injection Line 02",
    article: "Housing A42",
    result: "Review",
    time: "09:30",
  },
  {
    id: "INS-1039",
    machine: "Assembly Line 01",
    article: "Module C11",
    result: "Passed",
    time: "09:15",
  },
];

export function Dashboard() {
  return (
    <div className="p-6 lg:p-8">
      <div className="mx-auto max-w-[1600px] space-y-8">
        {/* Header */}
        <div>
          <p className="text-sm font-medium text-slate-500">
            Thursday, August 27, 2026
          </p>

          <div className="mt-1 flex flex-col justify-between gap-4 md:flex-row md:items-end">
            <div>
              <h1 className="text-2xl font-semibold tracking-tight text-slate-950">
                Good morning
              </h1>

              <p className="mt-1 text-sm text-slate-500">
                Here's what's happening across your quality operations.
              </p>
            </div>

            <div className="flex items-center gap-2">
              <button className="rounded-lg border bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm transition hover:bg-slate-50">
                Export
              </button>

              <button className="rounded-lg bg-slate-950 px-3 py-2 text-sm font-medium text-white shadow-sm transition hover:bg-slate-800">
                New Inspection
              </button>
            </div>
          </div>
        </div>

        {/* KPI Cards */}
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {kpis.map((kpi) => {
            const Icon = kpi.icon;

            return (
              <div
                key={kpi.label}
                className="rounded-xl border bg-white p-5 shadow-sm"
              >
                <div className="flex items-start justify-between">
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-slate-100">
                    <Icon
                      className="h-[18px] w-[18px] text-slate-700"
                      strokeWidth={1.8}
                    />
                  </div>

                  <div
                    className={[
                      "flex items-center gap-0.5 text-xs font-medium",
                      kpi.trend === "up"
                        ? "text-emerald-600"
                        : "text-blue-600",
                    ].join(" ")}
                  >
                    {kpi.trend === "up" ? (
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    ) : (
                      <ArrowDownRight className="h-3.5 w-3.5" />
                    )}

                    {kpi.change}
                  </div>
                </div>

                <div className="mt-5">
                  <p className="text-sm text-slate-500">{kpi.label}</p>

                  <div className="mt-1 flex items-baseline gap-1">
                    <span className="text-2xl font-semibold tracking-tight text-slate-950">
                      {kpi.value}
                    </span>

                    <span className="text-sm text-slate-500">
                      {kpi.unit}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Main Analytics */}
        <div className="grid gap-4 xl:grid-cols-3">
          <div className="rounded-xl border bg-white p-5 shadow-sm xl:col-span-2">
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-sm font-semibold text-slate-950">
                  Production Performance
                </h2>

                <p className="mt-1 text-xs text-slate-500">
                  Production output over the current shift
                </p>
              </div>

              <select className="rounded-lg border bg-white px-2.5 py-1.5 text-xs text-slate-600">
                <option>Today</option>
                <option>This week</option>
                <option>This month</option>
              </select>
            </div>

            <div className="mt-6 flex h-56 items-end gap-2 border-b border-slate-100 px-2">
              {[52, 61, 48, 72, 66, 80, 75, 88, 78, 92, 84, 96].map(
                (height, index) => (
                  <div
                    key={index}
                    className="group flex flex-1 items-end"
                  >
                    <div
                      className="w-full rounded-t-md bg-slate-200 transition-all group-hover:bg-slate-900"
                      style={{ height: `${height}%` }}
                    />
                  </div>
                ),
              )}
            </div>

            <div className="mt-3 flex justify-between text-[11px] text-slate-400">
              <span>06:00</span>
              <span>08:00</span>
              <span>10:00</span>
              <span>12:00</span>
              <span>14:00</span>
              <span>16:00</span>
            </div>
          </div>

          <div className="rounded-xl border bg-white p-5 shadow-sm">
            <div>
              <h2 className="text-sm font-semibold text-slate-950">
                Quality Overview
              </h2>

              <p className="mt-1 text-xs text-slate-500">
                Current quality indicators
              </p>
            </div>

            <div className="mt-7 flex items-center justify-center">
              <div className="flex h-40 w-40 items-center justify-center rounded-full border-[14px] border-slate-900">
                <div className="text-center">
                  <p className="text-3xl font-semibold tracking-tight text-slate-950">
                    98.7%
                  </p>

                  <p className="mt-1 text-xs text-slate-500">
                    Quality score
                  </p>
                </div>
              </div>
            </div>

            <div className="mt-7 space-y-3">
              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-500">Passed</span>
                <span className="font-medium text-slate-900">1,248</span>
              </div>

              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-500">Under review</span>
                <span className="font-medium text-slate-900">18</span>
              </div>

              <div className="flex items-center justify-between text-sm">
                <span className="text-slate-500">Failed</span>
                <span className="font-medium text-slate-900">23</span>
              </div>
            </div>
          </div>
        </div>

        {/* Quality Analytics */}
<div className="grid gap-4 xl:grid-cols-3">
  <div className="xl:col-span-2">
    <QualityTrend />
  </div>

  <InspectionCompliance />
</div>

        {/* Bottom panels */}
        <div className="grid gap-4 xl:grid-cols-2">
          {/* Machines */}
          <div className="rounded-xl border bg-white shadow-sm">
            <div className="flex items-center justify-between border-b px-5 py-4">
              <div>
                <h2 className="text-sm font-semibold text-slate-950">
                  Machine Status
                </h2>

                <p className="mt-1 text-xs text-slate-500">
                  Live production equipment
                </p>
              </div>

              <Gauge className="h-4 w-4 text-slate-400" />
            </div>

            <div className="divide-y">
              {machines.map((machine) => (
                <div
                  key={machine.name}
                  className="flex items-center justify-between px-5 py-4"
                >
                  <div className="flex items-center gap-3">
                    <span
                      className={[
                        "h-2 w-2 rounded-full",
                        machine.status === "Running"
                          ? "bg-emerald-500"
                          : "bg-amber-500",
                      ].join(" ")}
                    />

                    <div>
                      <p className="text-sm font-medium text-slate-900">
                        {machine.name}
                      </p>

                      <p className="mt-0.5 text-xs text-slate-500">
                        {machine.status}
                      </p>
                    </div>
                  </div>

                  <span className="text-sm font-medium text-slate-700">
                    {machine.value}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Inspections */}
          <div className="rounded-xl border bg-white shadow-sm">
            <div className="flex items-center justify-between border-b px-5 py-4">
              <div>
                <h2 className="text-sm font-semibold text-slate-950">
                  Recent Inspections
                </h2>

                <p className="mt-1 text-xs text-slate-500">
                  Latest quality checks
                </p>
              </div>

              <TrendingUp className="h-4 w-4 text-slate-400" />
            </div>

            <div className="divide-y">
              {inspections.map((inspection) => (
                <div
                  key={inspection.id}
                  className="flex items-center justify-between px-5 py-4"
                >
                  <div className="min-w-0">
                    <p className="text-sm font-medium text-slate-900">
                      {inspection.id}
                    </p>

                    <p className="mt-0.5 truncate text-xs text-slate-500">
                      {inspection.machine} · {inspection.article}
                    </p>
                  </div>

                  <div className="ml-4 flex items-center gap-4">
                    <span
                      className={[
                        "rounded-full px-2 py-1 text-[11px] font-medium",
                        inspection.result === "Passed"
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-amber-50 text-amber-700",
                      ].join(" ")}
                    >
                      {inspection.result}
                    </span>

                    <span className="text-xs text-slate-400">
                      {inspection.time}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Quick actions */}
        <div className="grid gap-4 sm:grid-cols-3">
          <div className="rounded-xl border bg-slate-950 p-5 text-white shadow-sm">
            <ClipboardCheck className="h-5 w-5 text-slate-300" />

            <h3 className="mt-4 text-sm font-semibold">
              Start inspection
            </h3>

            <p className="mt-1 text-xs leading-5 text-slate-400">
              Begin a new quality inspection for a machine or article.
            </p>
          </div>

          <div className="rounded-xl border bg-white p-5 shadow-sm">
            <CircleAlert className="h-5 w-5 text-slate-700" />

            <h3 className="mt-4 text-sm font-semibold text-slate-950">
              Review defects
            </h3>

            <p className="mt-1 text-xs leading-5 text-slate-500">
              Investigate open defects and assign corrective actions.
            </p>
          </div>

          <div className="rounded-xl border bg-white p-5 shadow-sm">
            <Package className="h-5 w-5 text-slate-700" />

            <h3 className="mt-4 text-sm font-semibold text-slate-950">
              Production overview
            </h3>

            <p className="mt-1 text-xs leading-5 text-slate-500">
              Track production, cycles, quantities and performance.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}