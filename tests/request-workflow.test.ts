import { describe, expect, it } from "vitest";
import { canCreateRequest, canWithdrawRequest, canProcessRequest } from "../src/lib/request-workflow";

describe("request workflow controls", () => {
  const now = Date.parse("2026-12-01T00:00:00Z");
  const session = { startTime: "2026-12-01T12:00:00Z", requestDeadline: "2026-12-01T00:00:00Z", openRequestId: null };
  it("accepts the exact twelve-hour deadline, but blocks one millisecond late", () => {
    expect(canCreateRequest(session, now)).toBe(true);
    expect(canCreateRequest(session, now + 1)).toBe(false);
  });
  it("blocks a duplicate open request and invalid timetable dates", () => {
    expect(canCreateRequest({ ...session, openRequestId: "req-1" }, now)).toBe(false);
    expect(canCreateRequest({ ...session, requestDeadline: "invalid" }, now)).toBe(false);
    expect(canCreateRequest({ ...session, startTime: "2026-11-30T00:00:00Z" }, now)).toBe(false);
  });
  it.each(["PENDING", "NEEDS_REVISION"])("allows withdrawal only while open: %s", (status) => {
    expect(canWithdrawRequest(status)).toBe(true);
  });
  it.each(["APPROVED", "CANCELLED", "REJECTED", "EXPIRED"])("blocks withdrawal for %s", (status) => {
    expect(canWithdrawRequest(status)).toBe(false);
  });
  it("allows handling an unclaimed request or one's own claim, blocks another owner", () => {
    expect(canProcessRequest({ status: "PENDING", claimedBy: null }, "coord-1")).toBe(true);
    expect(canProcessRequest({ status: "PENDING", claimedBy: "coord-1" }, "coord-1")).toBe(true);
    expect(canProcessRequest({ status: "PENDING", claimedBy: "coord-2" }, "coord-1")).toBe(false);
    expect(canProcessRequest({ status: "CANCELLED", claimedBy: null }, "coord-1")).toBe(false);
  });
});
