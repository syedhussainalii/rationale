import { asyncHandler } from "../../utils/async-handler.js";
import { searchDecisionsBySemantics } from "../ai/retrieval.service.js";
import {
  analyzeDecision,
  checkDecisionContradictions,
  createDecision,
  deleteDecision,
  getDecision,
  listDecisions,
  updateDecision
} from "./decision.service.js";
import type { DecisionQuery } from "./decision.validation.js";

export const createDecisionController = asyncHandler(async (request, response) => {
  const decision = await createDecision(request.auth!.userId, request.body);
  response.status(201).json({ success: true, data: { decision } });
});
export const listDecisionsController = asyncHandler(async (request, response) => {
  const decisions = await listDecisions(request.auth!.userId, request.query as DecisionQuery);
  response.status(200).json({ success: true, data: { decisions } });
});
export const getDecisionController = asyncHandler(async (request, response) => {
  const decision = await getDecision(request.auth!.userId, request.params.decisionId as string);
  response.status(200).json({ success: true, data: { decision } });
});
export const updateDecisionController = asyncHandler(async (request, response) => {
  const decision = await updateDecision(request.auth!.userId, request.params.decisionId as string, request.body);
  response.status(200).json({ success: true, data: { decision } });
});
export const deleteDecisionController = asyncHandler(async (request, response) => {
  await deleteDecision(request.auth!.userId, request.params.decisionId as string);
  response.status(204).send();
});
export const analyzeDecisionController = asyncHandler(async (request, response) => {
  const decision = await analyzeDecision(request.auth!.userId, request.params.decisionId as string);
  response.status(200).json({ success: true, data: { decision } });
});
export const semanticSearchController = asyncHandler(async (request, response) => {
  const results = await searchDecisionsBySemantics(
    request.auth!.userId,
    String(request.query.q ?? ""),
    request.query.projectId ? String(request.query.projectId) : undefined
  );
  response.status(200).json({ success: true, data: { results } });
});
export const checkDecisionContradictionsController = asyncHandler(async (request, response) => {
  const contradictions = await checkDecisionContradictions(request.auth!.userId, request.params.decisionId as string);
  response.status(200).json({ success: true, data: { contradictions } });
});
