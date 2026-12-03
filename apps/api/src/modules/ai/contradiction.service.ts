import { GEMINI_TEXT_MODEL, getGeminiClient } from "./ai.service.js";
import { AppError } from "../../utils/app-error.js";

export interface ContradictionConflict {
  conflictingDecisionId: string;
  conflictingDecisionTitle: string;
  severity: "low" | "medium" | "high";
  explanation: string;
  recommendation: string;
}

export interface ContradictionResult {
  hasContradictions: boolean;
  conflicts: ContradictionConflict[];
}

export interface DecisionSummaryForContradiction {
  id: string;
  title: string;
  context: string;
  decision: string;
  rationale: string;
  consequences: string;
  status: string;
}

export async function analyzeContradictionsWithGemini(
  target: DecisionSummaryForContradiction,
  siblings: DecisionSummaryForContradiction[]
): Promise<ContradictionResult> {
  if (siblings.length === 0) {
    return { hasContradictions: false, conflicts: [] };
  }

  const ai = getGeminiClient();

  const siblingsFormatted = siblings
    .map(
      (s, index) => `
[Decision ${index + 1}]
ID: ${s.id}
Title: ${s.title}
Status: ${s.status}
Context: ${s.context}
Decision: ${s.decision}
Rationale: ${s.rationale}
Consequences: ${s.consequences}
`
    )
    .join("\n---\n");

  const prompt = `You are an expert principal software architect conducting an advisory review on Architecture Decision Records (ADRs).
Your goal is to detect any genuine architectural contradictions, mutually exclusive designs, or architectural regressions between the "Target Decision" and the "Existing Decisions in Project".

CRITICAL ARCHITECTURAL REVIEW RULES:
1. Contradiction detection is strictly advisory to help engineers spot conflicting architectures.
2. NEVER describe the use or mention of the same technology alone as a contradiction.
3. Account for different context: complementary choices (e.g., Redis for session caching alongside PostgreSQL for transactional records) are NOT contradictory.
4. Account for decision status: if an earlier decision is "Deprecated" or "Superseded", or if the target decision explicitly supersedes an existing choice, this is a normal architecture lifecycle transition, NOT an unintended contradiction.
5. Only flag genuine, unresolved contradictions where two active decisions mandate conflicting, incompatible solutions for the same domain or problem.

Examples of genuine contradictions:
- Target decision mandates MongoDB as the single database for user billing with eventual consistency, while an active sibling decision in the same system requires strict relational ACID foreign keys with PostgreSQL for billing.
- Conflicting authentication schemes (e.g. stateful session cookies vs stateless bearer JWTs with incompatible headers) mandated for the same endpoints.

Target Decision:
ID: ${target.id}
Title: ${target.title}
Status: ${target.status}
Context: ${target.context}
Decision: ${target.decision}
Rationale: ${target.rationale}
Consequences: ${target.consequences}

Existing Decisions in Project:
${siblingsFormatted}

Respond ONLY with a valid JSON object matching this schema:
{
  "hasContradictions": boolean,
  "conflicts": [
    {
      "conflictingDecisionId": "string (the exact ID of the conflicting existing decision)",
      "conflictingDecisionTitle": "string",
      "severity": "low" | "medium" | "high",
      "explanation": "Clear explanation of why these decisions contradict each other.",
      "recommendation": "Actionable suggestion to resolve or align the architectural conflict."
    }
  ]
}

If no genuine technical contradictions exist, respond with:
{
  "hasContradictions": false,
  "conflicts": []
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
      throw new AppError(502, "CONTRADICTION_ANALYSIS_FAILED", "Gemini returned a malformed non-JSON response.");
    }

    const conflicts: ContradictionConflict[] = Array.isArray(parsed.conflicts)
      ? parsed.conflicts.map((c: Record<string, unknown>) => ({
          conflictingDecisionId: String(c.conflictingDecisionId ?? ""),
          conflictingDecisionTitle: String(c.conflictingDecisionTitle ?? ""),
          severity: ["low", "medium", "high"].includes(String(c.severity))
            ? (String(c.severity) as "low" | "medium" | "high")
            : "medium",
          explanation: String(c.explanation ?? ""),
          recommendation: String(c.recommendation ?? "")
        }))
      : [];

    return {
      hasContradictions: Boolean(parsed.hasContradictions && conflicts.length > 0),
      conflicts
    };
  } catch (error) {
    if (error instanceof AppError) throw error;
    throw new AppError(
      502,
      "CONTRADICTION_ANALYSIS_FAILED",
      `Gemini contradiction analysis failed: ${error instanceof Error ? error.message : "Unknown error"}`
    );
  }
}