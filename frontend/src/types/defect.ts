export type DefectSeverity =
  | "low"
  | "medium"
  | "high"
  | "critical";

export type DefectStatus =
  | "open"
  | "investigating"
  | "resolved";

export interface Defect {
  id: string;

  machineId: string;
  articleId: string;

  inspectionId?: string;

  type: string;

  severity: DefectSeverity;

  description: string;

  rootCause?: string;

  correctiveAction?: string;

  status: DefectStatus;

  createdAt: string;

  resolvedAt?: string;
}