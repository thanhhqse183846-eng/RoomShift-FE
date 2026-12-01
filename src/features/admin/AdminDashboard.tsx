import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Activity, RefreshCw, ShieldCheck } from "lucide-react";
import {
  apiFetch,
  type AdminOverviewView,
  type AuditLogView,
  type EligibleRoomView,
} from "@/lib/api";
import { BentoCard } from "@/components/ui/bento";

export function AdminDashboard() {
  const qc = useQueryClient();

  const overviewQuery = useQuery({
    queryKey: ["admin", "overview"],
    queryFn: () => apiFetch<AdminOverviewView>("/admin/overview"),
  });

  const roomsQuery = useQuery({
    queryKey: ["admin", "rooms"],
    queryFn: () => apiFetch<EligibleRoomView[]>("/admin/rooms"),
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
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["admin"] }),
  });

  const ov = overviewQuery.data;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-4 lg:grid-cols-4">
        <BentoCard>
          <p className="text-xs text-slate-500">Tổng phòng / Hoạt động</p>
          <p className="mt-1 text-2xl font-bold">{ov ? `${ov.activeRooms}/${ov.totalRooms}` : "—"}</p>
        </BentoCard>
        <BentoCard>
          <p className="text-xs text-slate-500">Yêu cầu đang chờ</p>
          <p className="mt-1 text-2xl font-bold text-amber-600">{ov?.pendingRequests ?? "—"}</p>
        </BentoCard>
        <BentoCard>
          <p className="text-xs text-slate-500">Lần đổi phòng đã duyệt</p>
          <p className="mt-1 text-2xl font-bold text-emerald-600">{ov?.approvedChanges ?? "—"}</p>
        </BentoCard>
        <BentoCard className="flex items-center justify-between">
          <div>
            <p className="text-xs text-slate-500">Outbox Failed</p>
            <p className="mt-1 text-2xl font-bold text-rose-600">{ov?.failedOutbox ?? "—"}</p>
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

      <BentoCard className="space-y-3">
        <h2 className="flex items-center gap-2 text-base font-bold">
          <ShieldCheck className="h-5 w-5 text-blue-600" /> Quản lý danh mục phòng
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

      <BentoCard className="space-y-3">
        <h2 className="flex items-center gap-2 text-base font-bold">
          <Activity className="h-5 w-5 text-blue-600" /> Audit Logs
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
    </div>
  );
}
