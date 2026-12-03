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

describe("ai.service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("throws 503 when GEMINI_API_KEY is not configured", async () => {
    const { env } = await import("../../config/env.js");
    const originalKey = env.GEMINI_API_KEY;
    (env as { GEMINI_API_KEY?: string }).GEMINI_API_KEY = undefined;

    const { analyzeDecisionWithGemini } = await import("./ai.service.js");

    await expect(
      analyzeDecisionWithGemini({
        title: "Test",
        context: "Context",
        decision: "Decision",
        rationale: "Rationale",
        consequences: "Consequences"
      })
    ).rejects.toMatchObject({
      statusCode: 503,
      code: "AI_SERVICE_UNAVAILABLE"
    });

    (env as { GEMINI_API_KEY?: string }).GEMINI_API_KEY = originalKey;
  });

  it("successfully parses categories, tags, and summary from Gemini response", async () => {
    const { env } = await import("../../config/env.js");
    (env as { GEMINI_API_KEY?: string }).GEMINI_API_KEY = "test-api-key";

    mockGenerateContent.mockResolvedValue({
      text: JSON.stringify({
        categories: ["Database", "Architecture Pattern"],
        tags: ["postgresql", "relational", "acid"],
        summary: "We selected PostgreSQL for ACID compliance and transaction reliability."
      })
    });

    const { analyzeDecisionWithGemini } = await import("./ai.service.js");

    const result = await analyzeDecisionWithGemini({
      title: "Use PostgreSQL",
      context: "Need transactional guarantees.",
      decision: "Adopt PostgreSQL.",
      rationale: "Mature ecosystem.",
      consequences: "Requires DB migrations."
    });

    expect(result.categories).toEqual(["Database", "Architecture Pattern"]);
    expect(result.tags).toEqual(["postgresql", "relational", "acid"]);
    expect(result.summary).toBe("We selected PostgreSQL for ACID compliance and transaction reliability.");
    expect(mockGenerateContent).toHaveBeenCalledWith(
      expect.objectContaining({
        model: "gemini-3.5-flash-lite"
      })
    );
  });

  it("handles malformed non-JSON response from Gemini safely", async () => {
    const { env } = await import("../../config/env.js");
    (env as { GEMINI_API_KEY?: string }).GEMINI_API_KEY = "test-api-key";

    mockGenerateContent.mockResolvedValue({
      text: "NOT_VALID_JSON"
    });

    const { analyzeDecisionWithGemini } = await import("./ai.service.js");

    await expect(
      analyzeDecisionWithGemini({
        title: "Use PostgreSQL",
        context: "Context",
        decision: "Decision",
        rationale: "Rationale",
        consequences: "Consequences"
      })
    ).rejects.toMatchObject({
      statusCode: 502,
      code: "AI_ANALYSIS_FAILED",
      message: expect.stringContaining("malformed non-JSON")
    });
  });

  it("throws 502 when Gemini API fails", async () => {
    const { env } = await import("../../config/env.js");
    (env as { GEMINI_API_KEY?: string }).GEMINI_API_KEY = "test-api-key";

    mockGenerateContent.mockRejectedValue(new Error("API quota exceeded"));

    const { analyzeDecisionWithGemini } = await import("./ai.service.js");

    await expect(
      analyzeDecisionWithGemini({
        title: "Use PostgreSQL",
        context: "Need transactional guarantees.",
        decision: "Adopt PostgreSQL.",
        rationale: "Mature ecosystem.",
        consequences: "Requires DB migrations."
      })
    ).rejects.toMatchObject({
      statusCode: 502,
      code: "AI_ANALYSIS_FAILED"
    });
  });
});