import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Activity, BarChart3, FileSpreadsheet, RefreshCw, ShieldCheck } from "lucide-react";
import {
  apiFetch,
  type AnalyticsOverviewView,
  type AuditLogView,
  type CsvRoomImportPreviewResponse,
  type EligibleRoomView,
  type SemesterView,
  type SubjectView,
} from "@/lib/api";
import { BentoCard } from "@/components/ui/bento";

export function AdminDashboard({ activeTab = "overview" }: { activeTab?: string }) {
  const qc = useQueryClient();
  const [csvText, setCsvText] = useState("code,campusId,building,floor,capacity\nD1.105,c-1,Tòa D1,Tầng 1,45");
  const [preview, setPreview] = useState<CsvRoomImportPreviewResponse | null>(null);
  const [importMsg, setImportMsg] = useState<string | null>(null);

  const analyticsQuery = useQuery({
    queryKey: ["analytics", "overview"],
    queryFn: () => apiFetch<AnalyticsOverviewView>("/analytics/overview"),
  });

  const roomsQuery = useQuery({
    queryKey: ["admin", "rooms"],
    queryFn: () => apiFetch<EligibleRoomView[]>("/admin/rooms"),
  });

  const semestersQuery = useQuery({
    queryKey: ["admin", "semesters"],
    queryFn: () => apiFetch<SemesterView[]>("/admin/semesters"),
  });

  const subjectsQuery = useQuery({
    queryKey: ["admin", "subjects"],
    queryFn: () => apiFetch<SubjectView[]>("/admin/subjects"),
  });

  const auditQuery = useQuery({
    queryKey: ["admin", "audit"],
    queryFn: () => apiFetch<AuditLogView[]>("/admin/audit-logs"),
  });

  const toggleMutation = useMutation({
    mutationFn: (payload: { id: string; active: boolean }) =>
      apiFetch<EligibleRoomView>(`/admin/rooms/${payload.id}/status`, {
        method: "PATCH",
        body: JSON.stringify({ active: payload.active }),
      }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["admin"] }),
  });

  const retryOutboxMutation = useMutation({
    mutationFn: () => apiFetch<{ processed: number }>("/admin/outbox/retry", { method: "POST" }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["analytics"] }),
  });

  const previewMutation = useMutation({
    mutationFn: (csvContent: string) =>
      apiFetch<CsvRoomImportPreviewResponse>("/admin/import/rooms/preview", {
        method: "POST",
        body: JSON.stringify({ csvContent }),
      }),
    onSuccess: (data) => {
      setPreview(data);
      setImportMsg(null);
    },
  });

  const commitMutation = useMutation({
    mutationFn: (csvContent: string) =>
      apiFetch<{ importedCount: number }>("/admin/import/rooms/commit", {
        method: "POST",
        body: JSON.stringify({ csvContent }),
      }),
    onSuccess: (data) => {
      setImportMsg(`Đã import thành công ${data.importedCount} phòng.`);
      setPreview(null);
      void qc.invalidateQueries({ queryKey: ["admin"] });
      void qc.invalidateQueries({ queryKey: ["analytics"] });
    },
    onError: (err) => setImportMsg(err instanceof Error ? err.message : "Import thất bại"),
  });

  const an = analyticsQuery.data;

  return (
    <div className="space-y-6">
      {/* KPI Bento Grid */}
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <BentoCard>
          <p className="text-xs text-slate-500">Phòng hoạt động / Tổng</p>
          <p className="font-display mt-1 text-2xl font-bold">{an ? `${an.activeRooms}/${an.totalRooms}` : "—"}</p>
          <p className="mt-1 text-[11px] text-slate-500">Utilization: {an?.roomUtilizationRate ?? 0}%</p>
        </BentoCard>
        <BentoCard>
          <p className="text-xs text-slate-500">Yêu cầu (Chờ / Duyệt)</p>
          <p className="font-display mt-1 text-2xl font-bold text-[#315CF5]">
            {an ? `${an.pendingRequests} / ${an.approvedRequests}` : "—"}
          </p>
          <p className="mt-1 text-[11px] text-slate-500">Avg xử lý: {an?.avgProcessingMinutes ?? 0} phút</p>
        </BentoCard>
        <BentoCard>
          <p className="text-xs text-slate-500">Outbox Sent / Failed</p>
          <p className="font-display mt-1 text-2xl font-bold text-emerald-600">
            {an ? `${an.outboxSent} / ${an.outboxFailed}` : "—"}
          </p>
        </BentoCard>
        <BentoCard className="flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-500">Buổi học hệ thống</p>
            <p className="font-display mt-1 text-2xl font-bold">{an?.totalSessions ?? "—"}</p>
          </div>
          <button
            type="button"
            onClick={() => retryOutboxMutation.mutate()}
            className="inline-flex min-h-9 items-center gap-1 rounded-lg border px-2.5 py-1 text-xs font-semibold dark:border-slate-700"
          >
            <RefreshCw className="h-3.5 w-3.5" /> Retry
          </button>
        </BentoCard>
      </div>

      {(activeTab === "overview" || activeTab === "analytics") && an && (
        <BentoCard className="space-y-3">
          <h2 className="flex items-center gap-2 text-base font-bold">
            <BarChart3 className="h-5 w-5 text-[#315CF5]" /> Phân bổ theo Cơ sở (Database-backed Analytics)
          </h2>
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {an.campusStats.map((c) => (
              <div key={c.campusId} className="rounded-xl border border-slate-200 p-3 text-xs dark:border-slate-800">
                <p className="font-bold">{c.campusName}</p>
                <p className="mt-1 text-slate-500">
                  Số phòng: <strong>{c.roomCount}</strong> • Số buổi học: <strong>{c.sessionCount}</strong>
                </p>
              </div>
            ))}
          </div>
        </BentoCard>
      )}

      {(activeTab === "overview" || activeTab === "rooms") && (
        <BentoCard className="space-y-3">
          <h2 className="flex items-center gap-2 text-base font-bold">
            <ShieldCheck className="h-5 w-5 text-[#315CF5]" /> Quản lý danh mục phòng
          </h2>
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-slate-200 text-slate-500 dark:border-slate-800">
                <tr>
                  <th className="py-2 pr-3">Mã phòng</th>
                  <th className="py-2 pr-3">Cơ sở / Tòa</th>
                  <th className="py-2 pr-3">Sức chứa</th>
                  <th className="py-2 pr-3">Trạng thái</th>
                  <th className="py-2">Thao tác</th>
                </tr>
              </thead>
              <tbody>
                {(roomsQuery.data ?? []).map((rm) => (
                  <tr key={rm.id} className="border-b border-slate-100 dark:border-slate-800/60">
                    <td className="py-2 pr-3 font-bold">{rm.code}</td>
                    <td className="py-2 pr-3">{rm.campusName} • {rm.building}</td>
                    <td className="py-2 pr-3">{rm.capacity}</td>
                    <td className="py-2 pr-3">{rm.active ? "Hoạt động" : "Ngừng"}</td>
                    <td className="py-2">
                      <button
                        type="button"
                        onClick={() => toggleMutation.mutate({ id: rm.id, active: !rm.active })}
                        className="rounded border px-2.5 py-1 text-[11px] font-semibold dark:border-slate-700"
                      >
                        {rm.active ? "Tạm ngưng" : "Kích hoạt"}
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </BentoCard>
      )}

      {(activeTab === "overview" || activeTab === "import") && (
        <BentoCard className="space-y-3">
          <h2 className="flex items-center gap-2 text-base font-bold">
            <FileSpreadsheet className="h-5 w-5 text-[#315CF5]" /> Import Phòng học qua CSV (Preview & Validate)
          </h2>
          <textarea
            rows={4}
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
            aria-label="CSV danh sách phòng"
            className="w-full rounded-xl border border-slate-300 bg-transparent p-3 font-mono text-xs dark:border-slate-700"
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => previewMutation.mutate(csvText)}
              className="min-h-10 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold dark:border-slate-700"
            >
              Xem trước & Kiểm tra lỗi
            </button>
            {preview && preview.invalidRows === 0 && preview.validRows > 0 && (
              <button
                type="button"
                onClick={() => commitMutation.mutate(csvText)}
                className="min-h-10 rounded-lg bg-[#315CF5] px-3 py-1.5 text-xs font-semibold text-white"
              >
                Xác nhận Import ({preview.validRows} phòng)
              </button>
            )}
          </div>
          {preview && (
            <div className="space-y-1 text-xs">
              <p className="font-semibold">
                Hợp lệ: {preview.validRows}/{preview.totalRows} • Lỗi: {preview.invalidRows}
              </p>
              {preview.rows.map((r) => (
                <p key={r.rowNumber} className={r.valid ? "text-emerald-700 dark:text-emerald-300" : "text-rose-600"}>
                  Dòng {r.rowNumber}: {r.code || "(trống)"} — {r.valid ? "Hợp lệ" : r.error}
                </p>
              ))}
            </div>
          )}
          {importMsg && <p className="text-xs font-semibold text-emerald-700 dark:text-emerald-300">{importMsg}</p>}
        </BentoCard>
      )}

      {(activeTab === "overview" || activeTab === "academic") && (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          <BentoCard>
            <h3 className="mb-2 text-sm font-bold">Học kỳ ({semestersQuery.data?.length ?? 0})</h3>
            {(semestersQuery.data ?? []).length === 0 ? (
              <p className="text-xs text-slate-500">Chưa có học kỳ nào được tạo.</p>
            ) : (
              (semestersQuery.data ?? []).map((s) => (
                <p key={s.id} className="text-xs">{s.code} — {s.name}</p>
              ))
            )}
          </BentoCard>
          <BentoCard>
            <h3 className="mb-2 text-sm font-bold">Môn học ({subjectsQuery.data?.length ?? 0})</h3>
            {(subjectsQuery.data ?? []).length === 0 ? (
              <p className="text-xs text-slate-500">Chưa có môn học nào được tạo.</p>
            ) : (
              (subjectsQuery.data ?? []).map((s) => (
                <p key={s.id} className="text-xs">{s.code} — {s.name} ({s.credits} TC)</p>
              ))
            )}
          </BentoCard>
        </div>
      )}

      {(activeTab === "overview" || activeTab === "audit") && (
        <BentoCard className="space-y-3">
          <h2 className="flex items-center gap-2 text-base font-bold">
            <Activity className="h-5 w-5 text-[#315CF5]" /> Audit Logs
          </h2>
          <div className="space-y-1.5 text-xs">
            {(auditQuery.data ?? []).slice(0, 10).map((log) => (
              <div key={log.id} className="flex flex-wrap justify-between gap-2 rounded-lg bg-slate-50 px-3 py-2 dark:bg-slate-800/60">
                <span>
                  <strong>{log.action}</strong> ({log.targetType}:{log.targetId}) — {log.details}
                </span>
                <span className="text-slate-500">{log.createdAt.slice(0, 19).replace("T", " ")}</span>
              </div>
            ))}
          </div>
        </BentoCard>
      )}
    </div>
  );
}
