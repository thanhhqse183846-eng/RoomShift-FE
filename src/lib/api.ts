import { z } from "zod";

export const RoleSchema = z.enum(["LECTURER", "COORDINATOR", "STUDENT", "ADMIN"]);
export type Role = z.infer<typeof RoleSchema>;

export const UserSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  role: RoleSchema,
});
export type User = z.infer<typeof UserSchema>;

export const LoginFormSchema = z.object({
  email: z.string().trim().email("Email không hợp lệ"),
  password: z.string().min(1, "Vui lòng nhập mật khẩu"),
});

export const ChangeRequestFormSchema = z.object({
  reason: z.string().trim().min(5, "Lý do tối thiểu 5 ký tự").max(500),
  studentCount: z.coerce.number().int().positive("Sĩ số phải > 0").max(1000),
  requiredFeatures: z.array(z.string()).default([]),
});

const BASE_URL = import.meta.env.VITE_API_BASE_URL ?? "http://localhost:8080/api/v1";

export function getToken(): string | null {
  return localStorage.getItem("roomshift_token");
}

export function setToken(token: string | null): void {
  if (token) localStorage.setItem("roomshift_token", token);
  else localStorage.removeItem("roomshift_token");
}

export async function apiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const token = getToken();
  const headers = new Headers(init?.headers);
  if (!headers.has("Content-Type") && init?.body) {
    headers.set("Content-Type", "application/json");
  }
  if (token) {
    headers.set("Authorization", `Bearer ${token}`);
  }
  const res = await fetch(`${BASE_URL}${path}`, { ...init, headers });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error((data as { error?: string }).error ?? `HTTP ${res.status}`);
  }
  return data as T;
}

export interface SessionView {
  id: string;
  classCode: string;
  className: string;
  lecturerName: string;
  roomCode: string;
  building: string;
  floor: string;
  capacity: number;
  campusName: string;
  startTime: string;
  endTime: string;
  openRequestId: string | null;
  openRequestStatus: string | null;
  changeCount: number;
  lastOldRoomCode: string | null;
  requestDeadline: string;
}

export interface ChangeRequestView {
  id: string;
  sessionId: string;
  classCode: string;
  className: string;
  requesterName: string;
  campusId: string;
  campusName: string;
  currentRoomCode: string;
  startTime: string;
  endTime: string;
  reason: string;
  studentCount: number;
  requiredFeatures: string[];
  status: "PENDING" | "NEEDS_REVISION" | "APPROVED" | "CANCELLED";
  claimedBy: string | null;
  claimedByName: string | null;
  claimedAt: string | null;
  events: Array<{ id: string; actorName: string; action: string; comment: string; createdAt: string; fromStatus?: string | null; toStatus?: string | null }>;
  roomChange: { id: string; oldRoomCode: string; newRoomCode: string; appliedAt: string } | null;
}

export interface EligibleRoomView {
  id: string;
  code: string;
  building: string;
  floor: string;
  capacity: number;
  campusName: string;
  active: boolean;
  features: Array<{ code: string; label: string }>;
  score?: number;
  matchReasons?: string[];
}

export interface AnalyticsOverviewView {
  totalRooms: number;
  activeRooms: number;
  totalSessions: number;
  roomUtilizationRate: number;
  totalRequests: number;
  pendingRequests: number;
  approvedRequests: number;
  needsRevisionRequests: number;
  avgProcessingMinutes: number;
  outboxSent: number;
  outboxPending: number;
  outboxFailed: number;
  campusStats: Array<{ campusId: string; campusName: string; roomCount: number; sessionCount: number }>;
}

export interface SemesterView {
  id: string;
  code: string;
  name: string;
  startDate: string;
  endDate: string;
  active: boolean;
}

export interface SubjectView {
  id: string;
  code: string;
  name: string;
  credits: number;
}

export interface CsvRoomImportPreviewResponse {
  totalRows: number;
  validRows: number;
  invalidRows: number;
  rows: Array<{
    rowNumber: number;
    code: string;
    campusId: string;
    building: string;
    floor: string;
    capacity: number;
    valid: boolean;
    error: string | null;
  }>;
}

export interface NotificationView {
  id: string;
  sessionId: string;
  title: string;
  message: string;
  createdAt: string;
  readAt: string | null;
  requestId?: string | null;
}

export interface StudentSessionDetailView {
  id: string;
  classCode: string;
  className: string;
  lecturerName: string;
  currentRoomCode: string;
  building: string;
  floor: string;
  campusName: string;
  startTime: string;
  endTime: string;
  changes: Array<{ id: string; oldRoomCode: string; newRoomCode: string; appliedAt: string }>;
  mapAsset: { svgOrImageUrl: string; directionsText: string } | null;
  fallbackLocation: string;
}

export interface AdminOverviewView {
  totalRooms: number;
  activeRooms: number;
  pendingRequests: number;
  approvedChanges: number;
  pendingOutbox: number;
  failedOutbox: number;
}

export interface AuditLogView {
  id: string;
  actorId: string;
  action: string;
  targetType: string;
  targetId: string;
  details: string;
  createdAt: string;
}
