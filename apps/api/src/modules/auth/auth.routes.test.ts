import request from "supertest";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { app } from "../../app.js";
import { AppError } from "../../utils/app-error.js";
import { findPublicUserById, login, register } from "./auth.service.js";

vi.mock("./auth.service.js", () => ({
  register: vi.fn(),
  login: vi.fn(),
  findPublicUserById: vi.fn(),
  verifyToken: vi.fn()
}));

const user = {
  id: "507f1f77bcf86cd799439011",
  name: "Ada Lovelace",
  email: "ada@example.com",
  createdAt: new Date("2026-01-01")
};

describe("authentication routes", () => {
  beforeEach(() => vi.clearAllMocks());

  it("rejects an invalid registration request", async () => {
    const response = await request(app).post("/api/v1/auth/register").send({ email: "not-an-email" });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe("VALIDATION_ERROR");
  });

  it("creates an HttpOnly session cookie after registration", async () => {
    vi.mocked(register).mockResolvedValue({ user, token: "signed-token" });

    const response = await request(app).post("/api/v1/auth/register").send({
      name: user.name,
      email: user.email,
      password: "a-secure-password"
    });

    expect(response.status).toBe(201);
    expect(response.body.data.user.email).toBe(user.email);
    expect(response.headers["set-cookie"]?.[0]).toContain("HttpOnly");
    expect(response.body.data).not.toHaveProperty("token");
  });

  it("does not expose whether a login email exists", async () => {
    vi.mocked(login).mockRejectedValue(new AppError(401, "INVALID_CREDENTIALS", "Email or password is incorrect."));

    const response = await request(app).post("/api/v1/auth/login").send({
      email: user.email,
      password: "incorrect-password"
    });

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe("INVALID_CREDENTIALS");
  });

  it("rejects unauthenticated protected requests", async () => {
    const response = await request(app).get("/api/v1/auth/me");

    expect(response.status).toBe(401);
    expect(findPublicUserById).not.toHaveBeenCalled();
  });
});
