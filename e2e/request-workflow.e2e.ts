import { expect, test, type Page } from "@playwright/test";

// UI/network contract tests; the matching server transactions are exercised by
// RequestWorkflowTest on H2 and PostgreSQL in the backend repository.
async function workspace(page: Page, role: "LECTURER" | "COORDINATOR", status = "PENDING", owner: string | null = null) {
  const start = new Date(Date.now() + 48 * 3_600_000).toISOString();
  const user = { id: role === "LECTURER" ? "u-lec-1" : "u-coord-1", name: "Người dùng kiểm thử", email: "test@example.test", role };
  const request = {
    id: "req-browser", sessionId: "ses-browser", classCode: "SE1801", className: "Software Engineering",
    requesterName: "Giảng viên 1", campusId: "c-1", campusName: "Cơ sở 1", currentRoomCode: "A101",
    startTime: start, endTime: new Date(Date.parse(start) + 3_600_000).toISOString(),
    reason: "Cần phòng phù hợp", studentCount: 40, requiredFeatures: ["PROJECTOR"], status,
    claimedBy: owner, claimedByName: owner ? "Điều phối viên 2" : null, claimedAt: null,
    events: [{ id: "ev-1", actorName: "Điều phối viên", action: "REQUESTED_REVISION", comment: "Bổ sung sĩ số và thiết bị", createdAt: new Date().toISOString(), fromStatus: "PENDING", toStatus: "NEEDS_REVISION" }],
    roomChange: null,
  };
  const state = { request, exists: true, latestQuery: "", failList: false, lastBody: null as Record<string, unknown> | null };
  await page.addInitScript(() => localStorage.setItem("roomshift_token", "synthetic-browser-test-token"));
  await page.route("**/api/v1/**", async (route) => {
    const http = route.request();
    const url = new URL(http.url());
    const path = url.pathname.replace("/api/v1", "");
    const json = (data: unknown, statusCode = 200) => route.fulfill({ status: statusCode, contentType: "application/json", body: JSON.stringify(data) });
    if (path === "/auth/me") return json(user);
    if (path === "/notifications") return json([]);
    if (path === "/lecturer/sessions") return json([{
      id: "ses-browser", classCode: "SE1801", className: "Software Engineering", lecturerName: "Giảng viên 1",
      roomCode: "A101", building: "A", floor: "1", capacity: 40, campusName: "Cơ sở 1",
      startTime: start, endTime: state.request.endTime, changeCount: 0, lastOldRoomCode: null,
      openRequestId: state.exists && ["PENDING", "NEEDS_REVISION"].includes(state.request.status) ? request.id : null,
      openRequestStatus: state.request.status, requestDeadline: new Date(Date.parse(start) - 12 * 3_600_000).toISOString(),
    }]);
    if (path === "/coordinator/campuses") return json([{ id: "c-1", name: "Cơ sở 1" }, { id: "c-2", name: "Cơ sở 2" }]);
    if (/\/(lecturer|coordinator)\/requests$/.test(path)) {
      if (http.method() === "POST") {
        state.lastBody = http.postDataJSON();
        Object.assign(state.request, state.lastBody, { status: "PENDING" });
        state.exists = true;
        return json(state.request, 201);
      }
      state.latestQuery = url.search;
      if (state.failList) return json({ error: "Temporary failure" }, 503);
      return json(state.exists && (!url.searchParams.get("status") || url.searchParams.get("status") === state.request.status)
        && (!url.searchParams.get("campusId") || url.searchParams.get("campusId") === request.campusId) ? [state.request] : []);
    }
    if (path.endsWith("/eligible-rooms")) return json([{ id: "r-201", code: "A201", building: "A", floor: "2", capacity: 40, campusName: "Cơ sở 1", active: true, features: [] }]);
    if (path.endsWith("/claim")) {
      Object.assign(state.request, { claimedBy: user.id, claimedByName: user.name, claimedAt: new Date().toISOString() });
      return json(state.request);
    }
    if (path.endsWith("/release")) {
      Object.assign(state.request, { claimedBy: null, claimedByName: null, claimedAt: null });
      return json(state.request);
    }
    if (path.endsWith("/withdraw")) {
      state.request.status = "CANCELLED";
      return json(state.request);
    }
    if (http.method() === "PATCH") {
      state.lastBody = http.postDataJSON();
      Object.assign(state.request, state.lastBody, { status: "PENDING" });
    }
    return json(state.request);
  });
  return state;
}

test("lecturer creates then withdraws a request and can request again", async ({ page }) => {
  const state = await workspace(page, "LECTURER");
  state.exists = false;
  await page.goto("/");
  await page.getByRole("button", { name: "Gửi yêu cầu đổi phòng", exact: true }).click();
  await page.getByLabel("Lý do *").fill("Cần phòng rộng hơn cho lớp");
  await page.getByLabel("Sĩ số *").fill("45");
  await page.getByRole("button", { name: "Gửi yêu cầu", exact: true }).click();
  await expect(page.getByRole("button", { name: "Chi tiết / Bổ sung" })).toBeVisible();
  expect(state.lastBody?.studentCount).toBe(45);
  await page.getByRole("button", { name: "Chi tiết / Bổ sung" }).click();
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Rút yêu cầu", exact: true }).click();
  await expect(page.getByText("Đã rút (CANCELLED)", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Gửi yêu cầu đổi phòng", exact: true })).toBeEnabled();
});

test("lecturer reads feedback and resubmits updated count and equipment", async ({ page }) => {
  const state = await workspace(page, "LECTURER", "NEEDS_REVISION");
  await page.goto("/");
  await page.getByRole("button", { name: "Chi tiết / Bổ sung" }).click();
  await expect(page.getByText(/Bổ sung sĩ số và thiết bị/)).toBeVisible();
  await page.getByLabel("Cập nhật lý do").fill("Cần phòng có máy chiếu và âm thanh");
  await page.getByLabel("Cập nhật sĩ số").fill("50");
  await page.getByLabel("Âm thanh", { exact: true }).last().check();
  await page.getByRole("button", { name: "Gửi lại", exact: true }).click();
  await expect(page.getByText("Đang chờ (PENDING)", { exact: true })).toBeVisible();
  expect(state.lastBody?.studentCount).toBe(50);
  expect(state.lastBody?.requiredFeatures).toContain("AUDIO");
});

test("lecturer filters status and cannot edit or withdraw an approved request", async ({ page }) => {
  await workspace(page, "LECTURER", "APPROVED");
  await page.goto("/");
  await page.getByLabel("Trạng thái yêu cầu").selectOption("PENDING");
  await expect(page.getByText("Chưa có yêu cầu nào.", { exact: true })).toBeVisible();
  await page.getByLabel("Trạng thái yêu cầu").selectOption("APPROVED");
  await page.getByRole("button", { name: "Chi tiết / Bổ sung" }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await expect(page.getByRole("button", { name: "Rút yêu cầu", exact: true })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Gửi lại", exact: true })).toHaveCount(0);
});

test("coordinator claims, sees details and history, then releases", async ({ page }) => {
  const state = await workspace(page, "COORDINATOR");
  await page.goto("/");
  await page.getByRole("button", { name: "Xem & Xử lý" }).click();
  await expect(page.getByRole("heading", { name: "Lịch sử xử lý" })).toBeVisible();
  await expect(page.getByText("Thiết bị: PROJECTOR", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Nhận xử lý", exact: true }).click();
  await expect(page.getByRole("button", { name: "Trả lại yêu cầu", exact: true })).toBeVisible();
  expect(state.request.claimedBy).toBe("u-coord-1");
  await page.getByRole("button", { name: "Trả lại yêu cầu", exact: true }).click();
  await expect(page.getByRole("button", { name: "Nhận xử lý", exact: true })).toBeVisible();
  expect(state.request.claimedBy).toBeNull();
});

test("another coordinator's claim blocks approval and revision controls", async ({ page }) => {
  await workspace(page, "COORDINATOR", "PENDING", "u-coord-2");
  await page.goto("/");
  await page.getByRole("button", { name: "Xem & Xử lý" }).click();
  await expect(page.getByRole("dialog").getByText("Đang xử lý bởi Điều phối viên 2", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Nhận xử lý", exact: true })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Xác nhận duyệt" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Yêu cầu bổ sung" })).toHaveCount(0);
});

test("coordinator filters by campus, date and status and retries a failed list", async ({ page }) => {
  const state = await workspace(page, "COORDINATOR");
  state.failList = true;
  await page.goto("/");
  // React Query retries with backoff before exposing a final error.
  await expect(page.getByText("Không thể tải yêu cầu.", { exact: true })).toBeVisible({ timeout: 15_000 });
  state.failList = false;
  await page.getByRole("button", { name: "Thử lại", exact: true }).click();
  await expect(page.getByRole("button", { name: "Xem & Xử lý" })).toBeVisible();
  await page.getByLabel("Cơ sở", { exact: true }).selectOption("c-2");
  await page.getByLabel("Ngày học", { exact: true }).fill("2030-01-01");
  await page.getByLabel("Trạng thái", { exact: true }).selectOption("CANCELLED");
  await expect.poll(() => state.latestQuery).toContain("campusId=c-2");
  expect(state.latestQuery).toContain("date=2030-01-01");
  expect(state.latestQuery).toContain("status=CANCELLED");
  await expect(page.getByText("Không có yêu cầu phù hợp.", { exact: true })).toBeVisible();
});
