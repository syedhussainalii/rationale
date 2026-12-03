import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../decisions/decision.model.js", () => ({
  Decision: {
    find: vi.fn()
  }
}));

vi.mock("../projects/project.model.js", () => ({
  Project: {
    find: vi.fn()
  }
}));

const { Decision } = await import("../decisions/decision.model.js");
const { Project } = await import("../projects/project.model.js");
const { getDashboardAnalytics } = await import("./analytics.service.js");
const ownerId = "507f1f77bcf86cd799439011";

describe("analytics.service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("calculates accurate summary, status, category, tag, and project metrics", async () => {
    const mockProjects = [
      { _id: "507f1f77bcf86cd799439012", name: "Core Engine" }
    ];

    const mockDecisions = [
      {
        _id: "507f1f77bcf86cd799439013",
        project: "507f1f77bcf86cd799439012",
        title: "Use PostgreSQL",
        status: "Accepted",
        tags: ["database", "sql"],
        ai: {
          categories: ["Data Storage"],
          summary: "Adopted PostgreSQL."
        },
        history: [
          { action: "created", status: "Proposed", occurredAt: new Date("2026-01-01") },
          { action: "status_changed", status: "Accepted", occurredAt: new Date("2026-01-02") }
        ],
        createdAt: new Date("2026-01-01"),
        updatedAt: new Date("2026-01-02")
      },
      {
        _id: "507f1f77bcf86cd799439014",
        project: "507f1f77bcf86cd799439012",
        title: "Use Redis Cache",
        status: "Proposed",
        tags: ["cache", "performance"],
        ai: {
          categories: ["Performance"],
          summary: "Proposed Redis caching."
        },
        history: [
          { action: "created", status: "Proposed", occurredAt: new Date("2026-01-03") }
        ],
        createdAt: new Date("2026-01-03"),
        updatedAt: new Date("2026-01-03")
      }
    ];

    const projectSelectMock = vi.fn().mockReturnValue({ lean: vi.fn().mockResolvedValue(mockProjects) });
    vi.mocked(Project.find).mockReturnValue({ select: projectSelectMock } as unknown as ReturnType<typeof Project.find>);

    const decisionSelectMock = vi.fn().mockReturnValue({ lean: vi.fn().mockResolvedValue(mockDecisions) });
    vi.mocked(Decision.find).mockReturnValue({ select: decisionSelectMock } as unknown as ReturnType<typeof Decision.find>);

    const result = await getDashboardAnalytics(ownerId);

    expect(result.summary.totalProjects).toBe(1);
    expect(result.summary.totalDecisions).toBe(2);
    expect(result.summary.acceptedDecisions).toBe(1);
    expect(result.summary.proposedDecisions).toBe(1);
    expect(result.summary.aiAnalyzedDecisions).toBe(2);

    expect(result.categoryBreakdown).toEqual(
      expect.arrayContaining([
        { category: "Data Storage", count: 1 },
        { category: "Performance", count: 1 }
      ])
    );

    expect(result.projectMetrics[0]).toEqual({
      projectId: "507f1f77bcf86cd799439012",
      projectName: "Core Engine",
      decisionCount: 2,
      acceptedCount: 1
    });

    expect(result.recentActivity).toHaveLength(3);
  });
});