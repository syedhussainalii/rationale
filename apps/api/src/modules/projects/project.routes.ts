import { Router } from "express";
import { authenticate } from "../../middleware/authenticate.js";
import { validateBody, validateParams } from "../../utils/validate.js";
import { createProjectController, deleteProjectController, getProjectController, listProjectsController, updateProjectController } from "./project.controller.js";
import { createProjectSchema, projectParamsSchema, updateProjectSchema } from "./project.validation.js";

export const projectRouter = Router();

projectRouter.use(authenticate);
projectRouter.route("/").post(validateBody(createProjectSchema), createProjectController).get(listProjectsController);
projectRouter
  .route("/:projectId")
  .get(validateParams(projectParamsSchema), getProjectController)
  .patch(validateParams(projectParamsSchema), validateBody(updateProjectSchema), updateProjectController)
  .delete(validateParams(projectParamsSchema), deleteProjectController);
