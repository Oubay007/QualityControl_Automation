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