import { describe, expect, it } from "vitest";
import { createDecisionSchema, decisionParamsSchema, decisionQuerySchema } from "./decision.validation.js";

const projectId = "507f1f77bcf86cd799439012";

describe("decision validation", () => {
  it("rejects incomplete ADRs and unsupported statuses", () => {
    expect(createDecisionSchema.safeParse({ projectId, title: "Too little", status: "Unknown" }).success).toBe(false);
  });

  it("rejects malformed IDs and accepts known list filters", () => {
    expect(decisionParamsSchema.safeParse({ decisionId: "not-an-id" }).success).toBe(false);
    expect(decisionQuerySchema.safeParse({ projectId, status: "Accepted", tag: "database", search: "postgres" }).success).toBe(true);
  });
});
