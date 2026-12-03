import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../middleware/authenticate.js", () => ({
  authenticate: (request: { auth?: { userId: string; email: string } }, _response: unknown, next: () => void) => {
    request.auth = { userId: "507f1f77bcf86cd799439011", email: "ada@example.com" };
    next();
  }
}));

vi.mock("./analytics.service.js", () => ({
  getDashboardAnalytics: vi.fn()
}));

const { app } = await import("../../app.js");
const { getDashboardAnalytics } = await import("./analytics.service.js");
const ownerId = "507f1f77bcf86cd799439011";

describe("analytics routes", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns dashboard metrics and distributions for the authenticated owner", async () => {
    const mockAnalytics = {
      summary: {
        totalProjects: 2,
        totalDecisions: 5,
        acceptedDecisions: 3,
        proposedDecisions: 1,
        deprecatedDecisions: 1,
        supersededDecisions: 0,
        aiAnalyzedDecisions: 4
      },
      statusBreakdown: [
        { status: "Accepted", count: 3 },
        { status: "Proposed", count: 1 },
        { status: "Deprecated", count: 1 },
        { status: "Superseded", count: 0 }
      ],
      categoryBreakdown: [
        { category: "Database", count: 3 },
        { category: "Security", count: 1 }
      ],
      topTags: [
        { tag: "sql", count: 3 },
        { tag: "auth", count: 1 }
      ],
      projectMetrics: [
        { projectId: "p1", projectName: "Platform API", decisionCount: 3, acceptedCount: 2 },
        { projectId: "p2", projectName: "Web App", decisionCount: 2, acceptedCount: 1 }
      ],
      recentActivity: [
        {
          decisionId: "d1",
          title: "Use PostgreSQL",
          status: "Accepted",
          action: "status_changed",
          occurredAt: new Date("2026-01-01")
        }
      ]
    };

    vi.mocked(getDashboardAnalytics).mockResolvedValue(mockAnalytics);

    const response = await request(app).get("/api/v1/analytics");
    expect(response.status).toBe(200);
    expect(response.body.success).toBe(true);
    expect(response.body.data.analytics.summary.totalDecisions).toBe(5);
    expect(getDashboardAnalytics).toHaveBeenCalledWith(ownerId);
  });
});