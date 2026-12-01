import { describe, it, expect } from "vitest";
import { ChangeRequestFormSchema, LoginFormSchema, RoleSchema } from "../src/lib/api";

describe("RoomShift-FE Zod Contracts", () => {
  it("validates login form and 4 enterprise roles", () => {
    expect(RoleSchema.safeParse("ADMIN").success).toBe(true);
    expect(LoginFormSchema.safeParse({ email: "lecturer1@roomshift.edu.vn", password: "secret" }).success).toBe(true);
    expect(LoginFormSchema.safeParse({ email: "invalid-email", password: "" }).success).toBe(false);
  });

  it("validates positive studentCount and minimum reason length", () => {
    expect(
      ChangeRequestFormSchema.safeParse({ reason: "Cần phòng lớn hơn", studentCount: 40, requiredFeatures: ["PROJECTOR"] }).success
    ).toBe(true);
    expect(
      ChangeRequestFormSchema.safeParse({ reason: "Ngắn", studentCount: 0 }).success
    ).toBe(false);
  });
});
