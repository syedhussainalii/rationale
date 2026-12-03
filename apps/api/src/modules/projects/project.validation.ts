import { z } from "zod";

const technologyStack = z.array(z.string().trim().min(1).max(60)).max(30).default([]);

export const createProjectSchema = z.object({
  name: z.string().trim().min(2).max(120),
  description: z.string().trim().min(1).max(2_000),
  technologyStack
});

export const updateProjectSchema = createProjectSchema.partial().refine(
  (value) => Object.keys(value).length > 0,
  "Provide at least one field to update."
);

export const projectParamsSchema = z.object({
  projectId: z.string().regex(/^[a-f\d]{24}$/i, "Project id is invalid.")
});

export type CreateProjectInput = z.infer<typeof createProjectSchema>;
export type UpdateProjectInput = z.infer<typeof updateProjectSchema>;
