import { asyncHandler } from "../../utils/async-handler.js";
import { createProject, deleteProject, getProject, listProjects, updateProject } from "./project.service.js";

export const createProjectController = asyncHandler(async (request, response) => {
  const project = await createProject(request.auth!.userId, request.body);
  response.status(201).json({ success: true, data: { project } });
});

export const listProjectsController = asyncHandler(async (request, response) => {
  const projects = await listProjects(request.auth!.userId);
  response.status(200).json({ success: true, data: { projects } });
});

export const getProjectController = asyncHandler(async (request, response) => {
  const project = await getProject(request.auth!.userId, request.params.projectId as string);
  response.status(200).json({ success: true, data: { project } });
});

export const updateProjectController = asyncHandler(async (request, response) => {
  const project = await updateProject(request.auth!.userId, request.params.projectId as string, request.body);
  response.status(200).json({ success: true, data: { project } });
});

export const deleteProjectController = asyncHandler(async (request, response) => {
  await deleteProject(request.auth!.userId, request.params.projectId as string);
  response.status(204).send();
});
