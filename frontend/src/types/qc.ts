// Real Supabase inspection row shapes plus the factory-day 2-hour slot model
// (06:00 → 06:00), mirroring the DB's `get_qc_slot` RPC.
//
// Measurement values (`article_measurements` / `inspection_measurements`) are
// intentionally NOT used here — they stay untouched in the DB for future use.

export type CheckResult = "C" | "NC";

export interface ArticleCheckRow {
  id: number;
  articleId: number;
  name: string;
}

export interface InspectionRow {
  id: number;
  ofId: number;
  machineId: number;
  articleId: number;
  userId: number | null;
  inspectionTime: string | null;
  panneMachine: boolean;
  nettoyage: boolean;
  manqueMatiere: boolean;
  manquePersonnel: boolean;
  ouvrier: string | null;
  regleur: string | null;
  compteurMachine: number | null;
  quantiteDechets: number | null;
  natureDechets: string | null;
  cycle: number | null;
  poids: number | null;
  inspectionDate: string;
  startTime: string;
  endTime: string;
}

export interface InspectionCheckRow {
  id: number;
  inspectionId: number;
  articleCheckId: number;
  result: string | null;
  comment: string | null;
}

export interface QcUserRow {
  id: number;
  name: string;
  email: string | null;
  role: string | null;
}

/** A machine that currently has an in-progress OF (an active production line). */
export interface ActiveLine {
  machineId: number;
  machineName: string;
  machineQr: string;
  ofId: number;
  ofNumber: string;
  articleId: number;
  articleCode: string;
  articleName: string;
}

/** One 2-hour inspection slot of the factory day. */
export interface QcSlot {
  index: number; // 0-based: 0 => 06:00–08:00, 11 => 04:00–06:00
  startTime: string; // "06:00:00"
  endTime: string; // "08:00:00"
  label: string; // "06:00 – 08:00"
}

export const FACTORY_SLOT_STARTS = [
  "06",
  "08",
  "10",
  "12",
  "14",
  "16",
  "18",
  "20",
  "22",
  "00",
  "02",
  "04",
];

/** Build the 12-slot factory day for a given date (day starts at 06:00). */
export function buildSlots(_factoryDate: string): QcSlot[] {
  return FACTORY_SLOT_STARTS.map((start, index) => {
    const end =
      index < FACTORY_SLOT_STARTS.length - 1
        ? `${FACTORY_SLOT_STARTS[index + 1]}:00:00`
        : "06:00:00";
    return {
      index,
      startTime: `${start}:00:00`,
      endTime: end,
      label: `${start}:00 – ${end.slice(0, 5)}`,
    };
  });
}

/** Factory-day date that contains the given instant (start-of-day = 06:00). */
export function factoryDateFor(date: Date): string {
  const d = new Date(date);
  if (d.getHours() < 6) {
    d.setDate(d.getDate() - 1);
  }
  return toDateString(d);
}

export function toDateString(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

/** Short time label helpers. */
export const shortTime = (value: string) => value.slice(0, 5);