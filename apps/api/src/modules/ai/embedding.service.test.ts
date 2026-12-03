import { beforeEach, describe, expect, it, vi } from "vitest";
import { cosineSimilarity } from "./embedding.service.js";

const mockEmbedContent = vi.fn();

vi.mock("@google/genai", () => {
  return {
    GoogleGenAI: class {
      models = {
        embedContent: mockEmbedContent
      };
    }
  };
});

describe("embedding.service", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  describe("cosineSimilarity", () => {
    it("returns 1 for identical vectors", () => {
      const vec = [1, 2, 3];
      expect(cosineSimilarity(vec, vec)).toBeCloseTo(1);
    });

    it("returns 0 for orthogonal vectors", () => {
      expect(cosineSimilarity([1, 0], [0, 1])).toBeCloseTo(0);
    });

    it("returns 0 for mismatched length or empty vectors", () => {
      expect(cosineSimilarity([1, 2], [1, 2, 3])).toBe(0);
      expect(cosineSimilarity([], [])).toBe(0);
    });
  });

  describe("generateEmbedding", () => {
    it("throws 400 for empty text", async () => {
      const { generateEmbedding } = await import("./embedding.service.js");
      await expect(generateEmbedding("   ")).rejects.toMatchObject({
        statusCode: 400,
        code: "INVALID_EMBEDDING_INPUT"
      });
    });

    it("throws 503 when GEMINI_API_KEY is missing", async () => {
      const { env } = await import("../../config/env.js");
      const originalKey = env.GEMINI_API_KEY;
      (env as { GEMINI_API_KEY?: string }).GEMINI_API_KEY = undefined;

      const { generateEmbedding } = await import("./embedding.service.js");

      await expect(generateEmbedding("PostgreSQL")).rejects.toMatchObject({
        statusCode: 503,
        code: "AI_SERVICE_UNAVAILABLE"
      });

      (env as { GEMINI_API_KEY?: string }).GEMINI_API_KEY = originalKey;
    });

    it("returns vector values from Gemini embedding response with gemini-embedding-2 and dimension 768", async () => {
      const { env } = await import("../../config/env.js");
      (env as { GEMINI_API_KEY?: string }).GEMINI_API_KEY = "test-api-key";

      const mockVector768 = new Array(768).fill(0.05);
      mockEmbedContent.mockResolvedValue({
        embeddings: [{ values: mockVector768 }]
      });

      const { generateEmbedding, createStoredEmbedding } = await import("./embedding.service.js");
      const result = await generateEmbedding("Use PostgreSQL");
      expect(result).toHaveLength(768);
      expect(mockEmbedContent).toHaveBeenCalledWith({
        model: "gemini-embedding-2",
        contents: "Use PostgreSQL",
        config: {
          outputDimensionality: 768
        }
      });

      const payload = await createStoredEmbedding("Use PostgreSQL");
      expect(payload).toEqual({
        model: "gemini-embedding-2",
        dimension: 768,
        values: mockVector768
      });
    });

    it("throws 502 when returned vector has inconsistent dimension", async () => {
      const { env } = await import("../../config/env.js");
      (env as { GEMINI_API_KEY?: string }).GEMINI_API_KEY = "test-api-key";

      mockEmbedContent.mockResolvedValue({
        embeddings: [{ values: [0.1, 0.2] }] // Only 2 values instead of 768
      });

      const { generateEmbedding } = await import("./embedding.service.js");
      await expect(generateEmbedding("Use PostgreSQL")).rejects.toMatchObject({
        statusCode: 502,
        code: "AI_EMBEDDING_FAILED",
        message: expect.stringContaining("dimension mismatch")
      });
    });
  });
});