import { Types } from "mongoose";
import { Decision } from "../decisions/decision.model.js";
import { Project } from "../projects/project.model.js";
import type { DashboardAnalyticsResponse } from "./analytics.types.js";

export async function getDashboardAnalytics(ownerId: string): Promise<DashboardAnalyticsResponse> {
  const ownerObjectId = new Types.ObjectId(ownerId);

  const projects = await Project.find({ owner: ownerObjectId }).select("_id name").lean();
  const totalProjects = projects.length;

  const decisions = await Decision.find({ owner: ownerObjectId })
    .select("project title status tags ai history updatedAt createdAt")
    .lean();

  const totalDecisions = decisions.length;
  let acceptedDecisions = 0;
  let proposedDecisions = 0;
  let deprecatedDecisions = 0;
  let supersededDecisions = 0;
  let aiAnalyzedDecisions = 0;

  const statusMap: Record<string, number> = {
    Proposed: 0,
    Accepted: 0,
    Deprecated: 0,
    Superseded: 0
  };

  const categoryMap: Record<string, number> = {};
  const tagMap: Record<string, number> = {};
  const projectDecisionCountMap: Record<string, { total: number; accepted: number }> = {};

  for (const p of projects) {
    projectDecisionCountMap[p._id.toString()] = { total: 0, accepted: 0 };
  }

  const allActivity: Array<{
    decisionId: string;
    title: string;
    status: string;
    action: string;
    occurredAt: Date;
  }> = [];

  for (const d of decisions) {
    if (d.status in statusMap) {
      statusMap[d.status]++;
    }
    if (d.status === "Accepted") acceptedDecisions++;
    else if (d.status === "Proposed") proposedDecisions++;
    else if (d.status === "Deprecated") deprecatedDecisions++;
    else if (d.status === "Superseded") supersededDecisions++;

    if (d.ai?.summary || (d.ai?.categories && d.ai.categories.length > 0)) {
      aiAnalyzedDecisions++;
      for (const cat of d.ai.categories ?? []) {
        categoryMap[cat] = (categoryMap[cat] ?? 0) + 1;
      }
    }

    for (const tag of d.tags ?? []) {
      tagMap[tag] = (tagMap[tag] ?? 0) + 1;
    }

    const pId = d.project.toString();
    if (projectDecisionCountMap[pId]) {
      projectDecisionCountMap[pId].total++;
      if (d.status === "Accepted") {
        projectDecisionCountMap[pId].accepted++;
      }
    }

    for (const h of d.history ?? []) {
      allActivity.push({
        decisionId: d._id.toString(),
        title: d.title,
        status: h.status,
        action: h.action,
        occurredAt: h.occurredAt
      });
    }
  }

  const categoryBreakdown = Object.entries(categoryMap)
    .map(([category, count]) => ({ category, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 10);

  const topTags = Object.entries(tagMap)
    .map(([tag, count]) => ({ tag, count }))
    .sort((a, b) => b.count - a.count)
    .slice(0, 15);

  const statusBreakdown = Object.entries(statusMap).map(([status, count]) => ({
    status,
    count
  }));

  const projectMetrics = projects
    .map((p) => {
      const id = p._id.toString();
      const stats = projectDecisionCountMap[id] ?? { total: 0, accepted: 0 };
      return {
        projectId: id,
        projectName: p.name,
        decisionCount: stats.total,
        acceptedCount: stats.accepted
      };
    })
    .sort((a, b) => b.decisionCount - a.decisionCount);

  allActivity.sort((a, b) => new Date(b.occurredAt).getTime() - new Date(a.occurredAt).getTime());
  const recentActivity = allActivity.slice(0, 10);

  return {
    summary: {
      totalProjects,
      totalDecisions,
      acceptedDecisions,
      proposedDecisions,
      deprecatedDecisions,
      supersededDecisions,
      aiAnalyzedDecisions
    },
    statusBreakdown,
    categoryBreakdown,
    topTags,
    projectMetrics,
    recentActivity
  };
}