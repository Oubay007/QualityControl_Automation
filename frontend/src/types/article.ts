export interface Article {
  id: string;

  code: string;

  name: string;

  description?: string;

  targetCycleTimeSeconds: number;

  active: boolean;

  createdAt: string;
}