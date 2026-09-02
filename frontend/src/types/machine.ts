export type MachineStatus =
  | "running"
  | "stopped"
  | "maintenance"
  | "warning";

export interface Machine {
  id: string;
  code: string;
  name: string;
  line: string;
  area: string;

  status: MachineStatus;

  currentArticleId?: string;

  cycleTimeSeconds: number;

  targetCycleTimeSeconds: number;

  inspectionIntervalMinutes: number;

  lastInspectionAt?: string;
  nextInspectionAt?: string;

  createdAt: string;
}

// Real Supabase `machines` row.
export interface MachineRow {
  id: number;
  name: string;
  qrCode: string;
  description?: string | null;
}

// The In Progress OF currently assigned to a machine, plus its article context.
// Derived from the real `ofs` columns only (no produced-quantity column exists).
export interface MachineActiveOf {
  id: number;
  machineId: number;
  articleId: number;
  ofNumber: string;
  articleName?: string;
  articleCode?: string;
  startingProduct: string;
  targetQuantity: number;
  startDate: string | null;
  endDate: string | null;
}

export type MachineAvailabilityStatus = "used" | "available";