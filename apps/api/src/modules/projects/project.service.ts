import type { ProjectDocument } from "./project.model.js";
import { Project } from "./project.model.js";
import type { ProjectResponse } from "./project.types.js";
import type { CreateProjectInput, UpdateProjectInput } from "./project.validation.js";
import { AppError } from "../../utils/app-error.js";

function toProjectResponse(project: ProjectDocument): ProjectResponse {
  return {
    id: project._id.toString(),
    name: project.name,
    description: project.description,
    technologyStack: project.technologyStack,
    ownerId: project.owner.toString(),
    createdAt: project.createdAt,
    updatedAt: project.updatedAt
  };
}

export async function createProject(ownerId: string, input: CreateProjectInput): Promise<ProjectResponse> {
  const project = await Project.create({ ...input, owner: ownerId });
  return toProjectResponse(project);
}

export async function listProjects(ownerId: string): Promise<ProjectResponse[]> {
  const projects = await Project.find({ owner: ownerId }).sort({ updatedAt: -1 });
  return projects.map(toProjectResponse);
}

export async function getProject(ownerId: string, projectId: string): Promise<ProjectResponse> {
  const project = await Project.findOne({ _id: projectId, owner: ownerId });
  if (!project) {
    throw new AppError(404, "PROJECT_NOT_FOUND", "Project not found.");
  }

  return toProjectResponse(project);
}

export async function updateProject(ownerId: string, projectId: string, input: UpdateProjectInput): Promise<ProjectResponse> {
  const project = await Project.findOneAndUpdate({ _id: projectId, owner: ownerId }, input, { new: true, runValidators: true });
  if (!project) {
    throw new AppError(404, "PROJECT_NOT_FOUND", "Project not found.");
  }

  return toProjectResponse(project);
}

export async function deleteProject(ownerId: string, projectId: string): Promise<void> {
  const project = await Project.findOneAndDelete({ _id: projectId, owner: ownerId });
  if (!project) {
    throw new AppError(404, "PROJECT_NOT_FOUND", "Project not found.");
  }
}
