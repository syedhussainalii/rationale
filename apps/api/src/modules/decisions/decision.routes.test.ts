import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../middleware/authenticate.js", () => ({
  authenticate: (request: { auth?: { userId: string; email: string } }, _response: unknown, next: () => void) => {
    request.auth = { userId: "507f1f77bcf86cd799439011", email: "ada@example.com" };
    next();
  }
}));
vi.mock("./decision.service.js", () => ({
  analyzeDecision: vi.fn(),
  checkDecisionContradictions: vi.fn(),
  createDecision: vi.fn(),
  deleteDecision: vi.fn(),
  getDecision: vi.fn(),
  listDecisions: vi.fn(),
  updateDecision: vi.fn()
}));
vi.mock("../ai/retrieval.service.js", () => ({
  searchDecisionsBySemantics: vi.fn()
}));

const { app } = await import("../../app.js");
const {
  analyzeDecision,
  checkDecisionContradictions,
  createDecision,
  deleteDecision,
  getDecision,
  listDecisions,
  updateDecision
} = await import("./decision.service.js");
const { searchDecisionsBySemantics } = await import("../ai/retrieval.service.js");
const ownerId = "507f1f77bcf86cd799439011";
const projectId = "507f1f77bcf86cd799439012";
const decisionId = "507f1f77bcf86cd799439013";
const decision = {
  id: decisionId, projectId, ownerId, title: "Use PostgreSQL", context: "We need relational integrity.", decision: "Use PostgreSQL.", rationale: "It supports transactions.", consequences: "We need schema migrations.", tags: ["database"], status: "Accepted" as const,
  history: [{ action: "created" as const, occurredAt: new Date("2026-01-01"), status: "Accepted" as const }], createdAt: new Date("2026-01-01"), updatedAt: new Date("2026-01-01")
};

describe("decision routes", () => {
  beforeEach(() => vi.clearAllMocks());

  it("creates an owned decision with valid ADR fields", async () => {
    vi.mocked(createDecision).mockResolvedValue(decision);
    const response = await request(app).post("/api/v1/decisions").send({
      projectId, title: decision.title, context: decision.context, decision: decision.decision, rationale: decision.rationale, consequences: decision.consequences, tags: decision.tags, status: decision.status
    });
    expect(response.status).toBe(201);
    expect(createDecision).toHaveBeenCalledWith(ownerId, expect.objectContaining({ projectId, title: decision.title }));
  });

  it("filters decisions using validated query parameters", async () => {
    vi.mocked(listDecisions).mockResolvedValue([decision]);
    const response = await request(app).get(`/api/v1/decisions?projectId=${projectId}&status=Accepted&tag=database&search=postgres`);
    expect(response.status).toBe(200);
    expect(listDecisions).toHaveBeenCalledWith(ownerId, { projectId, status: "Accepted", tag: "database", search: "postgres" });
  });

  it("fetches an owned decision by ID", async () => {
    vi.mocked(getDecision).mockResolvedValue(decision);
    const response = await request(app).get(`/api/v1/decisions/${decisionId}`);
    expect(response.status).toBe(200);
    expect(response.body.data.decision).toEqual(expect.objectContaining({ id: decisionId, title: decision.title }));
    expect(getDecision).toHaveBeenCalledWith(ownerId, decisionId);
  });

  it("updates and deletes an owned decision", async () => {
    vi.mocked(updateDecision).mockResolvedValue({ ...decision, status: "Deprecated" });
    const updateResponse = await request(app).patch(`/api/v1/decisions/${decisionId}`).send({ status: "Deprecated" });
    const deleteResponse = await request(app).delete(`/api/v1/decisions/${decisionId}`);
    expect(updateResponse.status).toBe(200);
    expect(updateDecision).toHaveBeenCalledWith(ownerId, decisionId, { status: "Deprecated" });
    expect(deleteResponse.status).toBe(204);
    expect(deleteDecision).toHaveBeenCalledWith(ownerId, decisionId);
  });

  it("analyzes an owned decision with Gemini", async () => {
    const analyzed = {
      ...decision,
      ai: {
        categories: ["Database"],
        tags: ["postgres", "sql"],
        summary: "Use PostgreSQL for relational integrity."
      }
    };
    vi.mocked(analyzeDecision).mockResolvedValue(analyzed);
    const response = await request(app).post(`/api/v1/decisions/${decisionId}/analyze`);
    expect(response.status).toBe(200);
    expect(response.body.data.decision.ai).toEqual({
      categories: ["Database"],
      tags: ["postgres", "sql"],
      summary: "Use PostgreSQL for relational integrity."
    });
    expect(analyzeDecision).toHaveBeenCalledWith(ownerId, decisionId);
  });

  it("searches decisions semantically using vector embeddings", async () => {
    vi.mocked(searchDecisionsBySemantics).mockResolvedValue([{ decision, similarity: 0.94 }]);
    const response = await request(app).get(`/api/v1/decisions/search/semantic?q=relational+database&projectId=${projectId}`);
    expect(response.status).toBe(200);
    expect(response.body.data.results).toHaveLength(1);
    expect(response.body.data.results[0].similarity).toBe(0.94);
    expect(response.body.data.results[0].decision.id).toBe(decisionId);
    expect(searchDecisionsBySemantics).toHaveBeenCalledWith(ownerId, "relational database", projectId);
  });

  it("checks architectural contradictions for an owned decision", async () => {
    const contradictions = {
      hasContradictions: true,
      conflicts: [
        {
          conflictingDecisionId: "other-id",
          conflictingDecisionTitle: "Use DynamoDB",
          severity: "high" as const,
          explanation: "Incompatible data model.",
          recommendation: "Standardize on PostgreSQL."
        }
      ]
    };
    vi.mocked(checkDecisionContradictions).mockResolvedValue(contradictions);
    const response = await request(app).post(`/api/v1/decisions/${decisionId}/contradictions`);
    expect(response.status).toBe(200);
    expect(response.body.data.contradictions).toEqual(contradictions);
    expect(checkDecisionContradictions).toHaveBeenCalledWith(ownerId, decisionId);
  });
});
