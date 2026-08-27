export type InspectionStatus =
  | "scheduled"
  | "in_progress"
  | "completed"
  | "missed";

export type InspectionResult =
  | "pending"
  | "pass"
  | "fail";

export type MeasurementStatus =
  | "pending"
  | "pass"
  | "fail";

export interface InspectionParameter {
  id: string;
  name: string;

  unit: string;

  min?: number;
  max?: number;

  target?: number;

  decimalPlaces?: number;
}

export interface InspectionMeasurement {
  parameterId: string;
  parameterName: string;

  value?: number;

  unit: string;

  min?: number;
  max?: number;

  status: MeasurementStatus;
}

export interface Inspection {
  id: string;

  machineId: string;
  articleId: string;

  scheduledAt: string;

  startedAt?: string;
  completedAt?: string;

  inspectorId?: string;

  status: InspectionStatus;
  result: InspectionResult;

  measurements: InspectionMeasurement[];

  comments?: string;

  defectId?: string;
}