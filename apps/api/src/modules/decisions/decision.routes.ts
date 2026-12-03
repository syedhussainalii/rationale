import { Router } from "express";
import { authenticate } from "../../middleware/authenticate.js";
import { validateBody, validateParams, validateQuery } from "../../utils/validate.js";
import {
  analyzeDecisionController,
  checkDecisionContradictionsController,
  createDecisionController,
  deleteDecisionController,
  getDecisionController,
  listDecisionsController,
  semanticSearchController,
  updateDecisionController
} from "./decision.controller.js";
import {
  createDecisionSchema,
  decisionParamsSchema,
  decisionQuerySchema,
  semanticSearchQuerySchema,
  updateDecisionSchema
} from "./decision.validation.js";

export const decisionRouter = Router();
decisionRouter.use(authenticate);
decisionRouter.route("/").post(validateBody(createDecisionSchema), createDecisionController).get(validateQuery(decisionQuerySchema), listDecisionsController);
decisionRouter.route("/search/semantic").get(validateQuery(semanticSearchQuerySchema), semanticSearchController);
decisionRouter.route("/:decisionId/analyze").post(validateParams(decisionParamsSchema), analyzeDecisionController);
decisionRouter.route("/:decisionId/contradictions").post(validateParams(decisionParamsSchema), checkDecisionContradictionsController);
decisionRouter.route("/:decisionId")
  .get(validateParams(decisionParamsSchema), getDecisionController)
  .patch(validateParams(decisionParamsSchema), validateBody(updateDecisionSchema), updateDecisionController)
  .delete(validateParams(decisionParamsSchema), deleteDecisionController);
