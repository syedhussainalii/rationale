export interface StatusCount {
  status: string;
  count: number;
}

export interface CategoryCount {
  category: string;
  count: number;
}

export interface TagCount {
  tag: string;
  count: number;
}

export interface ProjectMetric {
  projectId: string;
  projectName: string;
  decisionCount: number;
  acceptedCount: number;
}

export interface RecentActivityItem {
  decisionId: string;
  title: string;
  status: string;
  action: string;
  occurredAt: Date;
}

export interface DashboardAnalyticsResponse {
  summary: {
    totalProjects: number;
    totalDecisions: number;
    acceptedDecisions: number;
    proposedDecisions: number;
    deprecatedDecisions: number;
    supersededDecisions: number;
    aiAnalyzedDecisions: number;
  };
  statusBreakdown: StatusCount[];
  categoryBreakdown: CategoryCount[];
  topTags: TagCount[];
  projectMetrics: ProjectMetric[];
  recentActivity: RecentActivityItem[];
}