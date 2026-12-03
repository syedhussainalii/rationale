import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("./embedding.service.js", () => {
  return {
    GEMINI_EMBEDDING_MODEL: "gemini-embedding-2",
    GEMINI_EMBEDDING_DIMENSION: 768,
    generateEmbedding: vi.fn(),
    createStoredEmbedding: vi.fn(),
    cosineSimilarity: vi.fn()
  };
});

vi.mock("../decisions/decision.model.js", () => {
  return {
    Decision: {
      find: vi.fn()
    }
  };
});

vi.mock("../projects/project.model.js", () => {
  return {
    Project: {
      exists: vi.fn()
    }
  };
});

const { generateEmbedding, createStoredEmbedding, cosineSimilarity } = await import("./embedding.service.js");
const { Decision } = await import("../decisions/decision.model.js");
const { Project } = await import("../projects/project.model.js");
const { searchDecisionsBySemantics } = await import("./retrieval.service.js");

describe("retrieval.service", () => {
  const ownerA = "507f1f77bcf86cd799439011";
  const ownerB = "507f1f77bcf86cd799439022";
  const projectId = "507f1f77bcf86cd799439012";

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("enforces strict owner isolation: queries only decisions belonging to the authenticated owner", async () => {
    vi.mocked(generateEmbedding).mockResolvedValue(new Array(768).fill(0.1));
    const selectMock = vi.fn().mockResolvedValue([]);
    vi.mocked(Decision.find).mockReturnValue({ select: selectMock } as unknown as ReturnType<typeof Decision.find>);

    await searchDecisionsBySemantics(ownerA, "relational database");

    expect(Decision.find).toHaveBeenCalledWith({ owner: ownerA });
    expect(Decision.find).not.toHaveBeenCalledWith(expect.objectContaining({ owner: ownerB }));
  });

  it("regenerates embedding if stored embedding has incompatible model or dimension", async () => {
    const queryVec = new Array(768).fill(0.1);
    const validVec = new Array(768).fill(0.2);

    vi.mocked(generateEmbedding).mockResolvedValue(queryVec);
    vi.mocked(createStoredEmbedding).mockResolvedValue({
      model: "gemini-embedding-2",
      dimension: 768,
      values: validVec
    });
    vi.mocked(cosineSimilarity).mockReturnValue(0.92);

    const staleDoc = {
      _id: "507f1f77bcf86cd799439013",
      project: projectId,
      owner: ownerA,
      title: "Use PostgreSQL",
      context: "Context",
      decision: "Decision",
      rationale: "Rationale",
      consequences: "Consequences",
      tags: ["sql"],
      status: "Accepted",
      history: [],
      // Outdated embedding from previous model/dimension
      embedding: {
        model: "text-embedding-004",
        dimension: 768,
        values: [0.1, 0.2]
      },
      save: vi.fn().mockResolvedValue(true),
      createdAt: new Date(),
      updatedAt: new Date()
    };

    const selectMock = vi.fn().mockResolvedValue([staleDoc]);
    vi.mocked(Decision.find).mockReturnValue({ select: selectMock } as unknown as ReturnType<typeof Decision.find>);

    const results = await searchDecisionsBySemantics(ownerA, "database query");

    expect(createStoredEmbedding).toHaveBeenCalled();
    expect(staleDoc.save).toHaveBeenCalled();
    expect(results).toHaveLength(1);
    expect(results[0].similarity).toBe(0.92);
  });

  it("throws 404 if requested projectId does not belong to the user", async () => {
    vi.mocked(Project.exists).mockResolvedValue(null);

    await expect(searchDecisionsBySemantics(ownerA, "database query", projectId)).rejects.toMatchObject({
      statusCode: 404,
      code: "PROJECT_NOT_FOUND"
    });
  });
});