import { useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { CheckCircle2, Filter, MessageSquareWarning } from "lucide-react";
import { apiFetch, type ChangeRequestView, type EligibleRoomView } from "@/lib/api";
import { BentoCard, StatusBadge } from "@/components/ui/bento";
import { RequestNotifications } from "@/components/RequestNotifications";
import { canProcessRequest, canWithdrawRequest, workflowTime } from "@/lib/request-workflow";

export function CoordinatorDashboard({ userId }: { userId: string }) {
  const qc = useQueryClient();
  const [date, setDate] = useState("");
  const [status, setStatus] = useState("");
  const [campusId, setCampusId] = useState("");
  const [activeReq, setActiveReq] = useState<ChangeRequestView | null>(null);
  const [selectedRoom, setSelectedRoom] = useState<EligibleRoomView | null>(null);
  const [revisionComment, setRevisionComment] = useState("");
  const [actionError, setActionError] = useState<string | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  const requestsQuery = useQuery({
    queryKey: ["coordinator", "requests", userId, date, status, campusId],
    queryFn: () => {
      const params = new URLSearchParams();
      if (date) params.set("date", date);
      if (status) params.set("status", status);
      if (campusId) params.set("campusId", campusId);
      return apiFetch<ChangeRequestView[]>(`/coordinator/requests?${params.toString()}`);
    },
    refetchInterval: 10_000,
  });

  const campusesQuery = useQuery({
    queryKey: ["coordinator", "campuses"],
    queryFn: () => apiFetch<Array<{ id: string; name: string }>>("/coordinator/campuses"),
  });
  const detailQuery = useQuery({
    queryKey: ["coordinator", "request", activeReq?.id],
    queryFn: () => apiFetch<ChangeRequestView>(`/coordinator/requests/${activeReq!.id}`),
    enabled: Boolean(activeReq),
    refetchInterval: 5_000,
  });
  const detail = detailQuery.data ?? activeReq;

  async function openRequest(id: string) {
    const request = await apiFetch<ChangeRequestView>(`/coordinator/requests/${id}`);
    qc.setQueryData(["coordinator", "request", id], request);
    setActiveReq(request);
    setSelectedRoom(null);
    setRevisionComment("");
    setActionError(null);
    dialogRef.current?.showModal();
  }

  const claimMutation = useMutation({
    mutationFn: ({ id, action }: { id: string; action: "claim" | "release" }) =>
      apiFetch<ChangeRequestView>(`/coordinator/requests/${id}/${action}`, { method: "POST" }),
    onSuccess: (request) => {
      setActiveReq(request);
      qc.setQueryData(["coordinator", "request", request.id], request);
      void qc.invalidateQueries({ queryKey: ["coordinator"] });
    },
    onError: (error) => {
      setActionError(error instanceof Error ? error.message : "Không thể cập nhật người xử lý");
      void qc.invalidateQueries({ queryKey: ["coordinator"] });
    },
  });

  const roomsQuery = useQuery({
    queryKey: ["coordinator", "rooms", activeReq?.id],
    enabled: Boolean(detail && canProcessRequest(detail, userId)),
    queryFn: () => apiFetch<EligibleRoomView[]>(`/coordinator/requests/${activeReq!.id}/eligible-rooms`),
  });

  const approveMutation = useMutation({
    mutationFn: (payload: { requestId: string; targetRoomId: string }) =>
      apiFetch<ChangeRequestView>(`/coordinator/requests/${payload.requestId}/approve`, {
        method: "POST",
        body: JSON.stringify({ targetRoomId: payload.targetRoomId }),
      }),
    onSuccess: () => {
      dialogRef.current?.close();
      void qc.invalidateQueries({ queryKey: ["coordinator"] });
    },
    onError: (err) => {
      setActionError(err instanceof Error ? err.message : "Duyệt thất bại");
      void roomsQuery.refetch();
      void qc.invalidateQueries({ queryKey: ["coordinator"] });
    },
  });

  const revisionMutation = useMutation({
    mutationFn: (payload: { requestId: string; comment: string }) =>
      apiFetch<ChangeRequestView>(`/coordinator/requests/${payload.requestId}/revision`, {
        method: "POST",
        body: JSON.stringify({ comment: payload.comment }),
      }),
    onSuccess: () => {
      dialogRef.current?.close();
      void qc.invalidateQueries({ queryKey: ["coordinator"] });
    },
    onError: (err) => setActionError(err instanceof Error ? err.message : "Gửi phản hồi thất bại"),
  });

  const requests = requestsQuery.data ?? [];

  return (
    <div className="space-y-6">
      <RequestNotifications userId={userId} onOpen={openRequest} />
      <BentoCard>
        <div className="mb-3 flex items-center gap-2 text-sm font-bold">
          <Filter className="h-4 w-4 text-blue-600" aria-hidden="true" />
          Bộ lọc điều phối
        </div>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <div>
            <label htmlFor="coord-campus" className="mb-1 block text-xs font-medium text-slate-500">Cơ sở</label>
            <select id="coord-campus" value={campusId} onChange={(e) => setCampusId(e.target.value)} className="min-h-10 w-full rounded-lg border border-slate-300 bg-transparent px-3 dark:border-slate-700">
              <option value="">Tất cả cơ sở</option>
              {(campusesQuery.data ?? []).map((campus) => <option key={campus.id} value={campus.id}>{campus.name}</option>)}
            </select>
            {campusesQuery.isError && <button type="button" onClick={() => { void campusesQuery.refetch(); }} className="text-xs text-rose-600">Tải lại danh sách cơ sở</button>}
          </div>
          <div>
            <label htmlFor="coord-date" className="mb-1 block text-xs font-medium text-slate-500">Ngày học</label>
            <input id="coord-date" type="date" value={date} onChange={(e) => setDate(e.target.value)} className="min-h-10 w-full rounded-lg border border-slate-300 bg-transparent px-3 py-1.5 text-sm dark:border-slate-700" />
          </div>
          <div>
            <label htmlFor="coord-status" className="mb-1 block text-xs font-medium text-slate-500">Trạng thái</label>
            <select id="coord-status" value={status} onChange={(e) => setStatus(e.target.value)} className="min-h-10 w-full rounded-lg border border-slate-300 bg-transparent px-3 py-1.5 text-sm dark:border-slate-700">
              <option value="">Tất cả</option>
              <option value="PENDING">PENDING</option>
              <option value="NEEDS_REVISION">NEEDS_REVISION</option>
              <option value="APPROVED">APPROVED</option>
              <option value="CANCELLED">Đã rút</option>
            </select>
          </div>
        </div>
      </BentoCard>

      {requestsQuery.isLoading ? (
        <BentoCard>Đang tải danh sách yêu cầu...</BentoCard>
      ) : requestsQuery.isError ? (
        <BentoCard><p role="alert" className="text-sm text-rose-600">Không thể tải yêu cầu.</p><button type="button" onClick={() => { void requestsQuery.refetch(); }} className="min-h-10 text-sm text-blue-600">Thử lại</button></BentoCard>
      ) : requests.length === 0 ? (
        <BentoCard className="text-center text-sm text-slate-500">Không có yêu cầu phù hợp.</BentoCard>
      ) : (
        <div className="space-y-3">
          {requests.map((r) => (
            <BentoCard key={r.id} className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="font-bold">{r.classCode}</span>
                  <StatusBadge status={r.status} />
                </div>
                <p className="text-sm">{r.reason}</p>
                {r.claimedByName && <p className="text-xs font-semibold text-blue-600">{canWithdrawRequest(r.status) ? "Đang xử lý bởi" : "Người xử lý"} {r.claimedByName}</p>}
                <p className="text-xs text-slate-500">
                  {r.campusName} • {workflowTime(r.startTime)} – {workflowTime(r.endTime)} • Phòng: <strong>{r.currentRoomCode}</strong> • Sĩ số: <strong>{r.studentCount}</strong>
                </p>
              </div>
              <button
                type="button"
                onClick={() => { void openRequest(r.id).catch((error: unknown) => setActionError(error instanceof Error ? error.message : "Không thể mở yêu cầu")); }}
                className="min-h-10 shrink-0 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white hover:bg-blue-700"
              >
                Xem & Xử lý
              </button>
            </BentoCard>
          ))}
        </div>
      )}

      <dialog ref={dialogRef} aria-labelledby="coord-modal-title" className="m-auto w-[calc(100%-2rem)] max-w-2xl rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100">
        {detail && (
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-2">
              <h1 id="coord-modal-title" className="text-lg font-bold">Xử lý yêu cầu — {detail.classCode}</h1>
              <StatusBadge status={detail.status} />
            </div>

            <div className="space-y-1 rounded-lg bg-slate-50 p-3 text-sm dark:bg-slate-800">
              <p>Giảng viên: {detail.requesterName} · {detail.campusName}</p>
              <p>Buổi học: {workflowTime(detail.startTime)} – {workflowTime(detail.endTime)}</p>
              <p>Phòng hiện tại: {detail.currentRoomCode} · Sĩ số: {detail.studentCount}</p>
              <p>Lý do: {detail.reason}</p>
              <p>Thiết bị: {detail.requiredFeatures.join(", ") || "Không có yêu cầu bắt buộc"}</p>
              <p className="font-semibold">{detail.claimedByName ? `${canWithdrawRequest(detail.status) ? "Đang xử lý bởi" : "Người xử lý"} ${detail.claimedByName}` : "Chưa có người nhận xử lý"}</p>
              {canWithdrawRequest(detail.status) && (!detail.claimedBy || detail.claimedBy === userId) && (
                <button type="button" disabled={claimMutation.isPending || approveMutation.isPending || revisionMutation.isPending} onClick={() => claimMutation.mutate({ id: detail.id, action: detail.claimedBy ? "release" : "claim" })} className="min-h-10 rounded-lg border border-blue-300 px-3 font-semibold text-blue-600 disabled:opacity-50">
                  {detail.claimedBy ? "Trả lại yêu cầu" : "Nhận xử lý"}
                </button>
              )}
            </div>
            <section className="space-y-2 text-xs">
              <h2 className="font-bold">Lịch sử xử lý</h2>
              {detail.events.map((event) => <p key={event.id}><time dateTime={event.createdAt}>{workflowTime(event.createdAt)}</time> — <strong>{event.actorName}</strong> ({event.action}): {event.comment}{event.toStatus && ` · ${event.fromStatus ? `${event.fromStatus} → ` : ""}${event.toStatus}`}</p>)}
            </section>
            {detailQuery.isError && <p role="alert" className="text-xs text-rose-600">Không thể làm mới chi tiết yêu cầu.</p>}

            {canProcessRequest(detail, userId) && (
              <>
                <div className="space-y-2">
                  <h2 className="text-sm font-bold">Phòng trống phù hợp</h2>
                  {roomsQuery.isLoading ? (
                    <p className="text-xs text-slate-500">Đang tra cứu...</p>
                  ) : (roomsQuery.data ?? []).length === 0 ? (
                    <p className="rounded-lg border border-amber-300 bg-amber-50 p-3 text-xs text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
                      Không có phòng trống phù hợp điều kiện.
                    </p>
                  ) : (
                    <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                      {(roomsQuery.data ?? []).map((rm) => (
                        <button
                          key={rm.id}
                          type="button"
                          onClick={() => setSelectedRoom(rm)}
                          className={`rounded-xl border p-3 text-left text-xs ${
                            selectedRoom?.id === rm.id
                              ? "border-blue-600 bg-blue-50 dark:bg-blue-950/50"
                              : "border-slate-200 dark:border-slate-800"
                          }`}
                        >
                          <div className="flex items-center justify-between font-bold">
                            <span>{rm.code}</span>
                            <div className="flex items-center gap-1.5">
                              {rm.score !== undefined && (
                                <span className="rounded bg-[#315CF5]/10 px-1.5 py-0.5 text-[10px] font-bold text-[#315CF5]">
                                  Score {rm.score}
                                </span>
                              )}
                              <span>{rm.capacity} chỗ</span>
                            </div>
                          </div>
                          <p className="text-slate-500">{rm.building}, {rm.floor}</p>
                          {rm.matchReasons && rm.matchReasons.length > 0 && (
                            <p className="mt-1 text-[10px] text-emerald-700 dark:text-emerald-300">
                              {rm.matchReasons.join(" • ")}
                            </p>
                          )}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {selectedRoom && (
                  <div className="rounded-xl border border-emerald-300 bg-emerald-50 p-3 text-xs dark:border-emerald-800 dark:bg-emerald-950/40">
                    <p className="font-bold">
                      Xác nhận đổi {detail.classCode} từ {detail.currentRoomCode} → {selectedRoom.code}
                    </p>
                    <button
                      type="button"
                      disabled={approveMutation.isPending || claimMutation.isPending}
                      onClick={() => approveMutation.mutate({ requestId: detail.id, targetRoomId: selectedRoom.id })}
                      className="mt-2 inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-1.5 font-semibold text-white"
                    >
                      <CheckCircle2 className="h-4 w-4" /> Xác nhận duyệt
                    </button>
                  </div>
                )}

                <div className="space-y-2 border-t border-slate-200 pt-3 dark:border-slate-800">
                  <label htmlFor="rev-note" className="block text-xs font-semibold">Yêu cầu giảng viên bổ sung</label>
                  <div className="flex flex-col gap-2 sm:flex-row">
                    <input
                      id="rev-note"
                      value={revisionComment}
                      onChange={(e) => setRevisionComment(e.target.value)}
                      placeholder="Nhập lý do yêu cầu bổ sung..."
                      className="min-h-10 flex-1 rounded-lg border border-slate-300 bg-transparent px-3 py-1.5 text-xs dark:border-slate-700"
                    />
                    <button
                      type="button"
                      disabled={revisionMutation.isPending || claimMutation.isPending || revisionComment.trim().length < 3}
                      onClick={() => revisionMutation.mutate({ requestId: detail.id, comment: revisionComment })}
                      className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-lg bg-rose-600 px-3 py-1.5 text-xs font-semibold text-white disabled:opacity-50"
                    >
                      <MessageSquareWarning className="h-4 w-4" /> Yêu cầu bổ sung
                    </button>
                  </div>
                </div>
              </>
            )}

            {actionError && <p role="alert" className="text-xs text-rose-500">{actionError}</p>}
            <div className="flex justify-end">
              <button type="button" onClick={() => dialogRef.current?.close()} className="min-h-10 rounded-lg border px-4 py-2 text-xs font-semibold dark:border-slate-700">Đóng</button>
            </div>
          </div>
        )}
      </dialog>
    </div>
  );
}
