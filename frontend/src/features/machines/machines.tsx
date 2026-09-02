import {
  Activity,
  Calendar,
  CheckCircle2,
  Circle,
  ClipboardList,
  Factory,
  Package,
  QrCode,
  Save,
  Search,
} from "lucide-react";

import { useCallback, useEffect, useState, type ChangeEvent } from "react";
import { supabase } from "../../lib/supabase";
import type {
  MachineActiveOf,
  MachineRow,
} from "../../types/machine";

interface Draft {
  target: string;
}

interface ActiveOfRow {
  id: number;
  of_number: string;
  machine_id: number;
  article_id: number;
  starting_product: string | null;
  quantity: number;
  start_date: string | null;
  end_date: string | null;
  articles: { code?: string | null; name?: string | null } | null;
}

const formatQty = (value: number | null | undefined): string =>
  value == null ? "0" : Number(value).toLocaleString();

const formatDate = (value: string | null): string | null => {
  if (!value) return null;
  const d = new Date(value);
  return Number.isNaN(d.getTime())
    ? null
    : d.toLocaleDateString(undefined, {
        day: "2-digit",
        month: "short",
        year: "numeric",
      });
};

export function Machines() {
  const [machines, setMachines] = useState<MachineRow[]>([]);
  const [activeOfs, setActiveOfs] = useState<MachineActiveOf[]>([]);

  const [drafts, setDrafts] = useState<Record<number, Draft>>({});
  const [savingId, setSavingId] = useState<number | null>(null);

  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [query, setQuery] = useState("");
  const [notice, setNotice] = useState<{
    kind: "success" | "error";
    message: string;
  } | null>(null);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);

    const [machineRes, baseOfRes] = await Promise.all([
      supabase
        .from("machines")
        .select("id, name, qr_code, description")
        .order("name", { ascending: true }),
      supabase
        .from("ofs")
        .select(
          "id, of_number, machine_id, article_id, starting_product, quantity, start_date, end_date, articles(code, name)",
        )
        .eq("status", "in_progress"),
    ]);

    if (machineRes.error || baseOfRes.error) {
      setLoadError(
        machineRes.error?.message ?? baseOfRes.error?.message ?? "Unknown error",
      );
      setMachines([]);
      setActiveOfs([]);
      setDrafts({});
      setIsLoading(false);
      return;
    }

    setMachines(
      (machineRes.data ?? []).map((row) => ({
        id: row.id as number,
        name: row.name as string,
        qrCode: row.qr_code as string,
        description: (row.description as string | null) ?? undefined,
      })),
    );

    // Select string stays a literal; the articles join returns a singular object.
    const rows = (baseOfRes.data ?? []) as unknown as ActiveOfRow[];
    const parsed: MachineActiveOf[] = rows.map((row) => ({
      id: row.id,
      machineId: row.machine_id,
      articleId: row.article_id,
      ofNumber: row.of_number,
      articleName: row.articles?.name ?? undefined,
      articleCode: row.articles?.code ?? undefined,
      startingProduct: row.starting_product ?? "",
      targetQuantity: Number(row.quantity) || 0,
      startDate: row.start_date ?? null,
      endDate: row.end_date ?? null,
    }));
    setActiveOfs(parsed);

    const nextDrafts: Record<number, Draft> = {};
    for (const of of parsed) {
      nextDrafts[of.machineId] = {
        target: String(of.targetQuantity),
      };
    }
    setDrafts(nextDrafts);

    setIsLoading(false);
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  // Auto-dismiss the notice banner.
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 6000);
    return () => clearTimeout(timer);
  }, [notice]);

  const activeOfByMachine = new Map(
    activeOfs.map((of) => [of.machineId, of]),
  );

  const usedCount = activeOfs.length;
  const availableCount = machines.length - usedCount;
  const activeTargetTotal = activeOfs.reduce(
    (sum, of) => sum + of.targetQuantity,
    0,
  );

  const filtered = machines.filter((machine) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    const of = activeOfByMachine.get(machine.id);
    return (
      machine.name.toLowerCase().includes(q) ||
      machine.qrCode.toLowerCase().includes(q) ||
      (machine.description ?? "").toLowerCase().includes(q) ||
      (of?.ofNumber ?? "").toLowerCase().includes(q) ||
      (of?.articleName ?? "").toLowerCase().includes(q)
    );
  });

  const setDraftField =
    (machineId: number) =>
    (event: ChangeEvent<HTMLInputElement>) => {
      const value = event.target.value;
      setDrafts((current) => {
        const base = current[machineId] ?? { target: "" };
        return { ...current, [machineId]: { ...base, target: value } };
      });
    };

  const saveProduction = async (machineId: number) => {
    const of = activeOfByMachine.get(machineId);
    const draft = drafts[machineId];
    if (!of || !draft) return;

    const target = Number(draft.target);

    if (!Number.isFinite(target) || target <= 0) {
      setNotice({
        kind: "error",
        message: `Target quantity for ${of.ofNumber} must be a positive number.`,
      });
      return;
    }

    setSavingId(machineId);

    const { error } = await supabase
      .from("ofs")
      .update({ quantity: target })
      .eq("id", of.id);

    setSavingId(null);

    if (error) {
      setNotice({
        kind: "error",
        message: `Could not save target for ${of.ofNumber}: ${error.message}`,
      });
      return;
    }

    setNotice({
      kind: "success",
      message: `Production target updated for machine ${of.machineId} (${of.ofNumber}).`,
    });
    await loadData();
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="mx-auto max-w-7xl space-y-6 p-6 lg:p-8">
        {/* Notice banner */}
        {notice && (
          <div
            className={`rounded-lg border px-4 py-3 text-sm ${
              notice.kind === "success"
                ? "border-emerald-200 bg-emerald-50 text-emerald-800"
                : "border-red-200 bg-red-50 text-red-800"
            }`}
          >
            {notice.message}
          </div>
        )}

        {/* Header */}
        <div>
          <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
            Operations
          </p>

          <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-950">
            Machines
          </h1>

          <p className="mt-1 text-sm text-slate-500">
            Live status of production machines and their current production
            orders.
          </p>
        </div>

        {/* Summary */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ["Total machines", String(machines.length), Factory],
            ["In production", String(usedCount), Activity],
            ["Available", String(availableCount), CheckCircle2],
            ["Active target qty", formatQty(activeTargetTotal), Package],
          ].map(([label, value, Icon]) => {
            const Component = Icon as typeof Factory;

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

        {/* Search */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-sm">
          <div className="relative max-w-lg">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by machine, QR code, OF or article…"
              className="w-full rounded-lg border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-slate-400"
            />
          </div>
        </div>

        {/* Cards */}
        {isLoading ? (
          <div className="rounded-xl border border-slate-200 bg-white p-16 text-center text-sm text-slate-500 shadow-sm">
            Loading machines…
          </div>
        ) : loadError ? (
          <div className="rounded-xl border border-slate-200 bg-white p-16 text-center shadow-sm">
            <p className="text-sm text-red-600">
              Could not load machines: {loadError}
            </p>

            <button
              onClick={() => void loadData()}
              className="mt-3 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
            >
              Retry
            </button>
          </div>
        ) : (
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {filtered.map((machine) => {
              const of = activeOfByMachine.get(machine.id);
              const isUsed = Boolean(of);
              const draft = drafts[machine.id];
              const targetValue = draft ? Number(draft.target) || 0 : 0;
              const isSaving = savingId === machine.id;
              const isClean = !draft || targetValue === of?.targetQuantity;
              const startLabel = formatDate(of?.startDate ?? null);
              const endLabel = formatDate(of?.endDate ?? null);

              return (
                <div
                  key={machine.id}
                  className="flex flex-col rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100">
                        <Factory
                          className="h-5 w-5 text-slate-500"
                          strokeWidth={1.8}
                        />
                      </div>

                      <div>
                        <p className="text-sm font-semibold text-slate-950">
                          {machine.name}
                        </p>

                        <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-400">
                          <QrCode className="h-3 w-3" />
                          <span className="font-mono">{machine.qrCode}</span>
                        </p>
                      </div>
                    </div>

                    {isUsed ? (
                      <span className="flex items-center gap-1 rounded-full bg-emerald-100 px-2.5 py-1 text-[11px] font-medium text-emerald-800">
                        <Activity className="h-3 w-3" />
                        Used
                      </span>
                    ) : (
                      <span className="flex items-center gap-1 rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-600">
                        <Circle className="h-3 w-3" />
                        Available
                      </span>
                    )}
                  </div>

                  {machine.description && (
                    <p className="mt-3 text-xs leading-relaxed text-slate-500">
                      {machine.description}
                    </p>
                  )}

                  {!of ? (
                    <div className="mt-4 rounded-lg border border-dashed border-slate-200 px-4 py-6 text-center">
                      <p className="text-xs font-medium text-slate-500">
                        No active OF
                      </p>
                      <p className="mt-1 text-[11px] text-slate-400">
                        Machine is available for a new production order.
                      </p>
                    </div>
                  ) : (
                    <div className="mt-4 space-y-4">
                      {/* Current OF context */}
                      <div className="rounded-lg border border-slate-100 bg-slate-50/60 p-3">
                        <div className="flex items-center justify-between">
                          <span className="flex items-center gap-1.5 text-[11px] font-medium uppercase tracking-wide text-slate-400">
                            <ClipboardList className="h-3.5 w-3.5" />
                            Current OF
                          </span>
                          <span className="text-xs font-semibold text-slate-900">
                            {of.ofNumber}
                          </span>
                        </div>

                        <div className="mt-2 flex items-center justify-between gap-2">
                          <span className="flex items-center gap-1.5 text-xs text-slate-600">
                            <Package className="h-3.5 w-3.5 text-slate-400" />
                            {of.articleName ?? `Article #${of.articleId}`}
                          </span>
                          {of.articleCode && (
                            <span className="text-[11px] text-slate-400">
                              {of.articleCode}
                            </span>
                          )}
                        </div>

                        {of.startingProduct && (
                          <p className="mt-1 text-[11px] text-slate-500">
                            From {of.startingProduct}
                          </p>
                        )}
                      </div>

                      {/* Production plan */}
                      <div className="rounded-lg border border-slate-100 p-3">
                        <div className="flex items-center justify-between">
                          <span className="text-[11px] font-medium uppercase tracking-wide text-slate-400">
                            Production plan
                          </span>
                          <span className="text-xs font-semibold text-slate-900">
                            {formatQty(targetValue)} units
                          </span>
                        </div>

                        {(startLabel || endLabel) && (
                          <div className="mt-2 flex items-center gap-1.5 text-[11px] text-slate-500">
                            <Calendar className="h-3 w-3 text-slate-400" />
                            <span>
                              {startLabel ?? "—"}
                              {startLabel && endLabel ? " → " : ""}
                              {endLabel ?? ""}
                            </span>
                          </div>
                        )}
                      </div>

                      {/* Editable production target */}
                      <div className="space-y-3">
                        <div>
                          <label className="text-[11px] font-medium text-slate-500">
                            Target quantity ({of.ofNumber})
                          </label>
                          <input
                            type="number"
                            min={1}
                            step="any"
                            value={draft?.target ?? ""}
                            onChange={setDraftField(machine.id)}
                            disabled={isSaving}
                            className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-400 disabled:opacity-60"
                          />
                        </div>

                        <button
                          onClick={() => void saveProduction(machine.id)}
                          disabled={isSaving || isClean}
                          className="flex w-full items-center justify-center gap-2 rounded-lg bg-slate-950 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-50"
                        >
                          {isSaving ? (
                            <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                          ) : (
                            <Save className="h-4 w-4" />
                          )}
                          {isSaving ? "Saving…" : "Save target"}
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}

        {!isLoading &&
          !loadError &&
          filtered.length === 0 && (
            <div className="rounded-xl border border-slate-200 bg-white p-16 text-center text-sm text-slate-500 shadow-sm">
              No machines found. Try a different search.
            </div>
          )}
      </div>
    </div>
  );
}