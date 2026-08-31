export interface Article {
  id: string;

  code: string;

  name: string;

  description?: string;
}

export interface ArticleMeasurement {
  id: string;

  articleId: string;

  name: string;

  minimum?: number | null;

  maximum?: number | null;

  unit: string;
}
