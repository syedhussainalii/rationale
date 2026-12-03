export const decisionStatuses = ["Proposed", "Accepted", "Deprecated", "Superseded"] as const;
export type DecisionStatus = (typeof decisionStatuses)[number];

export interface DecisionHistoryEntry {
  action: "created" | "updated" | "status_changed";
  occurredAt: Date;
  status: DecisionStatus;
}

export interface DecisionResponse {
  id: string;
  projectId: string;
  ownerId: string;
  title: string;
  context: string;
  decision: string;
  rationale: string;
  consequences: string;
  tags: string[];
  status: DecisionStatus;
  history: DecisionHistoryEntry[];
  ai?: {
    categories?: string[];
    tags?: string[];
    summary?: string;
  };
  createdAt: Date;
  updatedAt: Date;
}
