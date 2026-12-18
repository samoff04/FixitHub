import { describe, expect, it } from "vitest";
import { projectSchema, taskCreateSchema, taskUpdateSchema } from "../src/lib/validations";

describe("projectSchema", () => {
  const base = { title: "Campus Carpool", summary: "Matches students heading to the same place." };

  it("accepts https links and normalises empty ones to null", () => {
    const r = projectSchema.parse({ ...base, demoUrl: "https://example.com", repoUrl: "" });
    expect(r.demoUrl).toBe("https://example.com");
    expect(r.repoUrl).toBeNull();
    expect(r.tags).toEqual([]);
  });

  it("rejects javascript: and http: links", () => {
    expect(projectSchema.safeParse({ ...base, demoUrl: "javascript:alert(1)" }).success).toBe(false);
    expect(projectSchema.safeParse({ ...base, repoUrl: "http://example.com" }).success).toBe(false);
  });

  it("rejects a too-short summary and too many tags", () => {
    expect(projectSchema.safeParse({ ...base, summary: "short" }).success).toBe(false);
    expect(projectSchema.safeParse({ ...base, tags: ["a", "b", "c", "d", "e", "f", "g"] }).success).toBe(false);
  });
});

describe("task schemas", () => {
  it("requires a real title", () => {
    expect(taskCreateSchema.safeParse({ title: " " }).success).toBe(false);
    expect(taskCreateSchema.safeParse({ title: "Set up CI" }).success).toBe(true);
  });

  it("only allows known statuses and rejects empty updates", () => {
    expect(taskUpdateSchema.safeParse({ status: "DOING" }).success).toBe(true);
    expect(taskUpdateSchema.safeParse({ status: "BLOCKED" }).success).toBe(false);
    expect(taskUpdateSchema.safeParse({}).success).toBe(false);
    expect(taskUpdateSchema.safeParse({ assigneeId: null }).success).toBe(true);
  });
});
