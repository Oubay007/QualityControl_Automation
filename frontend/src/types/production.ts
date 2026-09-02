export interface ProductionEntry {
  id: string;

  machineId: string;
  articleId: string;

  recordedAt: string;

  shift: string;

  quantityProduced: number;

  quantityGood: number;

  quantityScrap: number;

  cycleTimeSeconds: number;

  downtimeMinutes: number;
}

export type OfStatus = "in_progress" | "completed";

export interface ManufacturingOrder {
  id: number;

  ofNumber: string;

  articleId: number;
  articleCode?: string;
  articleName?: string;

  machineId: number;
  machineName?: string;

  startingProduct: string;

  quantity: number;

  startDate: string | null;
  endDate: string | null;

  status: OfStatus;

  createdAt: string;
}

export const OF_STATUS_LABELS: Record<OfStatus, string> = {
  in_progress: "In Progress",
  completed: "Done",
};