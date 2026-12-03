export function canCreateRequest(
  session: { startTime: string; requestDeadline: string; openRequestId: string | null },
  now = Date.now(),
): boolean {
  return !session.openRequestId && Date.parse(session.startTime) > now && Date.parse(session.requestDeadline) >= now;
}

export function canWithdrawRequest(status: string): boolean {
  return status === "PENDING" || status === "NEEDS_REVISION";
}

export function canProcessRequest(request: { status: string; claimedBy: string | null }, userId: string): boolean {
  return request.status === "PENDING" && (!request.claimedBy || request.claimedBy === userId);
}

export function workflowTime(value: string): string {
  return new Intl.DateTimeFormat("vi-VN", {
    dateStyle: "short", timeStyle: "short", timeZone: "Asia/Bangkok",
  }).format(new Date(value));
}
