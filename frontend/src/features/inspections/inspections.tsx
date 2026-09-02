import {
  Activity,
  AlertTriangle,
  Calendar,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Clock3,
  Factory,
  Package,
  Save,
  Search,
  Trash2,
  Wrench,
  X,
  XCircle,
} from "lucide-react";

import {
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ChangeEvent,
} from "react";
import { supabase } from "../../lib/supabase";
import {
  buildSlots,
  factoryDateFor,
  toDateString,
} from "../../types/qc";
import type {
  ActiveLine,
  ArticleCheckRow,
  CheckResult,
  InspectionCheckRow,
  InspectionRow,
  QcSlot,
  QcUserRow,
} from "../../types/qc";

interface LineRow {
  id: number;
  of_number: string;
  machine_id: number;
  article_id: number;
  machines: {
    id: number;
    name: string;
    qr_code: string;
  } | null;
  articles: { id: number; code: string; name: string } | null;
}

interface CheckForm {
  checkId: number;
  name: string;
  result: CheckResult | null;
  comment: string;
}

interface EditorDraft {
  userId: string;
  ouvrier: string;
  regleur: string;
  compteurMachine: string;
  quantiteDechets: string;
  natureDechets: string;
  cycle: string;
  poids: string;
  downtime: {
    panneMachine: boolean;
    nettoyage: boolean;
    manqueMatiere: boolean;
    manquePersonnel: boolean;
  };
  checks: CheckForm[];
}

interface EditorTarget {
  line: ActiveLine;
  slot: QcSlot;
}

const numOrNull = (value: string): number | null => {
  const trimmed = value.trim();
  if (!trimmed) return null;
  const n = Number(trimmed);
  return Number.isFinite(n) ? n : null;
};

const slotKey = (machineId: number, startTime: string) =>
  `${machineId}:${startTime}`;

const DOWN_TIME_FLAGS: {
  key: keyof EditorDraft["downtime"];
  label: string;
  hint: string;
}[] = [
  { key: "panneMachine", label: "Machine breakdown", hint: "Panne machine" },
  { key: "nettoyage", label: "Cleaning", hint: "Nettoyage" },
  {
    key: "manqueMatiere",
    label: "Raw material shortage",
    hint: "Manque matière",
  },
  {
    key: "manquePersonnel",
    label: "Staff shortage",
    hint: "Manque personnel",
  },
];

export function Inspections() {
  const [factoryDate, setFactoryDate] = useState<string | null>(null);
  const [todayFactoryDate, setTodayFactoryDate] = useState<string | null>(null);
  const [currentSlotIndex, setCurrentSlotIndex] = useState<number | null>(null);

  const [lines, setLines] = useState<ActiveLine[]>([]);
  const [checksByArticle, setChecksByArticle] = useState<
    Record<number, ArticleCheckRow[]>
  >({});
  const [users, setUsers] = useState<QcUserRow[]>([]);
  const [inspections, setInspections] = useState<InspectionRow[]>([]);
  const [checkRows, setCheckRows] = useState<InspectionCheckRow[]>([]);

  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [notice, setNotice] = useState<{
    kind: "success" | "error";
    message: string;
  } | null>(null);

  const [editor, setEditor] = useState<EditorTarget | null>(null);
  const [draft, setDraft] = useState<EditorDraft | null>(null);
  const [originalId, setOriginalId] = useState<number | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const activeDate = factoryDate ?? todayFactoryDate;
  const slots = useMemo(
    () => buildSlots(activeDate ?? "1970-01-01"),
    [activeDate],
  );

  const inspectionBySlotKey = useMemo(() => {
    const map = new Map<string, InspectionRow>();
    for (const insp of inspections) {
      map.set(slotKey(insp.machineId, insp.startTime), insp);
    }
    return map;
  }, [inspections]);

  const checksByInspection = useMemo(() => {
    const map = new Map<number, InspectionCheckRow[]>();
    for (const row of checkRows) {
      const list = map.get(row.inspectionId) ?? [];
      list.push(row);
      map.set(row.inspectionId, list);
    }
    return map;
  }, [checkRows]);

  const loadContext = useCallback(async () => {
    // Prefer the DB's canonical factory context; fall back to a local
    // factory-day computation if the RPC is unavailable.
    let fallback = factoryDateFor(new Date());
    let slot: number | null = null;
    try {
      const { data, error } = await supabase.rpc("get_current_qc_context");
      if (!error) {
        const row = (data as unknown as
          | { factory_date?: string; slot_number?: number }[]
          | null)?.[0];
        if (row?.factory_date) fallback = row.factory_date;
        if (row?.slot_number) slot = row.slot_number - 1;
      }
    } catch {
      // RPC unavailable — keep the local default.
    }
    setTodayFactoryDate(fallback);
    if (slot != null) setCurrentSlotIndex(slot);
    setFactoryDate((current) => current ?? fallback);
  }, []);

  const loadForDate = useCallback(async (date: string) => {
    setIsLoading(true);
    setLoadError(null);

    const { data: lineRows, error: lineError } = await supabase
      .from("ofs")
      .select(
        "id, of_number, machine_id, article_id, machines(id, name, qr_code), articles(id, code, name)",
      )
      .eq("status", "in_progress")
      .order("machine_id", { ascending: true });

    if (lineError) {
      setLoadError(lineError.message);
      setIsLoading(false);
      return;
    }

    const parsedLines = ((lineRows ?? []) as unknown as LineRow[]).map(
      (row) => ({
        machineId: row.machine_id,
        machineName: row.machines?.name ?? `Machine ${row.machine_id}`,
        machineQr: row.machines?.qr_code ?? "",
        ofId: row.id,
        ofNumber: row.of_number,
        articleId: row.article_id,
        articleCode: row.articles?.code ?? `ART-${row.article_id}`,
        articleName: row.articles?.name ?? `Article ${row.article_id}`,
      }),
    );
    setLines(parsedLines);

    const articleIds = parsedLines.map((l) => l.articleId);
    const machineIds = parsedLines.map((l) => l.machineId);

    const [checksRes, usersRes, inspRes] = await Promise.all([
      articleIds.length > 0
        ? supabase
            .from("article_checks")
            .select("id, article_id, name")
            .in("article_id", articleIds)
            .order("id", { ascending: true })
        : Promise.resolve({ data: [] as unknown[], error: null }),
      supabase
        .from("users")
        .select("id, name, email, role")
        .order("name", { ascending: true }),
      machineIds.length > 0
        ? supabase
            .from("inspections")
            .select(
              "id, of_id, machine_id, article_id, user_id, panne_machine, nettoyage, manque_matiere, manque_personnel, ouvrier, regleur, compteur_machine, quantite_dechets, nature_dechets, cycle, poids, inspection_date, start_time, end_time",
            )
            .eq("inspection_date", date)
            .in("machine_id", machineIds)
            .order("start_time", { ascending: true })
        : Promise.resolve({ data: [] as unknown[], error: null }),
    ]);

    if (checksRes.error || inspRes.error) {
      setLoadError(
        checksRes.error?.message ?? inspRes.error?.message ?? "Unknown error",
      );
      setIsLoading(false);
      return;
    }

    const groupedChecks: Record<number, ArticleCheckRow[]> = {};
    for (const c of (checksRes.data ?? []) as unknown as {
      id: number;
      article_id: number;
      name: string;
    }[]) {
      (groupedChecks[c.article_id] ??= []).push({
        id: c.id,
        articleId: c.article_id,
        name: c.name,
      });
    }
    setChecksByArticle(groupedChecks);

    const parsedInspections = ((inspRes.data ??
      []) as unknown as Record<string, unknown>[]).map((row) =>
      parseInspection(row),
    );
    setInspections(parsedInspections);

    const inspIds = parsedInspections.map((i) => i.id);
    if (inspIds.length > 0) {
      const { data: checkRowsRes, error } = await supabase
        .from("inspection_checks")
        .select("id, inspection_id, article_check_id, result, comment")
        .in("inspection_id", inspIds);
      if (error) {
        setLoadError(error.message);
        setIsLoading(false);
        return;
      }
      setCheckRows(
        ((checkRowsRes ?? []) as unknown as {
          id: number;
          inspection_id: number;
          article_check_id: number;
          result: string | null;
          comment: string | null;
        }[]).map((r) => ({
          id: r.id,
          inspectionId: r.inspection_id,
          articleCheckId: r.article_check_id,
          result: r.result,
          comment: r.comment ?? "",
        })),
      );
    } else {
      setCheckRows([]);
    }

    setUsers(
      ((usersRes.data ?? []) as unknown as {
        id: number;
        name: string;
        email: string | null;
        role: string | null;
      }[]).map((u) => ({
        id: u.id,
        name: u.name,
        email: u.email,
        role: u.role,
      })),
    );

    setIsLoading(false);
  }, []);

  useEffect(() => {
    void loadContext();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!activeDate) return;
    void loadForDate(activeDate);
  }, [activeDate, loadForDate]);

  useEffect(() => {
    if (!notice) return;
    const timer = setTimeout(() => setNotice(null), 6000);
    return () => clearTimeout(timer);
  }, [notice]);

  const shiftDay = (delta: number) => {
    if (!activeDate) return;
    const d = new Date(`${activeDate}T06:00:00`);
    d.setDate(d.getDate() + delta);
    setFactoryDate(toDateString(d));
  };

  const filteredLines = lines.filter((line) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      line.machineName.toLowerCase().includes(q) ||
      line.machineQr.toLowerCase().includes(q) ||
      line.ofNumber.toLowerCase().includes(q) ||
      line.articleName.toLowerCase().includes(q) ||
      line.articleCode.toLowerCase().includes(q)
    );
  });

  const completedCount = inspections.length;
  const recordedChecks = checkRows.filter(
    (c) => c.result === "C" || c.result === "NC",
  ).length;
  const totalSlots = lines.length * slots.length;
  const remainingSlots = totalSlots - completedCount;
  const isToday = factoryDate !== null && factoryDate === todayFactoryDate;

  const openEditor = (line: ActiveLine, slot: QcSlot) => {
    const insp = inspectionBySlotKey.get(slotKey(line.machineId, slot.startTime));
    const articleChecks = checksByArticle[line.articleId] ?? [];
    const existingChecks = insp
      ? checksByInspection.get(insp.id) ?? []
      : [];

    const defaultUser =
      users.find((u) => u.role === "quality_engineer") ?? users[0];

    setOriginalId(insp?.id ?? null);
    setEditor({ line, slot });
    setDraft({
      userId: insp?.userId != null ? String(insp.userId) : String(defaultUser?.id ?? ""),
      ouvrier: insp?.ouvrier ?? "",
      regleur: insp?.regleur ?? "",
      compteurMachine: insp?.compteurMachine != null ? String(insp.compteurMachine) : "",
      quantiteDechets: insp?.quantiteDechets != null ? String(insp.quantiteDechets) : "",
      natureDechets: insp?.natureDechets ?? "",
      cycle: insp?.cycle != null ? String(insp.cycle) : "",
      poids: insp?.poids != null ? String(insp.poids) : "",
      downtime: {
        panneMachine: insp?.panneMachine ?? false,
        nettoyage: insp?.nettoyage ?? false,
        manqueMatiere: insp?.manqueMatiere ?? false,
        manquePersonnel: insp?.manquePersonnel ?? false,
      },
      checks: articleChecks.map((c) => {
        const existing = existingChecks.find((e) => e.articleCheckId === c.id);
        return {
          checkId: c.id,
          name: c.name,
          result: (existing?.result as CheckResult) ?? null,
          comment: existing?.comment ?? "",
        };
      }),
    });
  };

  const closeEditor = () => {
    if (isSaving || isDeleting) return;
    setEditor(null);
    setDraft(null);
    setOriginalId(null);
  };

  const setCheck = (checkId: number, result: CheckResult) => {
    setDraft((current) =>
      current
        ? {
            ...current,
            checks: current.checks.map((c) =>
              c.checkId === checkId ? { ...c, result } : c,
            ),
          }
        : current,
    );
  };

  const setCheckComment = (checkId: number, comment: string) => {
    setDraft((current) =>
      current
        ? {
            ...current,
            checks: current.checks.map((c) =>
              c.checkId === checkId ? { ...c, comment } : c,
            ),
          }
        : current,
    );
  };

  const setDowntime = (key: keyof EditorDraft["downtime"]) => {
    setDraft((current) =>
      current
        ? {
            ...current,
            downtime: { ...current.downtime, [key]: !current.downtime[key] },
          }
        : current,
    );
  };

  const setField =
    (key: keyof Omit<EditorDraft, "downtime" | "checks">) =>
    (event: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
      setDraft((current) =>
        current ? { ...current, [key]: event.target.value } : current,
      );
    };

  const saveEditor = async () => {
    if (!editor || !draft || !activeDate) return;

    const line = editor.line;
    const slot = editor.slot;
    const missing = draft.checks.filter((c) => !c.result);

    if (missing.length > 0) {
      setNotice({
        kind: "error",
        message: `Complete every quality check for ${editor.slot.label}: ${missing
          .map((c) => c.name)
          .join(", ")}.`,
      });
      return;
    }

    setIsSaving(true);

    // Duplicate-slot guard: one inspection per machine + factory day + slot.
    if (originalId == null) {
      const { data: dup } = await supabase
        .from("inspections")
        .select("id")
        .eq("machine_id", line.machineId)
        .eq("inspection_date", activeDate)
        .eq("start_time", slot.startTime)
        .eq("end_time", slot.endTime)
        .limit(1);
      if ((dup ?? []).length > 0) {
        setIsSaving(false);
        setNotice({
          kind: "error",
          message: `Slot ${slot.label} on ${line.machineName} is already completed.`,
        });
        setEditor(null);
        setDraft(null);
        setOriginalId(null);
        await loadForDate(activeDate);
        return;
      }
    }

    const payload: Record<string, unknown> = {
      of_id: line.ofId,
      machine_id: line.machineId,
      article_id: line.articleId,
      user_id: draft.userId ? Number(draft.userId) : null,
      panne_machine: draft.downtime.panneMachine,
      nettoyage: draft.downtime.nettoyage,
      manque_matiere: draft.downtime.manqueMatiere,
      manque_personnel: draft.downtime.manquePersonnel,
      ouvrier: draft.ouvrier.trim() || null,
      regleur: draft.regleur.trim() || null,
      compteur_machine: numOrNull(draft.compteurMachine),
      quantite_dechets: numOrNull(draft.quantiteDechets),
      nature_dechets: draft.natureDechets.trim() || null,
      cycle: numOrNull(draft.cycle),
      poids: numOrNull(draft.poids),
      inspection_date: activeDate,
      start_time: slot.startTime,
      end_time: slot.endTime,
    };

    let inspectionId = originalId;

    if (inspectionId == null) {
      const { data: created, error } = await supabase
        .from("inspections")
        .insert(payload)
        .select("id")
        .single();
      if (error) {
        setIsSaving(false);
        setNotice({
          kind: "error",
          message: `Could not save inspection for ${slot.label}: ${error.message}`,
        });
        return;
      }
      inspectionId = (created?.id as number | undefined) ?? null;
    } else {
      const { error } = await supabase
        .from("inspections")
        .update(payload)
        .eq("id", inspectionId);
      if (error) {
        setIsSaving(false);
        setNotice({
          kind: "error",
          message: `Could not update inspection for ${slot.label}: ${error.message}`,
        });
        return;
      }
    }

    if (inspectionId == null) {
      setIsSaving(false);
      setNotice({
        kind: "error",
        message: `Inspection for ${slot.label} was not created.`,
      });
      return;
    }

    // Rewrite this inspection's check results (C/NC + comments).
    await supabase
      .from("inspection_checks")
      .delete()
      .eq("inspection_id", inspectionId);

    const checkRowsToSave = draft.checks
      .filter((c) => c.result)
      .map((c) => ({
        inspection_id: inspectionId,
        article_check_id: c.checkId,
        result: c.result,
        comment: c.comment.trim() || null,
      }));

    const { error: checkError } = await supabase
      .from("inspection_checks")
      .insert(checkRowsToSave);

    setIsSaving(false);

    if (checkError) {
      setNotice({
        kind: "error",
        message: `Inspection saved but check results failed: ${checkError.message}`,
      });
    } else {
      setNotice({
        kind: "success",
        message: `${editor.slot.label} saved for ${line.machineName} (${line.ofNumber}).`,
      });
    }

    setEditor(null);
    setDraft(null);
    setOriginalId(null);
    await loadForDate(activeDate);
  };

  const removeInspection = async () => {
    if (!editor || originalId == null || !activeDate) return;
    setIsDeleting(true);

    await supabase
      .from("inspection_checks")
      .delete()
      .eq("inspection_id", originalId);
    const { error } = await supabase
      .from("inspections")
      .delete()
      .eq("id", originalId);

    setIsDeleting(false);

    if (error) {
      setNotice({
        kind: "error",
        message: `Could not delete inspection: ${error.message}`,
      });
      return;
    }

    setNotice({
      kind: "success",
      message: `Inspection ${editor.slot.label} deleted for ${editor.line.machineName}.`,
    });
    setEditor(null);
    setDraft(null);
    setOriginalId(null);
    await loadForDate(activeDate);
  };

  return (
    <div className="min-h-screen bg-slate-50">
      <div className="mx-auto max-w-7xl space-y-6 p-6 lg:p-8">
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
              Inspections
            </h1>

            <p className="mt-1 text-sm text-slate-500">
              Factory-day quality inspections: 12 two-hour slots (06:00 →
              06:00) per active machine.
            </p>
          </div>

          {/* Factory day navigator */}
          <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white p-1.5 shadow-sm">
            <button
              onClick={() => shiftDay(-1)}
              aria-label="Previous factory day"
              className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
            >
              <ChevronLeft className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-2">
              <Calendar className="h-4 w-4 text-slate-400" />
              <input
                type="date"
                value={activeDate ?? ""}
                onChange={(e) =>
                  e.target.value && setFactoryDate(e.target.value)
                }
                className="rounded-lg border border-slate-200 px-2 py-1.5 text-sm outline-none focus:border-slate-400"
              />
            </div>

            <button
              onClick={() => setFactoryDate(todayFactoryDate)}
              disabled={isToday}
              className="rounded-lg px-2 py-1.5 text-sm font-medium text-slate-500 hover:bg-slate-100 disabled:opacity-40"
            >
              Today
            </button>

            <button
              onClick={() => shiftDay(1)}
              aria-label="Next factory day"
              className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
            >
              <ChevronRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Summary */}
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[
            ["Active machines", String(lines.length), Factory],
            ["Slots completed", String(completedCount), CheckCircle2],
            ["Checks recorded", String(recordedChecks), ClipboardList],
            ["Slots remaining", String(remainingSlots), Clock3],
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
              placeholder="Search machine, OF or article…"
              className="w-full rounded-lg border border-slate-200 py-2.5 pl-9 pr-3 text-sm outline-none focus:border-slate-400"
            />
          </div>
        </div>

        {/* Lines */}
        {isLoading ? (
          <div className="rounded-xl border border-slate-200 bg-white p-16 text-center text-sm text-slate-500 shadow-sm">
            Loading inspections…
          </div>
        ) : loadError ? (
          <div className="rounded-xl border border-slate-200 bg-white p-16 text-center shadow-sm">
            <p className="text-sm text-red-600">
              Could not load inspections: {loadError}
            </p>

            <button
              onClick={() => void loadForDate(activeDate ?? "")}
              className="mt-3 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 hover:bg-slate-50"
            >
              Retry
            </button>
          </div>
        ) : filteredLines.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-16 text-center text-sm text-slate-500 shadow-sm">
            {lines.length === 0
              ? "No active production orders. Start an OF to begin inspections."
              : "No machines match your search."}
          </div>
        ) : (
          <div className="space-y-4">
            {filteredLines.map((line) => (
              <MachineDayCard
                key={line.machineId}
                line={line}
                slots={slots}
                inspectionBySlotKey={inspectionBySlotKey}
                checksByInspection={checksByInspection}
                checksByArticle={checksByArticle}
                isToday={isToday}
                currentSlotIndex={currentSlotIndex}
                onOpen={openEditor}
              />
            ))}
          </div>
        )}
      </div>

      {/* Slot editor */}
      {editor && draft && (
        <SlotEditor
          target={editor}
          draft={draft}
          isSaving={isSaving}
          isDeleting={isDeleting}
          isEditing={originalId != null}
          users={users}
          onClose={closeEditor}
          onSetCheck={setCheck}
          onSetCheckComment={setCheckComment}
          onSetDowntime={setDowntime}
          onSetField={setField}
          onSave={() => void saveEditor()}
          onDelete={() => void removeInspection()}
        />
      )}
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Per-machine factory-day card (12 slots)                             */
/* ------------------------------------------------------------------ */

interface MachineDayCardProps {
  line: ActiveLine;
  slots: QcSlot[];
  inspectionBySlotKey: Map<string, InspectionRow>;
  checksByInspection: Map<number, InspectionCheckRow[]>;
  checksByArticle: Record<number, ArticleCheckRow[]>;
  isToday: boolean;
  currentSlotIndex: number | null;
  onOpen: (line: ActiveLine, slot: QcSlot) => void;
}

function MachineDayCard({
  line,
  slots,
  inspectionBySlotKey,
  checksByInspection,
  checksByArticle,
  isToday,
  currentSlotIndex,
  onOpen,
}: MachineDayCardProps) {
  const doneCount = slots.filter((s) =>
    inspectionBySlotKey.has(slotKey(line.machineId, s.startTime)),
  ).length;

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-slate-100">
            <Factory className="h-5 w-5 text-slate-500" strokeWidth={1.8} />
          </div>

          <div>
            <div className="flex items-center gap-2">
              <p className="text-sm font-semibold text-slate-950">
                {line.machineName}
              </p>
              <span className="flex items-center gap-1 rounded-full bg-emerald-100 px-2 py-0.5 text-[11px] font-medium text-emerald-800">
                <Activity className="h-3 w-3" />
                {line.ofNumber}
              </span>
            </div>

            <p className="mt-0.5 flex items-center gap-1 text-xs text-slate-400">
              <Package className="h-3 w-3" />
              {line.articleName}
              <span className="font-mono">({line.articleCode})</span>
            </p>
          </div>
        </div>

        <div className="text-right">
          <p className="text-xs font-medium text-slate-600">{doneCount}/12 slots</p>
          <p className="mt-0.5 text-[11px] text-slate-400">
            {line.machineQr || `Machine ${line.machineId}`}
          </p>
        </div>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-3 md:grid-cols-4 xl:grid-cols-6">
        {slots.map((slot) => {
          const insp = inspectionBySlotKey.get(
            slotKey(line.machineId, slot.startTime),
          );
          const filled = insp
            ? (checksByInspection.get(insp.id) ?? []).filter(
                (c) => c.result === "C" || c.result === "NC",
              ).length
            : 0;
          const totalChecks = (checksByArticle[line.articleId] ?? []).length;
          const isCurrent =
            isToday && currentSlotIndex === slot.index;

          return (
            <button
              key={slot.index}
              onClick={() => onOpen(line, slot)}
              className={`group flex flex-col rounded-lg border p-3 text-left transition ${
                insp
                  ? "border-emerald-200 bg-emerald-50/60 hover:border-emerald-300"
                  : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50"
              } ${isCurrent ? "ring-2 ring-slate-400 ring-offset-2" : ""}`}
            >
              <span className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-900">
                  {slot.label}
                </span>
                {isCurrent && (
                  <span className="rounded-full bg-slate-950 px-1.5 py-0.5 text-[9px] font-medium uppercase text-white">
                    Now
                  </span>
                )}
              </span>

              <span className="mt-2 flex items-center gap-1.5">
                {insp ? (
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" />
                ) : (
                  <XCircle className="h-3.5 w-3.5 text-slate-300" />
                )}
                <span
                  className={`text-[11px] font-medium ${
                    insp ? "text-emerald-700" : "text-slate-500"
                  }`}
                >
                  {insp ? "Done" : "To do"}
                </span>
              </span>

              <span className="mt-1 text-[11px] text-slate-400">
                {insp && totalChecks > 0
                  ? `${filled}/${totalChecks} checks`
                  : insp
                    ? "Recorded"
                    : "Open slot"}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Slot editor modal                                                   */
/* ------------------------------------------------------------------ */

interface SlotEditorProps {
  target: EditorTarget;
  draft: EditorDraft;
  isSaving: boolean;
  isDeleting: boolean;
  isEditing: boolean;
  users: QcUserRow[];
  onClose: () => void;
  onSetCheck: (checkId: number, result: CheckResult) => void;
  onSetCheckComment: (checkId: number, comment: string) => void;
  onSetDowntime: (key: keyof EditorDraft["downtime"]) => void;
  onSetField: (
    key: keyof Omit<EditorDraft, "downtime" | "checks">,
  ) => (event: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => void;
  onSave: () => void;
  onDelete: () => void;
}

function SlotEditor({
  target,
  draft,
  isSaving,
  isDeleting,
  isEditing,
  users,
  onClose,
  onSetCheck,
  onSetCheckComment,
  onSetDowntime,
  onSetField,
  onSave,
  onDelete,
}: SlotEditorProps) {
  const { line, slot } = target;
  const filledCount = draft.checks.filter((c) => c.result).length;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4">
      <div className="flex max-h-[92vh] w-full max-w-2xl flex-col rounded-2xl bg-white shadow-xl">
        {/* Header */}
        <div className="flex items-start justify-between border-b p-5">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-slate-400">
              Quality Control
            </p>

            <h2 className="mt-1 text-base font-semibold text-slate-950">
              {slot.label} — {line.machineName}
            </h2>

            <p className="mt-1 text-xs text-slate-500">
              {line.ofNumber} · {line.articleName} ({line.articleCode}) · Slot{" "}
              {slot.index + 1}
            </p>
          </div>

          <button
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-6 overflow-y-auto p-5">
          {/* Inspector */}
          <div>
            <label className="text-xs font-medium text-slate-700">
              Inspector / Operator
            </label>

            <select
              value={draft.userId}
              onChange={onSetField("userId")}
              disabled={isSaving}
              className="mt-2 w-full rounded-lg border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-slate-400"
            >
              <option value="">Select operator…</option>
              {users.map((user) => (
                <option key={user.id} value={String(user.id)}>
                  {user.name}
                  {user.role ? ` — ${user.role}` : ""}
                </option>
              ))}
            </select>
          </div>

          {/* Quality checks (C/NC) */}
          <div>
            <div className="flex items-center justify-between">
              <div>
                <label className="text-xs font-medium text-slate-700">
                  Quality checks
                </label>

                <p className="mt-0.5 text-xs text-slate-500">
                  Mark each check C (conforme) or NC (non conforme).
                </p>
              </div>

              <span
                className={`rounded-full px-2.5 py-1 text-[11px] font-medium ${
                  filledCount === draft.checks.length
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-slate-100 text-slate-600"
                }`}
              >
                {filledCount}/{draft.checks.length} marked
              </span>
            </div>

            <div className="mt-3 space-y-2">
              {draft.checks.map((check) => (
                <div
                  key={check.checkId}
                  className={`rounded-lg border p-3 transition ${
                    check.result
                      ? check.result === "C"
                        ? "border-emerald-200 bg-emerald-50/40"
                        : "border-red-200 bg-red-50/40"
                      : "border-slate-200"
                  }`}
                >
                  <div className="flex items-center justify-between gap-3">
                    <span className="text-sm font-medium text-slate-800">
                      {check.name}
                    </span>

                    <div className="flex items-center gap-1.5">
                      {(
                        [
                          ["C", "bg-emerald-600 text-white", "Conforme"],
                          ["NC", "bg-red-600 text-white", "Non conforme"],
                        ] as const
                      ).map(([value, activeCls, title]) => {
                        const active = check.result === value;
                        return (
                          <button
                            key={value}
                            type="button"
                            title={title}
                            onClick={() => onSetCheck(check.checkId, value)}
                            disabled={isSaving}
                            className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                              active
                                ? activeCls
                                : "border border-slate-200 text-slate-500 hover:bg-slate-50"
                            }`}
                          >
                            {value}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <input
                    value={check.comment}
                    onChange={(e) =>
                      onSetCheckComment(check.checkId, e.target.value)
                    }
                    placeholder="Comment (optional)"
                    disabled={isSaving}
                    className="mt-2 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-400 disabled:opacity-60"
                  />
                </div>
              ))}
            </div>

            <div className="mt-2 flex items-center gap-1.5 text-[11px] text-slate-400">
              <AlertTriangle className="h-3 w-3" />
              Measurement values are managed separately and stay untouched for
              this slot.
            </div>
          </div>

          {/* Machine activity & downtime */}
          <div>
            <div className="flex items-center gap-2">
              <Wrench className="h-3.5 w-3.5 text-slate-400" />
              <label className="text-xs font-medium text-slate-700">
                Machine activity & downtime
              </label>
            </div>

            <div className="mt-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
              {DOWN_TIME_FLAGS.map((flag) => (
                <button
                  key={flag.key}
                  type="button"
                  onClick={() => onSetDowntime(flag.key)}
                  disabled={isSaving}
                  className={`flex items-center gap-2 rounded-lg border px-3 py-2.5 text-left text-sm transition ${
                    draft.downtime[flag.key]
                      ? "border-amber-300 bg-amber-50 text-amber-900"
                      : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
                  }`}
                >
                  <span
                    className={`flex h-4 w-4 items-center justify-center rounded border ${
                      draft.downtime[flag.key]
                        ? "border-amber-400 bg-amber-400"
                        : "border-slate-300"
                    }`}
                  >
                    {draft.downtime[flag.key] && (
                      <Check className="h-3 w-3 text-white" strokeWidth={3} />
                    )}
                  </span>

                  <span className="flex flex-col">
                    <span className="text-sm font-medium">{flag.label}</span>
                    <span className="text-[11px] text-slate-400">
                      {flag.hint}
                    </span>
                  </span>
                </button>
              ))}
            </div>

            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
              <Input label="Operator" hint="Ouvrier" value={draft.ouvrier} onChange={onSetField("ouvrier")} placeholder="Mohamed Alaoui" disabled={isSaving} />
              <Input label="Setter / maintenance" hint="Régleur" value={draft.regleur} onChange={onSetField("regleur")} placeholder="Youssef Karim" disabled={isSaving} />
              <Input label="Machine counter" hint="Compteur machine" value={draft.compteurMachine} onChange={onSetField("compteurMachine")} placeholder="12540" type="number" disabled={isSaving} />
              <Input label="Cycle time (s)" hint="Cycle" value={draft.cycle} onChange={onSetField("cycle")} placeholder="12.4" type="number" disabled={isSaving} />
              <Input label="Scrap quantity" hint="Quantité déchets" value={draft.quantiteDechets} onChange={onSetField("quantiteDechets")} placeholder="4" type="number" disabled={isSaving} />
              <Input label="Scrap nature" hint="Nature déchets" value={draft.natureDechets} onChange={onSetField("natureDechets")} placeholder="Défaut visuel, chutes…" disabled={isSaving} />
              <Input label="Weight (g)" hint="Poids" value={draft.poids} onChange={onSetField("poids")} placeholder="5.2" type="number" disabled={isSaving} />
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="flex items-center justify-between gap-3 border-t bg-slate-50 p-5">
          {isEditing && !isSaving ? (
            <button
              onClick={onDelete}
              disabled={isDeleting}
              className="flex items-center gap-2 rounded-lg border border-red-200 bg-white px-4 py-2 text-sm font-medium text-red-600 hover:bg-red-50 disabled:opacity-60"
            >
              {isDeleting ? (
                <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-red-200 border-t-red-600" />
              ) : (
                <Trash2 className="h-4 w-4" />
              )}
              {isDeleting ? "Deleting…" : "Delete"}
            </button>
          ) : (
            <span />
          )}

          <div className="flex items-center gap-3">
            <button
              onClick={onClose}
              disabled={isSaving || isDeleting}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-sm font-medium text-slate-700 disabled:opacity-60"
            >
              Cancel
            </button>

            <button
              onClick={onSave}
              disabled={isSaving || isDeleting}
              className="flex items-center gap-2 rounded-lg bg-slate-950 px-4 py-2 text-sm font-medium text-white disabled:cursor-not-allowed disabled:opacity-60"
            >
              {isSaving ? (
                <span className="h-3.5 w-3.5 animate-spin rounded-full border-2 border-white/40 border-t-white" />
              ) : (
                <Save className="h-4 w-4" />
              )}
              {isSaving
                ? "Saving…"
                : isEditing
                  ? "Save changes"
                  : "Save inspection"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* Small labelled input                                                */
/* ------------------------------------------------------------------ */

interface InputProps {
  label: string;
  hint: string;
  value: string;
  onChange: (event: ChangeEvent<HTMLInputElement>) => void;
  placeholder?: string;
  type?: string;
  disabled?: boolean;
}

function Input({
  label,
  hint,
  value,
  onChange,
  placeholder,
  type = "text",
  disabled,
}: InputProps) {
  return (
    <div>
      <label className="text-[11px] font-medium text-slate-500">
        {label}
        <span className="ml-1 text-slate-400">({hint})</span>
      </label>

      <input
        type={type}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        disabled={disabled}
        className="mt-1 w-full rounded-lg border border-slate-200 px-3 py-2 text-sm outline-none focus:border-slate-400 disabled:opacity-60"
      />
    </div>
  );
}

/* ------------------------------------------------------------------ */
/* PostgREST row -> typed inspection                                   */
/* ------------------------------------------------------------------ */

function parseInspection(row: Record<string, unknown>): InspectionRow {
  return {
    id: row.id as number,
    ofId: row.of_id as number,
    machineId: row.machine_id as number,
    articleId: row.article_id as number,
    userId: (row.user_id as number | null) ?? null,
    inspectionTime: (row.inspection_time as string | null) ?? null,
    panneMachine: Boolean(row.panne_machine),
    nettoyage: Boolean(row.nettoyage),
    manqueMatiere: Boolean(row.manque_matiere),
    manquePersonnel: Boolean(row.manque_personnel),
    ouvrier: (row.ouvrier as string | null) ?? null,
    regleur: (row.regleur as string | null) ?? null,
    compteurMachine: (row.compteur_machine as number | null) ?? null,
    quantiteDechets: (row.quantite_dechets as number | null) ?? null,
    natureDechets: (row.nature_dechets as string | null) ?? null,
    cycle: (row.cycle as number | null) ?? null,
    poids: (row.poids as number | null) ?? null,
    inspectionDate: row.inspection_date as string,
    startTime: row.start_time as string,
    endTime: row.end_time as string,
  };
}