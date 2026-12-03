import request from "supertest";
import { describe, expect, it } from "vitest";
import { app } from "../app.js";

describe("HTTP security", () => {
  it("sets security headers and permits the configured frontend origin", async () => {
    const response = await request(app).get("/api/v1/health").set("Origin", "http://localhost:3000");

    expect(response.status).toBe(200);
    expect(response.headers["access-control-allow-origin"]).toBe("http://localhost:3000");
    expect(response.headers["x-content-type-options"]).toBe("nosniff");
  });

  it("does not authorize an untrusted browser origin", async () => {
    const response = await request(app).get("/api/v1/health").set("Origin", "https://untrusted.example");

    expect(response.status).toBe(200);
    expect(response.headers["access-control-allow-origin"]).toBeUndefined();
  });
});
