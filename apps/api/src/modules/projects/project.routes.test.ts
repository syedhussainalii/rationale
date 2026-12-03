import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("../../middleware/authenticate.js", () => ({
  authenticate: (request: { auth?: { userId: string; email: string } }, _response: unknown, next: () => void) => {
    request.auth = { userId: "507f1f77bcf86cd799439011", email: "ada@example.com" };
    next();
  }
}));

vi.mock("./project.service.js", () => ({
  createProject: vi.fn(),
  deleteProject: vi.fn(),
  getProject: vi.fn(),
  listProjects: vi.fn(),
  updateProject: vi.fn()
}));

const { app } = await import("../../app.js");
const { createProject, deleteProject, getProject, listProjects, updateProject } = await import("./project.service.js");

const ownerId = "507f1f77bcf86cd799439011";
const projectId = "507f1f77bcf86cd799439012";
const project = {
  id: projectId,
  name: "Rationale",
  description: "Architecture decisions",
  technologyStack: ["Next.js", "MongoDB"],
  ownerId,
  createdAt: new Date("2026-01-01"),
  updatedAt: new Date("2026-01-01")
};

describe("project routes", () => {
  beforeEach(() => vi.clearAllMocks());

  it("lists only projects returned for the authenticated owner", async () => {
    vi.mocked(listProjects).mockResolvedValue([project]);

    const response = await request(app).get("/api/v1/projects");

    expect(response.status).toBe(200);
    expect(response.body.data.projects).toHaveLength(1);
    expect(listProjects).toHaveBeenCalledWith(ownerId);
  });

  it("creates a project under the authenticated owner", async () => {
    vi.mocked(createProject).mockResolvedValue(project);

    const response = await request(app).post("/api/v1/projects").send({
      name: project.name,
      description: project.description,
      technologyStack: project.technologyStack,
      owner: "attempted-client-owner"
    });

    expect(response.status).toBe(201);
    expect(createProject).toHaveBeenCalledWith(ownerId, {
      name: project.name,
      description: project.description,
      technologyStack: project.technologyStack
    });
  });

  it("rejects a malformed project id", async () => {
    const response = await request(app).get("/api/v1/projects/not-an-id");

    expect(response.status).toBe(400);
    expect(getProject).not.toHaveBeenCalled();
  });

  it("updates and deletes through owner-scoped service calls", async () => {
    vi.mocked(updateProject).mockResolvedValue({ ...project, name: "Updated Rationale" });

    const updateResponse = await request(app).patch(`/api/v1/projects/${projectId}`).send({ name: "Updated Rationale" });
    const deleteResponse = await request(app).delete(`/api/v1/projects/${projectId}`);

    expect(updateResponse.status).toBe(200);
    expect(updateProject).toHaveBeenCalledWith(ownerId, projectId, { name: "Updated Rationale" });
    expect(deleteResponse.status).toBe(204);
    expect(deleteProject).toHaveBeenCalledWith(ownerId, projectId);
  });
});
