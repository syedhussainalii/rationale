"use client";

import Link from "next/link";
import { useCallback, useEffect, useState } from "react";

const apiBaseUrl = process.env.NEXT_PUBLIC_API_URL ?? "http://localhost:4000/api/v1";

interface StatusCount {
  status: string;
  count: number;
}

interface CategoryCount {
  category: string;
  count: number;
}

interface TagCount {
  tag: string;
  count: number;
}

interface ProjectMetric {
  projectId: string;
  projectName: string;
  decisionCount: number;
  acceptedCount: number;
}

interface RecentActivityItem {
  decisionId: string;
  title: string;
  status: string;
  action: string;
  occurredAt: string;
}

interface AnalyticsData {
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

export default function DashboardPage() {
  const [data, setData] = useState<AnalyticsData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string>();

  const loadAnalytics = useCallback(async () => {
    try {
      const response = await fetch(`${apiBaseUrl}/analytics`, { credentials: "include" });
      if (!response.ok) {
        throw new Error("Sign in to view your architectural dashboard.");
      }
      const payload = (await response.json()) as { data: { analytics: AnalyticsData } };
      setData(payload.data.analytics);
    } catch (caughtError) {
      setError(caughtError instanceof Error ? caughtError.message : "Unable to load analytics.");
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAnalytics();
  }, [loadAnalytics]);

  return (
    <main className="mx-auto max-w-6xl px-6 py-12">
      <nav className="flex items-center justify-between">
        <Link className="text-sm font-semibold tracking-[0.2em] text-sky-700" href="/">
          RATIONALE
        </Link>
        <div className="flex items-center gap-4 text-sm font-semibold text-sky-700">
          <Link href="/projects" className="hover:underline">
            Projects
          </Link>
          <Link href="/decisions" className="hover:underline">
            Decisions
          </Link>
          <span className="text-slate-400">|</span>
          <span className="text-slate-800">Dashboard</span>
        </div>
      </nav>

      <div className="mt-8">
        <h1 className="text-3xl font-bold">Architectural Insights & Analytics</h1>
        <p className="mt-2 text-slate-600">
          High-level metrics, domain category distribution, and lifecycle health across your systems.
        </p>

        {error && <p className="mt-4 rounded bg-red-50 p-3 text-red-700">{error}</p>}

        {isLoading ? (
          <p className="mt-6 text-slate-600">Loading architectural insights…</p>
        ) : !data ? (
          <p className="mt-6 text-slate-600">No analytics data available.</p>
        ) : (
          <div className="mt-8 space-y-8">
            {/* Stat Tiles */}
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
              <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
                <span className="text-xs font-semibold uppercase text-slate-500">Total Projects</span>
                <p className="mt-2 text-2xl font-bold text-slate-900">{data.summary.totalProjects}</p>
              </div>
              <div className="rounded-lg border border-slate-200 bg-white p-4 shadow-sm">
                <span className="text-xs font-semibold uppercase text-slate-500">Total ADRs</span>
                <p className="mt-2 text-2xl font-bold text-slate-900">{data.summary.totalDecisions}</p>
              </div>
              <div className="rounded-lg border border-emerald-200 bg-emerald-50/50 p-4 shadow-sm">
                <span className="text-xs font-semibold uppercase text-emerald-700">Accepted</span>
                <p className="mt-2 text-2xl font-bold text-emerald-800">{data.summary.acceptedDecisions}</p>
              </div>
              <div className="rounded-lg border border-sky-200 bg-sky-50/50 p-4 shadow-sm">
                <span className="text-xs font-semibold uppercase text-sky-700">Proposed</span>
                <p className="mt-2 text-2xl font-bold text-sky-800">{data.summary.proposedDecisions}</p>
              </div>
              <div className="rounded-lg border border-amber-200 bg-amber-50/50 p-4 shadow-sm">
                <span className="text-xs font-semibold uppercase text-amber-700">Deprecated</span>
                <p className="mt-2 text-2xl font-bold text-amber-800">{data.summary.deprecatedDecisions + data.summary.supersededDecisions}</p>
              </div>
              <div className="rounded-lg border border-indigo-200 bg-indigo-50/50 p-4 shadow-sm">
                <span className="text-xs font-semibold uppercase text-indigo-700">AI Analyzed</span>
                <p className="mt-2 text-2xl font-bold text-indigo-800">{data.summary.aiAnalyzedDecisions}</p>
              </div>
            </div>

            {/* Middle Grid: Categories & Status */}
            <div className="grid gap-6 lg:grid-cols-2">
              {/* AI Categories Breakdown */}
              <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
                <div className="flex items-center justify-between">
                  <h2 className="text-lg font-semibold text-slate-900">AI Architectural Domains</h2>
                  <span className="text-xs text-indigo-600 font-medium">✨ Powered by Gemini</span>
                </div>
                <p className="mt-1 text-xs text-slate-500">Distribution of technical choices categorized by domain</p>
                {data.categoryBreakdown.length === 0 ? (
                  <p className="mt-4 text-sm text-slate-500">No AI categories generated yet. Click &quot;Analyze with Gemini&quot; on decisions.</p>
                ) : (
                  <div className="mt-4 space-y-3">
                    {data.categoryBreakdown.map((item) => {
                      const percentage = data.summary.totalDecisions > 0
                        ? Math.round((item.count / data.summary.totalDecisions) * 100)
                        : 0;
                      return (
                        <div key={item.category}>
                          <div className="flex justify-between text-xs font-medium text-slate-700">
                            <span>{item.category}</span>
                            <span>{item.count} ({percentage}%)</span>
                          </div>
                          <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                            <div
                              className="h-full rounded-full bg-indigo-600"
                              style={{ width: `${percentage}%` }}
                            />
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Status Health Breakdown */}
              <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm">
                <h2 className="text-lg font-semibold text-slate-900">Decision Lifecycle Status</h2>
                <p className="mt-1 text-xs text-slate-500">Active consensus vs evolutionary transitions</p>
                <div className="mt-4 space-y-3">
                  {data.statusBreakdown.map((item) => {
                    const percentage = data.summary.totalDecisions > 0
                      ? Math.round((item.count / data.summary.totalDecisions) * 100)
                      : 0;
                    const color =
                      item.status === "Accepted"
                        ? "bg-emerald-600"
                        : item.status === "Proposed"
                        ? "bg-sky-600"
                        : item.status === "Deprecated"
                        ? "bg-amber-600"
                        : "bg-slate-500";
                    return (
                      <div key={item.status}>
                        <div className="flex justify-between text-xs font-medium text-slate-700">
                          <span>{item.status}</span>
                          <span>{item.count} ({percentage}%)</span>
                        </div>
                        <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-slate-100">
                          <div
                            className={`h-full rounded-full ${color}`}
                            style={{ width: `${percentage}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Bottom Grid: Projects, Tags & Recent Activity */}
            <div className="grid gap-6 lg:grid-cols-3">
              {/* Project Health */}
              <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm lg:col-span-1">
                <h2 className="text-lg font-semibold text-slate-900">Projects Overview</h2>
                <p className="mt-1 text-xs text-slate-500">Decision coverage per project</p>
                {data.projectMetrics.length === 0 ? (
                  <p className="mt-4 text-sm text-slate-500">No projects created yet.</p>
                ) : (
                  <div className="mt-4 divide-y divide-slate-100">
                    {data.projectMetrics.map((p) => (
                      <div key={p.projectId} className="py-2.5 flex items-center justify-between">
                        <div>
                          <p className="text-sm font-medium text-slate-800">{p.projectName}</p>
                          <span className="text-xs text-slate-500">{p.acceptedCount} accepted of {p.decisionCount} ADRs</span>
                        </div>
                        <Link
                          href={`/decisions?projectId=${p.projectId}`}
                          className="text-xs font-semibold text-sky-700 hover:underline"
                        >
                          View →
                        </Link>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Top Architecture Tags */}
              <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm lg:col-span-1">
                <h2 className="text-lg font-semibold text-slate-900">Popular Architecture Tags</h2>
                <p className="mt-1 text-xs text-slate-500">Most referenced technical concepts</p>
                {data.topTags.length === 0 ? (
                  <p className="mt-4 text-sm text-slate-500">No tags used yet.</p>
                ) : (
                  <div className="mt-4 flex flex-wrap gap-2">
                    {data.topTags.map((t) => (
                      <span
                        key={t.tag}
                        className="rounded-full border border-sky-200 bg-sky-50 px-2.5 py-1 text-xs font-medium text-sky-800"
                      >
                        #{t.tag} <span className="text-sky-500 font-normal">({t.count})</span>
                      </span>
                    ))}
                  </div>
                )}
              </div>

              {/* Recent Activity Timeline */}
              <div className="rounded-lg border border-slate-200 bg-white p-6 shadow-sm lg:col-span-1">
                <h2 className="text-lg font-semibold text-slate-900">Recent Architecture Activity</h2>
                <p className="mt-1 text-xs text-slate-500">Latest decisions and status shifts</p>
                {data.recentActivity.length === 0 ? (
                  <p className="mt-4 text-sm text-slate-500">No recent activity recorded.</p>
                ) : (
                  <div className="mt-4 space-y-3">
                    {data.recentActivity.map((a, i) => (
                      <div key={`${a.decisionId}-${i}`} className="border-l-2 border-sky-600 pl-3 text-xs">
                        <p className="font-semibold text-slate-800">{a.title}</p>
                        <p className="text-slate-500 mt-0.5">
                          {a.action.replace("_", " ")} · {a.status} · {new Date(a.occurredAt).toLocaleDateString()}
                        </p>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}