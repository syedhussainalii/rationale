export interface DecisionAnalysisResult {
  categories: string[];
  tags: string[];
  summary: string;
}

export interface DecisionContentInput {
  title: string;
  context: string;
  decision: string;
  rationale: string;
  consequences: string;
  tags?: string[];
}