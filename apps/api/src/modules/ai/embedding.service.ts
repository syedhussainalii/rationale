import { getGeminiClient } from "./ai.service.js";
import { AppError } from "../../utils/app-error.js";

export const GEMINI_EMBEDDING_MODEL = "gemini-embedding-2";
export const GEMINI_EMBEDDING_DIMENSION = 768;

export interface StoredEmbedding {
  model: string;
  dimension: number;
  values: number[];
}

export async function generateEmbedding(text: string): Promise<number[]> {
  const trimmed = text.trim();
  if (!trimmed) {
    throw new AppError(400, "INVALID_EMBEDDING_INPUT", "Text cannot be empty for embedding generation.");
  }

  const ai = getGeminiClient();

  try {
    const response = await ai.models.embedContent({
      model: GEMINI_EMBEDDING_MODEL,
      contents: trimmed,
      config: {
        outputDimensionality: GEMINI_EMBEDDING_DIMENSION
      }
    });

    const values = response.embeddings?.[0]?.values;
    if (!values || !Array.isArray(values) || values.length === 0) {
      throw new Error("No embedding vector values returned from Gemini.");
    }

    if (values.length !== GEMINI_EMBEDDING_DIMENSION) {
      throw new Error(
        `Embedding dimension mismatch: expected ${GEMINI_EMBEDDING_DIMENSION}, got ${values.length}`
      );
    }

    return values;
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError(
      502,
      "AI_EMBEDDING_FAILED",
      `Gemini embedding generation failed: ${error instanceof Error ? error.message : "Unknown error"}`
    );
  }
}

export async function createStoredEmbedding(text: string): Promise<StoredEmbedding> {
  const values = await generateEmbedding(text);
  return {
    model: GEMINI_EMBEDDING_MODEL,
    dimension: GEMINI_EMBEDDING_DIMENSION,
    values
  };
}

export function cosineSimilarity(vecA: number[], vecB: number[]): number {
  if (vecA.length !== vecB.length || vecA.length === 0) {
    return 0;
  }

  let dotProduct = 0;
  let normA = 0;
  let normB = 0;

  for (let i = 0; i < vecA.length; i++) {
    const a = vecA[i];
    const b = vecB[i];
    dotProduct += a * b;
    normA += a * a;
    normB += b * b;
  }

  if (normA === 0 || normB === 0) {
    return 0;
  }

  return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB));
}