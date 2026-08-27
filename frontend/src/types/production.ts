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