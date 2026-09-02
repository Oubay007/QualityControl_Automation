import {
  CheckCircle2,
  ClipboardList,
  Factory,
  Package,
  PlayCircle,
  Plus,
  Search,
  X,
} from "lucide-react";

import {
  useCallback,
  useEffect,
  useState,
  type FormEvent,
} from "react";
import { supabase } from "../../lib/supabase";
import type { ManufacturingOrder, OfStatus } from "../../types/production";

interface OfFormState {
  ofNumber: string;
  articleId: string;
  machineId: string;
  startingProduct: string;
  quantity: string;
  startDate: string;
  endDate: string;
}

interface ArticleOption {
  id: number;
  code: string;
  name: string;
}

interface MachineOption {
  id: number;
  name: string;
}

const emptyForm = (nextOfNumber: string): OfFormState => ({
  ofNumber: nextOfNumber,
  articleId: "",
  machineId: "",
  startingProduct: "",
  quantity: "",
  startDate: "",
  endDate: "",
});

const formatDate = (value: string | null): string => {
  if (!value) return "—";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return date.toLocaleDateString();
};

const toIso = (value: string): string => {
  if (!value) return "";
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? "" : date.toISOString();
};

// Suggest the next OF number following the existing "OF-2026-002" convention.
const suggestOfNumber = (existing: ManufacturingOrder[]): string => {
  const year = new Date().getFullYear();
  const prefix = `OF-${year}-`;
  let max = 0;
  for (const of of existing) {
    if (!of.ofNumber.startsWith(prefix)) continue;
    const suffix = Number(of.ofNumber.slice(prefix.length));
    if (Number.isInteger(suffix) && suffix > max) max = suffix;
  }
  return `${prefix}${String(max + 1).padStart(3, "0")}`;
};

export function Production() {
  const [ofs, setOfs] = useState<ManufacturingOrder[]>([]);
  const [articles, setArticles] = useState<ArticleOption[]>([]);
  const [machines, setMachines] = useState<MachineOption[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [showForm, setShowForm] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [form, setForm] = useState<OfFormState>(emptyForm(""));
  const [formError, setFormError] = useState<string | null>(null);

  const [query, setQuery] = useState("");
  const [notice, setNotice] = useState<{
    kind: "success" | "error";
    message: string;
  } | null>(null);
  const [updatingId, setUpdatingId] = useState<number | null>(null);

  const loadData = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);

    const [{ data: ofRows, error: ofError }, { data: articleRows }, { data: machineRows }] =
      await Promise.all([
        supabase
          .from("ofs")
          .select(
            "id, of_number, article_id, machine_id, starting_product, quantity, start_date, end_date, status, created_at, articles(code, name), machines(name)",
          )
          .order("id", { ascending: false }),
        supabase
          .from("articles")
          .select("id, code, name")
          .order("name", { ascending: true }),
        supabase
          .from("machines")
          .select("id, name")
          .order("name", { ascending: true }),
      ]);

    if (ofError) {
      setLoadError(ofError.message);
      setOfs([]);
      setArticles([]);
      setMachines([]);
      setIsLoading(false);
      return;
    }

    setOfs(
      (ofRows ?? []).map((row) => ({
        id: row.id as number,
        ofNumber: row.of_number as string,
        articleId: row.article_id as number,
        articleCode: (row.articles as { code?: string } | null)?.code,
        articleName: (row.articles as { name?: string } | null)?.name,
        machineId: row.machine_id as number,
        machineName: (row.machines as { name?: string } | null)?.name,
        startingProduct: row.starting_product as string,
        quantity: row.quantity as number,
        startDate: row.start_date as string | null,
        endDate: row.end_date as string | null,
        status: row.status as OfStatus,
        createdAt: row.created_at as string,
      })),
    );
    setArticles(
      (articleRows ?? []).map((row) => ({
        id: row.id as number,
        code: row.code as string,
        name: row.name as string,
      })),
    );
    setMachines(
      (machineRows ?? []).map((row) => ({
        id: row.id as number,
        name: row.name as string,
      })),
    );

    setIsLoading(false);
  }, []);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  // Auto-dismiss the success/error banner.
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 6000);
    return () => clearTimeout(timer);
  }, [notice]);

  const activeOfs = ofs.filter((of) => of.status === "in_progress");
  const unavailableArticleIds = new Set(activeOfs.map((of) => of.articleId));
  const unavailableMachineIds = new Set(activeOfs.map((of) => of.machineId));

  // Which articles/machines are free to be used in a new OF right now.
  const availableArticles = articles.filter(
    (article) => !unavailableArticleIds.has(article.id),
  );
  const availableMachines = machines.filter(
    (machine) => !unavailableMachineIds.has(machine.id),
  );

  const filtered = ofs.filter((of) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      of.ofNumber.toLowerCase().includes(q) ||
      (of.articleName ?? "").toLowerCase().includes(q) ||
      (of.machineName ?? "").toLowerCase().includes(q) ||
      of.startingProduct.toLowerCase().includes(q)
    );
  });

  const openForm = () => {
    setFormError(null);
    setForm(emptyForm(suggestOfNumber(ofs)));
    setShowForm(true);
  };

  const closeForm = () => {
    setFormError(null);
    setShowForm(false);
  };

  const createOf = async (event: FormEvent) => {
    event.preventDefault();

    const ofNumber = form.ofNumber.trim();
    const articleId = Number(form.articleId);
    const machineId = Number(form.machineId);
    const startingProduct = form.startingProduct.trim();
    const quantity = Number(form.quantity);
    const startDate = toIso(form.startDate);
    const endDate = toIso(form.endDate) || null;

    if (!ofNumber) {
      setFormError("OF number is required.");
      return;
    }
    if (ofs.some((of) => of.ofNumber.toLowerCase() === ofNumber.toLowerCase())) {
      setFormError(`OF number "${ofNumber}" already exists.`);
      return;
    }
    if (!Number.isInteger(articleId)) {
      setFormError("Please select an article.");
      return;
    }
    if (!Number.isInteger(machineId)) {
      setFormError("Please select a machine.");
      return;
    }
    if (!startingProduct) {
      setFormError("Starting product is required.");
      return;
    }
    if (!Number.isInteger(quantity) || quantity <= 0) {
      setFormError("Quantity must be a positive whole number.");
      return;
    }
    if (!startDate) {
      setFormError("Start date is required.");
      return;
    }

    setFormError(null);
    setIsSubmitting(true);

    // Re-check availability against the freshest active OFs before inserting,
    // so a concurrently-created OF still blocks this one.
    const { data: active, error: checkError } = await supabase
      .from("ofs")
      .select("id, article_id, machine_id")
      .eq("status", "in_progress");

    if (checkError) {
      setIsSubmitting(false);
      setNotice({
        kind: "error",
        message: `Could not verify availability: ${checkError.message}`,
      });
      return;
    }

    const stillActive = (active ?? []).filter(
      (row) =>
        row.article_id === articleId || row.machine_id === machineId,
    );

    if (stillActive.length > 0) {
      setIsSubmitting(false);
      const articleBusy = stillActive.some((row) => row.article_id === articleId);
      const machineBusy = stillActive.some((row) => row.machine_id === machineId);
      const conflicts = [
        articleBusy ? "article" : null,
        machineBusy ? "machine" : null,
      ]
        .filter(Boolean)
        .join(" and ");
      setNotice({
        kind: "error",
        message: `The selected ${conflicts} is already assigned to an In Progress OF.`,
      });
      return;
    }

    const { error: insertError } = await supabase.from("ofs").insert({
      of_number: ofNumber,
      article_id: articleId,
      machine_id: machineId,
      starting_product: startingProduct,
      quantity,
      start_date: startDate,
      end_date: endDate,
      status: "in_progress",
    });

    setIsSubmitting(false);

    if (insertError) {
      setNotice({
        kind: "error",
        message: `Could not create OF "${ofNumber}": ${insertError.message}`,
      });
      return;
    }

    setNotice({
      kind: "success",
      message: `OF "${ofNumber}" created.`,
    });

    await loadData();
    setShowForm(false);
  };

  const updateStatus = async (of: ManufacturingOrder, status: OfStatus) => {
    setUpdatingId(of.id);

    const patch: { status: OfStatus; end_date?: string } = { status };
    if (status === "completed" && !of.endDate) {
      patch.end_date = new Date().toISOString();
    }

    const { error } = await supabase
      .from("ofs")
      .update(patch)
      .eq("id", of.id);

    setUpdatingId(null);

    if (error) {
      setNotice({
        kind: "error",
        message: `Could not change status of "${of.ofNumber}": ${error.message}`,
      });
      return;
    }

    setNotice({
      kind: "success",
      message:
        status === "completed"
          ? `OF "${of.ofNumber}" marked as Done. Article and machine are now available.`
          : `OF "${of.ofNumber}" reopened as In Progress.`,
    });

    await loadData();
  };

  const inProgressCount = activeOfs.length;
  const doneCount = ofs.length - inProgressCount;
  const totalQuantity = ofs.reduce((sum, of) => sum + of.quantity, 0);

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
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
              Operations
            </p>

            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-950">
              Production orders (OF)
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              Create and track manufacturing orders and their machines and
              articles.
            </p>
          </div>

          <button
            onClick={openForm}
            disabled={isSubmitting}
            className="flex items-center justify-center gap-2 rounded-lg bg-slate-950 px-4 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Plus className="h-4 w-4" />
            New OF
          </button>
        </div>

        {/* Summary */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ["Total OFs", String(ofs.length), ClipboardList],
            [
              "In Progress",
              String(inProgressCount),
              PlayCircle,
            ],
            ["Done", String(doneCount), CheckCircle2],
            ["Total quantity", String(totalQuantity), Package],
          ].map(([label, value, Icon]) => {
            const Component = Icon as typeof ClipboardList;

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
          <div className="relative max-w-lg">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />

            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by OF number, article, machine or product..."
              className="w-full rounded-lg border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-slate-400"
            />
          </div>
        </div>

        {/* Table */}
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 px-5 py-4">
            <h2 className="text-sm font-semibold text-slate-950">
              Existing OFs
            </h2>

            <p className="mt-1 text-xs text-slate-500">
              {filtered.length} of {ofs.length} production orders
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-slate-100">
                  {[
                    "OF number",
                    "Article",
                    "Machine",
                    "Starting product",
                    "Quantity",
                    "Start",
                    "End",
                    "Status",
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
                {isLoading ? (
                  <tr>
                    <td
                      colSpan={8}
                      className="px-5 py-12 text-center text-sm text-slate-500"
                    >
                      Loading production orders…
                    </td>
                  </tr>
                ) : loadError ? (
                  <tr>
                    <td colSpan={8} className="px-5 py-12 text-center">
                      <p className="text-sm text-red-600">
                        Could not load production orders: {loadError}
                      </p>

                      <button
                        onClick={() => void loadData()}
                        className="mt-3 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
                      >
                        Retry
                      </button>
                    </td>
                  </tr>
                ) : (
                  filtered.map((of) => {
                    const isActive = of.status === "in_progress";
                    const isUpdating = updatingId === of.id;

                    return (
                      <tr
                        key={of.id}
                        className="border-b border-slate-50 transition hover:bg-slate-50"
                      >
                        <td className="px-5 py-4 text-sm font-medium text-slate-900">
                          {of.ofNumber}
                        </td>

                        <td className="px-5 py-4">
                          <div className="flex items-center gap-2 text-sm text-slate-600">
                            <Package className="h-4 w-4 text-slate-400" />
                            {of.articleName ?? `#${of.articleId}`}
                          </div>
                          {of.articleCode && (
                            <p className="mt-0.5 text-xs text-slate-400">
                              {of.articleCode}
                            </p>
                          )}
                        </td>

                        <td className="px-5 py-4">
                          <div className="flex items-center gap-2 text-sm text-slate-600">
                            <Factory className="h-4 w-4 text-slate-400" />
                            {of.machineName ?? `#${of.machineId}`}
                          </div>
                        </td>

                        <td className="px-5 py-4 text-sm text-slate-600">
                          {of.startingProduct}
                        </td>

                        <td className="px-5 py-4 text-sm text-slate-600">
                          {of.quantity.toLocaleString()}
                        </td>

                        <td className="px-5 py-4 text-sm text-slate-500">
                          {formatDate(of.startDate)}
                        </td>

                        <td className="px-5 py-4 text-sm text-slate-500">
                          {formatDate(of.endDate)}
                        </td>

                        <td className="px-5 py-4">
                          <div className="flex items-center gap-1.5">
                            {isUpdating ? (
                              <span className="h-4 w-4 animate-spin rounded-full border-2 border-slate-300 border-t-slate-600" />
                            ) : (
                              <>
                                <button
                                  onClick={() =>
                                    void updateStatus(of, "in_progress")
                                  }
                                  disabled={isActive}
                                  aria-label={`Mark ${of.ofNumber} as In Progress`}
                                  className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors disabled:cursor-default ${
                                    isActive
                                      ? "bg-amber-100 text-amber-800"
                                      : "bg-slate-100 text-slate-500 hover:bg-amber-50 hover:text-amber-700 disabled:hover:bg-slate-100"
                                  }`}
                                >
                                  In Progress
                                </button>

                                <button
                                  onClick={() =>
                                    void updateStatus(of, "completed")
                                  }
                                  disabled={!isActive}
                                  aria-label={`Mark ${of.ofNumber} as Done`}
                                  className={`rounded-full px-2.5 py-1 text-[11px] font-medium transition-colors disabled:cursor-default ${
                                    !isActive
                                      ? "bg-emerald-100 text-emerald-800"
                                      : "bg-slate-100 text-slate-500 hover:bg-emerald-50 hover:text-emerald-700 disabled:hover:bg-slate-100"
                                  }`}
                                >
                                  Done
                                </button>
                              </>
                            )}
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}

                {!isLoading &&
                  !loadError &&
                  filtered.length === 0 && (
                    <tr>
                      <td
                        colSpan={8}
                        className="px-5 py-12 text-center text-sm text-slate-500"
                      >
                        No production orders found. Try a different search or
                        create a new OF.
                      </td>
                    </tr>
                  )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* New OF modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4">
          <form
            onSubmit={(e) => void createOf(e)}
            className="w-full max-w-xl rounded-2xl bg-white shadow-xl"
          >
            <div className="flex items-center justify-between border-b p-5">
              <div>
                <h2 className="text-base font-semibold text-slate-950">
                  New production order
                </h2>

                <p className="mt-1 text-xs text-slate-500">
                  Assign a free article and machine to start an In Progress OF.
                </p>
              </div>

              <button
                type="button"
                onClick={closeForm}
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="max-h-[65vh] space-y-5 overflow-y-auto p-5">
              {formError && (
                <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                  {formError}
                </p>
              )}

              {availableArticles.length === 0 ||
              availableMachines.length === 0 ? (
                <p className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
                  No new OF can be created right now: all articles or all
                  machines are already assigned to an In Progress OF.
                </p>
              ) : null}

              <div>
                <label className="text-xs font-medium text-slate-700">
                  OF number
                </label>

                <input
                  value={form.ofNumber}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, ofNumber: e.target.value }))
                  }
                  placeholder="OF-2026-001"
                  required
                  className="mt-2 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-slate-400"
                />
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-medium text-slate-700">
                    Article
                  </label>

                  <select
                    value={form.articleId}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, articleId: e.target.value }))
                    }
                    required
                    className="mt-2 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-slate-400"
                  >
                    <option value="">
                      {availableArticles.length === 0
                        ? "No free article"
                        : "Select an article…"}
                    </option>

                    {availableArticles.map((article) => (
                      <option
                        key={article.id}
                        value={article.id}
                      >
                        {article.name} ({article.code})
                      </option>
                    ))}

                    {articles
                      .filter((article) =>
                        unavailableArticleIds.has(article.id),
                      )
                      .map((article) => (
                        <option
                          key={article.id}
                          value={article.id}
                          disabled
                        >
                          {article.name} ({article.code}) — busy
                        </option>
                      ))}
                  </select>
                </div>

                <div>
                  <label className="text-xs font-medium text-slate-700">
                    Machine
                  </label>

                  <select
                    value={form.machineId}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, machineId: e.target.value }))
                    }
                    required
                    className="mt-2 w-full rounded-lg border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-slate-400"
                  >
                    <option value="">
                      {availableMachines.length === 0
                        ? "No free machine"
                        : "Select a machine…"}
                    </option>

                    {availableMachines.map((machine) => (
                      <option
                        key={machine.id}
                        value={machine.id}
                      >
                        {machine.name}
                      </option>
                    ))}

                    {machines
                      .filter((machine) =>
                        unavailableMachineIds.has(machine.id),
                      )
                      .map((machine) => (
                        <option
                          key={machine.id}
                          value={machine.id}
                          disabled
                        >
                          {machine.name} — busy
                        </option>
                      ))}
                  </select>
                </div>
              </div>

              <div>
                <label className="text-xs font-medium text-slate-700">
                  Starting product
                </label>

                <input
                  value={form.startingProduct}
                  onChange={(e) =>
                    setForm((f) => ({
                      ...f,
                      startingProduct: e.target.value,
                    }))
                  }
                  placeholder="Raw material used at the start (e.g. Aluminium billet)"
                  required
                  className="mt-2 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-slate-400"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-slate-700">
                  Quantity
                </label>

                <input
                  type="number"
                  min={1}
                  step={1}
                  value={form.quantity}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, quantity: e.target.value }))
                  }
                  placeholder="e.g. 5000"
                  required
                  className="mt-2 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-slate-400"
                />
              </div>

              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <label className="text-xs font-medium text-slate-700">
                    Start date
                  </label>

                  <input
                    type="datetime-local"
                    value={form.startDate}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, startDate: e.target.value }))
                    }
                    required
                    className="mt-2 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-slate-400"
                  />
                </div>

                <div>
                  <label className="text-xs font-medium text-slate-700">
                    End date
                  </label>

                  <input
                    type="datetime-local"
                    value={form.endDate}
                    onChange={(e) =>
                      setForm((f) => ({ ...f, endDate: e.target.value }))
                    }
                    className="mt-2 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-slate-400"
                  />
                  <p className="mt-1 text-xs text-slate-400">
                    Optional — set automatically when marked Done.
                  </p>
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-3 border-t bg-slate-50 p-5">
              <button
                type="button"
                onClick={closeForm}
                disabled={isSubmitting}
                className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 disabled:opacity-60"
              >
                Cancel
              </button>

              <button
                type="submit"
                disabled={isSubmitting}
                className="flex items-center gap-2 rounded-lg bg-slate-950 px-4 py-2 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSubmitting && (
                  <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white" />
                )}
                {isSubmitting ? "Saving…" : "Create OF"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}