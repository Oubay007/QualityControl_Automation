import {
  ChevronDown,
  ChevronRight,
  Package,
  Plus,
  Ruler,
  Search,
  Trash2,
  X,
} from "lucide-react";

import {
  Fragment,
  useCallback,
  useEffect,
  useRef,
  useState,
  type FormEvent,
} from "react";
import { supabase } from "../../lib/supabase";
import type { Article, ArticleMeasurement } from "../../types/article";

interface ArticleFormState {
  code: string;
  name: string;
  description: string;
}

interface MeasurementFormState {
  key: string;
  name: string;
  minimum: string;
  maximum: string;
  unit: string;
}

const emptyForm: ArticleFormState = {
  code: "",
  name: "",
  description: "",
};

const emptyMeasurement = (): MeasurementFormState => ({
  key: "",
  name: "",
  minimum: "",
  maximum: "",
  unit: "mm",
});

export function Articles() {
  const [articles, setArticles] = useState<Article[]>([]);
  const [measurementsByArticle, setMeasurementsByArticle] = useState<
    Record<string, ArticleMeasurement[]>
  >({});
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [showForm, setShowForm] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [codeError, setCodeError] = useState<string | null>(null);
  const [form, setForm] = useState<ArticleFormState>(emptyForm);
  const [measurements, setMeasurements] = useState<MeasurementFormState[]>([]);

  const [query, setQuery] = useState("");
  const [expandedId, setExpandedId] = useState<string | null>(null);
  const [notice, setNotice] = useState<{
    kind: "success" | "error";
    message: string;
  } | null>(null);

  const measurementKey = useRef(0);
  const nextMeasurementKey = () => `m-${measurementKey.current++}`;

  const loadArticles = useCallback(async () => {
    setIsLoading(true);
    setLoadError(null);

    const [{ data: rows, error: articleError }, { data: measurementRows }] =
      await Promise.all([
        supabase
          .from("articles")
          .select("id, code, name, description")
          .order("created_at", { ascending: true }),
        supabase
          .from("article_measurements")
          .select("id, article_id, name, minimum, maximum, unit")
          .order("created_at", { ascending: true }),
      ]);

    if (articleError) {
      setLoadError(articleError.message);
      setArticles([]);
      setMeasurementsByArticle({});
      setIsLoading(false);
      return;
    }

    setArticles(
      (rows ?? []).map((row) => ({
        id: row.id as string,
        code: row.code as string,
        name: row.name as string,
        description: (row.description as string | null) ?? undefined,
      })),
    );

    const grouped: Record<string, ArticleMeasurement[]> = {};
    for (const m of measurementRows ?? []) {
      const articleId = m.article_id as string;
      const measurement: ArticleMeasurement = {
        id: m.id as string,
        articleId,
        name: m.name as string,
        minimum: (m.minimum as number | null) ?? null,
        maximum: (m.maximum as number | null) ?? null,
        unit: (m.unit as string) ?? "mm",
      };
      (grouped[articleId] ??= []).push(measurement);
    }
    setMeasurementsByArticle(grouped);

    setIsLoading(false);
  }, []);

  useEffect(() => {
    void loadArticles();
  }, [loadArticles]);

  // Auto-dismiss the success/error banner.
  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 5000);
    return () => clearTimeout(timer);
  }, [notice]);

  const filtered = articles.filter((article) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      article.code.toLowerCase().includes(q) ||
      article.name.toLowerCase().includes(q) ||
      (article.description ?? "").toLowerCase().includes(q)
    );
  });

  const openForm = () => {
    setForm(emptyForm);
    setMeasurements([]);
    setCodeError(null);
    setShowForm(true);
  };

  const closeForm = () => {
    setCodeError(null);
    setShowForm(false);
  };

  const addMeasurement = () =>
    setMeasurements((current) => [
      ...current,
      { ...emptyMeasurement(), key: nextMeasurementKey() },
    ]);

  const updateMeasurement = (
    key: string,
    patch: Partial<MeasurementFormState>,
  ) =>
    setMeasurements((current) =>
      current.map((m) => (m.key === key ? { ...m, ...patch } : m)),
    );

  const removeMeasurement = (key: string) =>
    setMeasurements((current) => current.filter((m) => m.key !== key));

  const addArticle = async (event: FormEvent) => {
    event.preventDefault();

    const code = form.code.trim();
    const name = form.name.trim();

    if (!code || !name) return;

    if (articles.some((a) => a.code.toLowerCase() === code.toLowerCase())) {
      setCodeError(`An article with code "${code}" already exists.`);
      return;
    }

    const measurementsToCreate = measurements
      .filter(
        (m) =>
          m.name.trim() !== "" &&
          (m.minimum.trim() !== "" || m.maximum.trim() !== ""),
      )
      .map((m) => ({
        name: m.name.trim(),
        minimum: m.minimum.trim() === "" ? null : Number(m.minimum.trim()),
        maximum: m.maximum.trim() === "" ? null : Number(m.maximum.trim()),
        unit: m.unit.trim() || "mm",
      }));

    setCodeError(null);
    setIsSubmitting(true);

    const { data: created, error: articleError } = await supabase
      .from("articles")
      .insert({ code, name, description: form.description.trim() || null })
      .select("id")
      .single();

    if (articleError) {
      setIsSubmitting(false);
      setNotice({
        kind: "error",
        message: `Could not save article "${code}": ${articleError.message}`,
      });
      return;
    }

    const articleId = created?.id as string | undefined;
    let measurementsError: string | null = null;

    if (articleId && measurementsToCreate.length > 0) {
      const res = await supabase.from("article_measurements").insert(
        measurementsToCreate.map((m) => ({ ...m, article_id: articleId })),
      );
      if (res.error) measurementsError = res.error.message;
    }

    setIsSubmitting(false);

    if (measurementsError) {
      setNotice({
        kind: "error",
        message: `Article "${code}" was created, but its measurements failed to save: ${measurementsError}`,
      });
    } else {
      const count = measurementsToCreate.length;
      setNotice({
        kind: "success",
        message: `Article "${code}" created${
          count ? ` with ${count} measurement${count === 1 ? "" : "s"}` : ""
        }.`,
      });
    }

    await loadArticles();
    setForm(emptyForm);
    setMeasurements([]);
    setShowForm(false);
  };

  const removeArticle = async (id: string) => {
    const article = articles.find((a) => a.id === id);

    const { error } = await supabase.from("articles").delete().eq("id", id);

    if (error) {
      setNotice({
        kind: "error",
        message: `Could not delete article: ${error.message}`,
      });
      return;
    }

    setArticles((current) => current.filter((a) => a.id !== id));
    setMeasurementsByArticle((current) => {
      const next = { ...current };
      delete next[id];
      return next;
    });
    setNotice({
      kind: "success",
      message: `Article "${article?.code ?? id}" deleted.`,
    });
  };

  const measurementsCount = Object.values(measurementsByArticle).filter(
    (list) => list.length > 0,
  ).length;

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
              Quality Control
            </p>

            <h1 className="mt-1 text-2xl font-semibold tracking-tight text-slate-950">
              Articles
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              Manage product articles, their specifications and measurements.
            </p>
          </div>

          <button
            onClick={openForm}
            disabled={isSubmitting}
            className="flex items-center justify-center gap-2 rounded-lg bg-slate-950 px-4 py-2.5 text-sm font-medium text-white shadow-sm hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-60"
          >
            <Plus className="h-4 w-4" />
            New article
          </button>
        </div>

        {/* Summary */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[
            ["Total articles", String(articles.length), Package],
            [
              "With measurements",
              String(measurementsCount),
              Ruler,
            ],
            [
              "With description",
              String(articles.filter((a) => a.description).length),
              Package,
            ],
          ].map(([label, value, Icon]) => {
            const Component = Icon as typeof Package;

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
              placeholder="Search by code or name..."
              className="w-full rounded-lg border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-slate-400"
            />
          </div>
        </div>

        {/* Table */}
        <div className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
          <div className="border-b border-slate-100 px-5 py-4">
            <h2 className="text-sm font-semibold text-slate-950">
              Article list
            </h2>

            <p className="mt-1 text-xs text-slate-500">
              {filtered.length} of {articles.length} articles
            </p>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left">
              <thead>
                <tr className="border-b border-slate-100">
                  {[
                    "",
                    "Code",
                    "Name",
                    "Description",
                    "Measurements",
                    "",
                  ].map((heading, index) => (
                    <th
                      key={index}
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
                      colSpan={6}
                      className="px-5 py-12 text-center text-sm text-slate-500"
                    >
                      Loading articles…
                    </td>
                  </tr>
                ) : loadError ? (
                  <tr>
                    <td colSpan={6} className="px-5 py-12 text-center">
                      <p className="text-sm text-red-600">
                        Could not load articles: {loadError}
                      </p>

                      <button
                        onClick={() => void loadArticles()}
                        className="mt-3 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
                      >
                        Retry
                      </button>
                    </td>
                  </tr>
                ) : (
                  filtered.map((article) => {
                    const rowMeasurements =
                      measurementsByArticle[article.id] ?? [];
                    const isExpanded = expandedId === article.id;

                    return (
                      <Fragment key={article.id}>
                        <tr className="border-b border-slate-50 transition hover:bg-slate-50">
                          <td className="px-2 py-4 pl-4">
                            <button
                              onClick={() =>
                                setExpandedId(isExpanded ? null : article.id)
                              }
                              aria-label={
                                isExpanded
                                  ? `Collapse measurements for ${article.name}`
                                  : `Expand measurements for ${article.name}`
                              }
                              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                            >
                              {isExpanded ? (
                                <ChevronDown className="h-4 w-4" />
                              ) : (
                                <ChevronRight className="h-4 w-4" />
                              )}
                            </button>
                          </td>

                          <td className="px-5 py-4 text-sm font-medium text-slate-900">
                            {article.code}
                          </td>

                          <td className="px-5 py-4 text-sm text-slate-600">
                            {article.name}
                          </td>

                          <td className="px-5 py-4 text-sm text-slate-500">
                            {article.description ?? "—"}
                          </td>

                          <td className="px-5 py-4">
                            <span
                              className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${
                                rowMeasurements.length > 0
                                  ? "bg-slate-100 text-slate-700"
                                  : "bg-slate-50 text-slate-400"
                              }`}
                            >
                              {rowMeasurements.length}
                            </span>
                          </td>

                          <td className="px-5 py-4 text-right">
                            <button
                              onClick={() => void removeArticle(article.id)}
                              aria-label={`Delete ${article.name}`}
                              className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-600"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </td>
                        </tr>

                        {isExpanded && (
                          <tr className="border-b border-slate-100 bg-slate-50/60">
                            <td colSpan={6} className="px-5 py-4 pl-12">
                              {rowMeasurements.length === 0 ? (
                                <p className="text-sm text-slate-500">
                                  No measurements recorded for this article.
                                </p>
                              ) : (
                                <table className="w-full text-left">
                                  <thead>
                                    <tr className="border-b border-slate-200">
                                      {[
                                        "Measurement",
                                        "Min (mm)",
                                        "Max (mm)",
                                        "Unit",
                                      ].map((heading) => (
                                        <th
                                          key={heading}
                                          className="px-3 py-2 text-[11px] font-semibold uppercase tracking-wide text-slate-400"
                                        >
                                          {heading}
                                        </th>
                                      ))}
                                    </tr>
                                  </thead>

                                  <tbody>
                                    {rowMeasurements.map((m) => (
                                      <tr
                                        key={m.id}
                                        className="border-b border-slate-100 last:border-0"
                                      >
                                        <td className="px-3 py-2 text-sm text-slate-700">
                                          {m.name}
                                        </td>

                                        <td className="px-3 py-2 text-sm text-slate-600">
                                          {m.minimum ?? "—"}
                                        </td>

                                        <td className="px-3 py-2 text-sm text-slate-600">
                                          {m.maximum ?? "—"}
                                        </td>

                                        <td className="px-3 py-2 text-sm text-slate-600">
                                          {m.unit}
                                        </td>
                                      </tr>
                                    ))}
                                  </tbody>
                                </table>
                              )}
                            </td>
                          </tr>
                        )}
                      </Fragment>
                    );
                  })
                )}

                {!isLoading &&
                  !loadError &&
                  filtered.length === 0 && (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-5 py-12 text-center text-sm text-slate-500"
                      >
                        No articles found. Try a different search or add a new
                        article.
                      </td>
                    </tr>
                  )}
              </tbody>
            </table>
          </div>
        </div>
      </div>

      {/* New article modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4">
          <form
            onSubmit={(e) => void addArticle(e)}
            className="w-full max-w-xl rounded-2xl bg-white shadow-xl"
          >
            <div className="flex items-center justify-between border-b p-5">
              <div>
                <h2 className="text-base font-semibold text-slate-950">
                  New article
                </h2>

                <p className="mt-1 text-xs text-slate-500">
                  Create a product article and its inspection measurements.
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
              {codeError && (
                <p className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-700">
                  {codeError}
                </p>
              )}

              <div>
                <label className="text-xs font-medium text-slate-700">
                  Code
                </label>

                <input
                  value={form.code}
                  onChange={(e) => {
                    setForm((f) => ({ ...f, code: e.target.value }));
                    setCodeError(null);
                  }}
                  placeholder="PRD-1042"
                  required
                  className="mt-2 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-slate-400"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-slate-700">
                  Name
                </label>

                <input
                  value={form.name}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, name: e.target.value }))
                  }
                  placeholder="Housing Assembly A"
                  required
                  className="mt-2 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-slate-400"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-slate-700">
                  Description
                </label>

                <textarea
                  value={form.description}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, description: e.target.value }))
                  }
                  placeholder="Short description of the article (optional)"
                  rows={2}
                  className="mt-2 w-full resize-none rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-slate-400"
                />
              </div>

              <div>
                <div className="flex items-center justify-between">
                  <div>
                    <label className="text-xs font-medium text-slate-700">
                      Measurements
                    </label>

                    <p className="mt-0.5 text-xs text-slate-500">
                      Dimensions (in mm) to be inspected by quality control.
                    </p>
                  </div>

                  <button
                    type="button"
                    onClick={addMeasurement}
                    className="flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                  >
                    <Plus className="h-3.5 w-3.5" />
                    Add
                  </button>
                </div>

                {measurements.length === 0 ? (
                  <p className="mt-3 rounded-lg border border-dashed border-slate-300 px-3 py-5 text-center text-xs text-slate-400">
                    No measurements yet — add one to set inspection tolerances.
                  </p>
                ) : (
                  <div className="mt-3 space-y-3">
                    {measurements.map((m) => (
                      <div
                        key={m.key}
                        className="rounded-lg border border-slate-200 p-3"
                      >
                        <div className="flex items-center gap-2">
                          <input
                            value={m.name}
                            onChange={(e) =>
                              updateMeasurement(m.key, {
                                name: e.target.value,
                              })
                            }
                            placeholder="Measurement name (e.g. Hauteur, Largeur)"
                            className="flex-1 rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-400"
                          />

                          <button
                            type="button"
                            onClick={() => removeMeasurement(m.key)}
                            aria-label="Remove measurement"
                            className="rounded-lg p-1.5 text-slate-400 hover:bg-red-50 hover:text-red-600"
                          >
                            <X className="h-4 w-4" />
                          </button>
                        </div>

                        <div className="mt-2 grid grid-cols-3 gap-2">
                          <input
                            type="number"
                            step="any"
                            value={m.minimum}
                            onChange={(e) =>
                              updateMeasurement(m.key, {
                                minimum: e.target.value,
                              })
                            }
                            placeholder="Min (mm)"
                            className="rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-400"
                          />

                          <input
                            type="number"
                            step="any"
                            value={m.maximum}
                            onChange={(e) =>
                              updateMeasurement(m.key, {
                                maximum: e.target.value,
                              })
                            }
                            placeholder="Max (mm)"
                            className="rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-400"
                          />

                          <input
                            value={m.unit}
                            onChange={(e) =>
                              updateMeasurement(m.key, { unit: e.target.value })
                            }
                            placeholder="mm"
                            className="rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-400"
                          />
                        </div>
                      </div>
                    ))}
                  </div>
                )}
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
                {isSubmitting ? "Saving…" : "Save article"}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
