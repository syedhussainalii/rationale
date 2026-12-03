import { z } from "zod";
import { decisionStatuses } from "./decision.types.js";

const objectId = z.string().regex(/^[a-f\d]{24}$/i, "Id is invalid.");
const text = (max: number) => z.string().trim().min(1).max(max);
const tags = z.array(z.string().trim().min(1).max(60)).max(30).default([]);

export const createDecisionSchema = z.object({
  projectId: objectId,
  title: text(200),
  context: text(10_000),
  decision: text(10_000),
  rationale: text(10_000),
  consequences: text(10_000),
  tags,
  status: z.enum(decisionStatuses).default("Proposed")
});

export const updateDecisionSchema = createDecisionSchema.omit({ projectId: true }).partial().refine(
  (value) => Object.keys(value).length > 0,
  "Provide at least one field to update."
);

export const decisionParamsSchema = z.object({ decisionId: objectId });
export const decisionQuerySchema = z.object({
  projectId: objectId.optional(),
  status: z.enum(decisionStatuses).optional(),
  tag: z.string().trim().min(1).max(60).optional(),
  search: z.string().trim().min(1).max(200).optional()
});

export const semanticSearchQuerySchema = z.object({
  q: z.string().trim().min(1, "Search query is required.").max(500),
  projectId: objectId.optional()
});

export type CreateDecisionInput = z.infer<typeof createDecisionSchema>;
export type UpdateDecisionInput = z.infer<typeof updateDecisionSchema>;
export type DecisionQuery = z.infer<typeof decisionQuerySchema>;
export type SemanticSearchQuery = z.infer<typeof semanticSearchQuerySchema>;
