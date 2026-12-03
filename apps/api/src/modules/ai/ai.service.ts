import { GoogleGenAI } from "@google/genai";
import { env } from "../../config/env.js";
import { AppError } from "../../utils/app-error.js";
import type { DecisionAnalysisResult, DecisionContentInput } from "./ai.types.js";

export const GEMINI_TEXT_MODEL = "gemini-3.5-flash-lite";

export function getGeminiClient(): GoogleGenAI {
  if (!env.GEMINI_API_KEY) {
    throw new AppError(503, "AI_SERVICE_UNAVAILABLE", "Gemini API key is not configured.");
  }
  return new GoogleGenAI({ apiKey: env.GEMINI_API_KEY });
}

export async function analyzeDecisionWithGemini(input: DecisionContentInput): Promise<DecisionAnalysisResult> {
  const ai = getGeminiClient();

  const prompt = `You are an expert software architect analyzing an Architecture Decision Record (ADR).
Analyze the following decision record and output a JSON object with:
1. "categories": An array of 1 to 4 architectural category strings (e.g. "Database", "Security", "Infrastructure", "API Design", "Performance", "State Management").
2. "tags": An array of 3 to 8 concise technical keyword tags (lowercase, concise).
3. "summary": A concise, clear 1 to 3 sentence executive summary of the decision, its core problem, and reasoning.

Title: ${input.title}
Context: ${input.context}
Decision: ${input.decision}
Rationale: ${input.rationale}
Consequences: ${input.consequences}
Existing tags: ${(input.tags ?? []).join(", ") || "none"}

Respond ONLY with valid JSON matching:
{
  "categories": ["category1", "category2"],
  "tags": ["tag1", "tag2"],
  "summary": "Concise architectural summary."
}`;

  try {
    const response = await ai.models.generateContent({
      model: GEMINI_TEXT_MODEL,
      contents: prompt,
      config: {
        responseMimeType: "application/json"
      }
    });

    const text = response.text?.trim() ?? "{}";
    let parsed: Record<string, unknown>;
    try {
      parsed = JSON.parse(text);
    } catch {
      throw new AppError(502, "AI_ANALYSIS_FAILED", "Gemini returned a malformed non-JSON response.");
    }

    return {
      categories: Array.isArray(parsed.categories) ? parsed.categories.map(String).filter(Boolean) : [],
      tags: Array.isArray(parsed.tags) ? parsed.tags.map(String).filter(Boolean) : [],
      summary: typeof parsed.summary === "string" ? parsed.summary.trim() : ""
    };
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError(502, "AI_ANALYSIS_FAILED", `Gemini analysis failed: ${error instanceof Error ? error.message : "Unknown error"}`);
  }
}