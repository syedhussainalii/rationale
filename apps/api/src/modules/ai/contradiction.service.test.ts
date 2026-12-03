import { beforeEach, describe, expect, it, vi } from "vitest";

const mockGenerateContent = vi.fn();

vi.mock("@google/genai", () => {
  return {
    GoogleGenAI: class {
      models = {
        generateContent: mockGenerateContent
      };
    }
  };
});

describe("contradiction.service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("returns no contradictions when there are no siblings", async () => {
    const { analyzeContradictionsWithGemini } = await import("./contradiction.service.js");
    const result = await analyzeContradictionsWithGemini(
      {
        id: "d1",
        title: "Use PostgreSQL",
        context: "Context",
        decision: "Decision",
        rationale: "Rationale",
        consequences: "Consequences",
        status: "Accepted"
      },
      []
    );

    expect(result).toEqual({ hasContradictions: false, conflicts: [] });
  });

  it("detects architectural conflicts between decisions", async () => {
    const { env } = await import("../../config/env.js");
    (env as { GEMINI_API_KEY?: string }).GEMINI_API_KEY = "test-api-key";

    mockGenerateContent.mockResolvedValue({
      text: JSON.stringify({
        hasContradictions: true,
        conflicts: [
          {
            conflictingDecisionId: "d2",
            conflictingDecisionTitle: "Use MongoDB as sole database",
            severity: "high",
            explanation: "Decision 1 specifies PostgreSQL for ACID relational integrity, while Decision 2 mandates MongoDB without relational transactions.",
            recommendation: "Clarify whether a polyglot persistence model is used or consolidate on a single database standard."
          }
        ]
      })
    });

    const { analyzeContradictionsWithGemini } = await import("./contradiction.service.js");
    const result = await analyzeContradictionsWithGemini(
      {
        id: "d1",
        title: "Use PostgreSQL",
        context: "Need ACID transactions",
        decision: "Adopt PostgreSQL",
        rationale: "Data integrity",
        consequences: "Schema migrations",
        status: "Accepted"
      },
      [
        {
          id: "d2",
          title: "Use MongoDB as sole database",
          context: "Need document storage",
          decision: "Adopt MongoDB",
          rationale: "Dynamic schema",
          consequences: "No relational guarantees",
          status: "Accepted"
        }
      ]
    );

    expect(result.hasContradictions).toBe(true);
    expect(result.conflicts).toHaveLength(1);
    expect(result.conflicts[0].conflictingDecisionId).toBe("d2");
    expect(result.conflicts[0].severity).toBe("high");
    expect(mockGenerateContent).toHaveBeenCalledWith(
      expect.objectContaining({
        model: "gemini-3.5-flash-lite"
      })
    );
  });

  it("handles malformed non-JSON Gemini response safely", async () => {
    const { env } = await import("../../config/env.js");
    (env as { GEMINI_API_KEY?: string }).GEMINI_API_KEY = "test-api-key";

    mockGenerateContent.mockResolvedValue({
      text: "NOT_VALID_JSON"
    });

    const { analyzeContradictionsWithGemini } = await import("./contradiction.service.js");
    await expect(
      analyzeContradictionsWithGemini(
        {
          id: "d1",
          title: "Use PostgreSQL",
          context: "Context",
          decision: "Decision",
          rationale: "Rationale",
          consequences: "Consequences",
          status: "Accepted"
        },
        [
          {
            id: "d2",
            title: "Use Redis",
            context: "Context",
            decision: "Decision",
            rationale: "Rationale",
            consequences: "Consequences",
            status: "Accepted"
          }
        ]
      )
    ).rejects.toMatchObject({
      statusCode: 502,
      code: "CONTRADICTION_ANALYSIS_FAILED",
      message: expect.stringContaining("malformed non-JSON")
    });
  });
});