import { Decision, type DecisionDocument } from "../decisions/decision.model.js";
import { Project } from "../projects/project.model.js";
import { AppError } from "../../utils/app-error.js";
import type { DecisionResponse } from "../decisions/decision.types.js";
import {
  cosineSimilarity,
  createStoredEmbedding,
  generateEmbedding,
  GEMINI_EMBEDDING_DIMENSION,
  GEMINI_EMBEDDING_MODEL
} from "./embedding.service.js";

function toDecisionResponse(decision: DecisionDocument): DecisionResponse {
  return {
    id: decision._id.toString(),
    projectId: decision.project.toString(),
    ownerId: decision.owner.toString(),
    title: decision.title,
    context: decision.context,
    decision: decision.decision,
    rationale: decision.rationale,
    consequences: decision.consequences,
    tags: decision.tags,
    status: decision.status,
    history: decision.history,
    ai: decision.ai && (decision.ai.summary || (decision.ai.categories && decision.ai.categories.length > 0)) ? {
      categories: decision.ai.categories ?? [],
      tags: decision.ai.tags ?? [],
      summary: decision.ai.summary ?? ""
    } : undefined,
    createdAt: decision.createdAt,
    updatedAt: decision.updatedAt
  };
}

export interface SemanticSearchResult {
  decision: DecisionResponse;
  similarity: number;
}

export async function searchDecisionsBySemantics(
  ownerId: string,
  queryText: string,
  projectId?: string
): Promise<SemanticSearchResult[]> {
  const query = queryText.trim();
  if (!query) {
    throw new AppError(400, "INVALID_QUERY", "Search query is required.");
  }

  if (projectId) {
    const project = await Project.exists({ _id: projectId, owner: ownerId });
    if (!project) throw new AppError(404, "PROJECT_NOT_FOUND", "Project not found.");
  }

  // Generate vector embedding using gemini-embedding-2 (dimension 768)
  const queryEmbedding = await generateEmbedding(query);

  const filter: Record<string, unknown> = { owner: ownerId };
  if (projectId) filter.project = projectId;

  // Retrieve decisions owned by user, including the embedding subdocument
  const decisions = await Decision.find(filter).select("+embedding");

  const results: SemanticSearchResult[] = [];

  for (const decision of decisions) {
    const isCompatible =
      decision.embedding &&
      decision.embedding.model === GEMINI_EMBEDDING_MODEL &&
      decision.embedding.dimension === GEMINI_EMBEDDING_DIMENSION &&
      Array.isArray(decision.embedding.values) &&
      decision.embedding.values.length === GEMINI_EMBEDDING_DIMENSION;

    if (!isCompatible) {
      try {
        const textToEmbed = `Title: ${decision.title}\nContext: ${decision.context}\nDecision: ${decision.decision}\nRationale: ${decision.rationale}\nConsequences: ${decision.consequences}`;
        decision.embedding = await createStoredEmbedding(textToEmbed);
        await decision.save();
      } catch {
        // If embedding generation fails for this document, skip similarity scoring for it
        continue;
      }
    }

    if (decision.embedding?.values) {
      const similarity = cosineSimilarity(queryEmbedding, decision.embedding.values);
      results.push({
        decision: toDecisionResponse(decision),
        similarity: Number(similarity.toFixed(4))
      });
    }
  }

  results.sort((a, b) => b.similarity - a.similarity);
  return results.slice(0, 20);
}