import { Project } from "../projects/project.model.js";
import { AppError } from "../../utils/app-error.js";
import { analyzeDecisionWithGemini } from "../ai/ai.service.js";
import {
  analyzeContradictionsWithGemini,
  type ContradictionResult,
  type DecisionSummaryForContradiction
} from "../ai/contradiction.service.js";
import { Decision, type DecisionDocument } from "./decision.model.js";
import type { DecisionResponse } from "./decision.types.js";
import type { CreateDecisionInput, DecisionQuery, UpdateDecisionInput } from "./decision.validation.js";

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

async function assertOwnedProject(ownerId: string, projectId: string): Promise<void> {
  const project = await Project.exists({ _id: projectId, owner: ownerId });
  if (!project) throw new AppError(404, "PROJECT_NOT_FOUND", "Project not found.");
}

export async function createDecision(ownerId: string, input: CreateDecisionInput): Promise<DecisionResponse> {
  await assertOwnedProject(ownerId, input.projectId);
  const { projectId, ...fields } = input;
  const decision = await Decision.create({
    ...fields,
    project: projectId,
    owner: ownerId,
    history: [{ action: "created", occurredAt: new Date(), status: input.status }]
  });
  return toDecisionResponse(decision);
}

export async function listDecisions(ownerId: string, query: DecisionQuery): Promise<DecisionResponse[]> {
  if (query.projectId) await assertOwnedProject(ownerId, query.projectId);
  const filter: Record<string, unknown> = { owner: ownerId };
  if (query.projectId) filter.project = query.projectId;
  if (query.status) filter.status = query.status;
  if (query.tag) filter.tags = query.tag;
  if (query.search) filter.$text = { $search: query.search };

  const decisions = await Decision.find(filter).sort(query.search ? { score: { $meta: "textScore" }, updatedAt: -1 } : { updatedAt: -1 });
  return decisions.map(toDecisionResponse);
}

export async function getDecision(ownerId: string, decisionId: string): Promise<DecisionResponse> {
  const decision = await Decision.findOne({ _id: decisionId, owner: ownerId });
  if (!decision) throw new AppError(404, "DECISION_NOT_FOUND", "Decision not found.");
  return toDecisionResponse(decision);
}

export async function updateDecision(ownerId: string, decisionId: string, input: UpdateDecisionInput): Promise<DecisionResponse> {
  const existing = await Decision.findOne({ _id: decisionId, owner: ownerId });
  if (!existing) throw new AppError(404, "DECISION_NOT_FOUND", "Decision not found.");

  const action = input.status && input.status !== existing.status ? "status_changed" : "updated";
  const status = input.status ?? existing.status;
  Object.assign(existing, input);
  existing.history.push({ action, occurredAt: new Date(), status });
  await existing.save();
  return toDecisionResponse(existing);
}

export async function deleteDecision(ownerId: string, decisionId: string): Promise<void> {
  const decision = await Decision.findOneAndDelete({ _id: decisionId, owner: ownerId });
  if (!decision) throw new AppError(404, "DECISION_NOT_FOUND", "Decision not found.");
}

export async function analyzeDecision(ownerId: string, decisionId: string): Promise<DecisionResponse> {
  const decision = await Decision.findOne({ _id: decisionId, owner: ownerId });
  if (!decision) throw new AppError(404, "DECISION_NOT_FOUND", "Decision not found.");

  const analysis = await analyzeDecisionWithGemini({
    title: decision.title,
    context: decision.context,
    decision: decision.decision,
    rationale: decision.rationale,
    consequences: decision.consequences,
    tags: decision.tags
  });

  decision.ai = {
    categories: analysis.categories,
    tags: analysis.tags,
    summary: analysis.summary
  };

  await decision.save();
  return toDecisionResponse(decision);
}

export async function checkDecisionContradictions(ownerId: string, decisionId: string): Promise<ContradictionResult> {
  const target = await Decision.findOne({ _id: decisionId, owner: ownerId });
  if (!target) throw new AppError(404, "DECISION_NOT_FOUND", "Decision not found.");

  const siblings = await Decision.find({ project: target.project, owner: ownerId, _id: { $ne: target._id } });

  const targetSummary: DecisionSummaryForContradiction = {
    id: target._id.toString(),
    title: target.title,
    context: target.context,
    decision: target.decision,
    rationale: target.rationale,
    consequences: target.consequences,
    status: target.status
  };

  const siblingsSummary: DecisionSummaryForContradiction[] = siblings.map((s) => ({
    id: s._id.toString(),
    title: s.title,
    context: s.context,
    decision: s.decision,
    rationale: s.rationale,
    consequences: s.consequences,
    status: s.status
  }));

  return analyzeContradictionsWithGemini(targetSummary, siblingsSummary);
}
