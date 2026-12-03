import { useEffect, useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Calendar, FileEdit, Plus, RefreshCw, Send } from "lucide-react";
import {
  apiFetch,
  ChangeRequestFormSchema,
  type ChangeRequestView,
  type SessionView,
} from "@/lib/api";
import { BentoCard, StatusBadge } from "@/components/ui/bento";
import { RequestNotifications } from "@/components/RequestNotifications";
import { canCreateRequest, canWithdrawRequest, workflowTime } from "@/lib/request-workflow";

const FEATURES = [
  { code: "PROJECTOR", label: "Máy chiếu" },
  { code: "AUDIO", label: "Âm thanh" },
  { code: "COMPUTER_LAB", label: "Phòng máy tính" },
];

export function LecturerDashboard({ userId }: { userId: string }) {
  const qc = useQueryClient();
  const [selectedSession, setSelectedSession] = useState<SessionView | null>(null);
  const [detailReq, setDetailReq] = useState<ChangeRequestView | null>(null);
  const [reqFeatures, setReqFeatures] = useState<string[]>(["PROJECTOR"]);
  const [actionError, setActionError] = useState<string | null>(null);
  const [status, setStatus] = useState("");
  const [now, setNow] = useState(Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 30_000);
    return () => window.clearInterval(timer);
  }, []);
  const createDialogRef = useRef<HTMLDialogElement>(null);
  const detailDialogRef = useRef<HTMLDialogElement>(null);

  const sessionsQuery = useQuery({
    queryKey: ["lecturer", "sessions"],
    queryFn: () => apiFetch<SessionView[]>("/lecturer/sessions"),
  });

  const requestsQuery = useQuery({
    queryKey: ["lecturer", "requests", userId, status],
    queryFn: () => apiFetch<ChangeRequestView[]>(`/lecturer/requests${status ? `?status=${status}` : ""}`),
    refetchInterval: 10_000,
  });

  const form = useForm({
    resolver: zodResolver(ChangeRequestFormSchema),
    defaultValues: { reason: "", studentCount: 40, requiredFeatures: ["PROJECTOR"] },
  });

  const createMutation = useMutation({
    mutationFn: (payload: { sessionId: string; reason: string; studentCount: number; requiredFeatures: string[] }) =>
      apiFetch<ChangeRequestView>("/lecturer/requests", { method: "POST", body: JSON.stringify(payload) }),
    onSuccess: () => {
      createDialogRef.current?.close();
      void qc.invalidateQueries({ queryKey: ["lecturer"] });
    },
    onError: (err) => setActionError(err instanceof Error ? err.message : "Gửi thất bại"),
  });

  const resubmitMutation = useMutation({
    mutationFn: (payload: { id: string; reason: string; studentCount: number; requiredFeatures: string[] }) =>
      apiFetch<ChangeRequestView>(`/lecturer/requests/${payload.id}`, {
        method: "PATCH",
        body: JSON.stringify({
          reason: payload.reason,
          studentCount: payload.studentCount,
          requiredFeatures: payload.requiredFeatures,
        }),
      }),
    onSuccess: () => {
      detailDialogRef.current?.close();
      void qc.invalidateQueries({ queryKey: ["lecturer"] });
    },
    onError: (err) => setActionError(err instanceof Error ? err.message : "Cập nhật thất bại"),
  });

  async function openRequest(id: string) {
    const request = await apiFetch<ChangeRequestView>(`/lecturer/requests/${id}`);
    setDetailReq(request);
    setReqFeatures(request.requiredFeatures);
    form.reset({ reason: request.reason, studentCount: request.studentCount, requiredFeatures: request.requiredFeatures });
    setActionError(null);
    detailDialogRef.current?.showModal();
  }

  const withdrawMutation = useMutation({
    mutationFn: (id: string) => apiFetch<ChangeRequestView>(`/lecturer/requests/${id}/withdraw`, { method: "POST" }),
    onSuccess: () => {
      detailDialogRef.current?.close();
      void qc.invalidateQueries({ queryKey: ["lecturer"] });
    },
    onError: (err) => setActionError(err instanceof Error ? err.message : "Không thể rút yêu cầu"),
  });

  if (sessionsQuery.isLoading || requestsQuery.isLoading) {
    return <BentoCard>Đang tải lịch giảng dạy và yêu cầu...</BentoCard>;
  }

  if (sessionsQuery.isError || requestsQuery.isError) {
    return (
      <BentoCard className="border-rose-300 bg-rose-50 dark:bg-rose-950/40">
        <p className="text-sm font-semibold text-rose-800 dark:text-rose-200">Không thể tải dữ liệu giảng viên.</p>
        <button
          type="button"
          onClick={() => {
            void sessionsQuery.refetch();
            void requestsQuery.refetch();
          }}
          className="mt-3 inline-flex min-h-10 items-center gap-2 rounded-lg bg-rose-700 px-3 py-1.5 text-xs font-semibold text-white"
        >
          <RefreshCw className="h-3.5 w-3.5" /> Thử lại
        </button>
      </BentoCard>
    );
  }

  const sessions = sessionsQuery.data ?? [];
  const requests = requestsQuery.data ?? [];

  return (
    <div className="space-y-6">
      <RequestNotifications userId={userId} onOpen={openRequest} />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <BentoCard>
          <p className="text-xs font-medium text-slate-500">Buổi giảng phụ trách</p>
          <p className="mt-1 text-2xl font-bold">{sessions.length}</p>
        </BentoCard>
        <BentoCard>
          <p className="text-xs font-medium text-slate-500">Yêu cầu đang xử lý</p>
          <p className="mt-1 text-2xl font-bold text-amber-600">
            {requests.filter((r) => canWithdrawRequest(r.status)).length}
          </p>
        </BentoCard>
        <BentoCard>
          <p className="text-xs font-medium text-slate-500">Đã duyệt</p>
          <p className="mt-1 text-2xl font-bold text-emerald-600">
            {requests.filter((r) => r.status === "APPROVED").length}
          </p>
        </BentoCard>
      </div>

      <section className="space-y-3">
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <Calendar className="h-5 w-5 text-blue-600" aria-hidden="true" />
          Lịch giảng dạy
        </h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {sessions.map((s) => (
            <BentoCard key={s.id} className="flex flex-col justify-between gap-3">
              <div>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-xs font-bold uppercase text-blue-600">{s.classCode}</span>
                    <h3 className="font-semibold">{s.className}</h3>
                  </div>
                  <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-bold dark:bg-slate-800">
                    {s.roomCode} ({s.capacity} chỗ)
                  </span>
                </div>
                <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
                  {workflowTime(s.startTime)} – {workflowTime(s.endTime)}
                </p>
                <p className="text-xs text-slate-500">
                  {s.campusName} — {s.building}, {s.floor}
                </p>
              </div>
              {s.openRequestId ? (
                <button
                  type="button"
                  onClick={() => { void openRequest(s.openRequestId!).catch((err: unknown) => setActionError(err instanceof Error ? err.message : "Không thể mở yêu cầu")); }}
                  className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-lg border border-amber-300 bg-amber-50 px-3 py-2 text-xs font-semibold text-amber-900 dark:border-amber-700 dark:bg-amber-950/50 dark:text-amber-200"
                >
                  <FileEdit className="h-4 w-4" /> Đang mở ({s.openRequestStatus}) — Chi tiết
                </button>
              ) : (
                <button
                  type="button"
                  disabled={!canCreateRequest(s, now)}
                  onClick={() => {
                    setSelectedSession(s);
                    setReqFeatures(["PROJECTOR"]);
                    form.reset({ reason: "", studentCount: Math.max(40, s.capacity), requiredFeatures: ["PROJECTOR"] });
                    setActionError(null);
                    createDialogRef.current?.showModal();
                  }}
                  className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-3 py-2 text-xs font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
                >
                  <Plus className="h-4 w-4" /> {canCreateRequest(s, now) ? "Gửi yêu cầu đổi phòng" : "Đã hết hạn gửi yêu cầu"}
                </button>
              )}
              <p className="mt-2 text-xs text-slate-500">Hạn gửi: {workflowTime(s.requestDeadline)}</p>
            </BentoCard>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-bold">Yêu cầu đã gửi</h2>
        <label className="block text-sm">Trạng thái yêu cầu
          <select value={status} onChange={(e) => setStatus(e.target.value)} className="ml-2 rounded-lg border bg-transparent p-2 dark:border-slate-700">
            <option value="">Tất cả</option>
            <option value="PENDING">Đang chờ</option>
            <option value="NEEDS_REVISION">Cần bổ sung</option>
            <option value="APPROVED">Đã duyệt</option>
            <option value="CANCELLED">Đã rút</option>
          </select>
        </label>
        {requests.length === 0 ? (
          <BentoCard className="text-center text-sm text-slate-500">Chưa có yêu cầu nào.</BentoCard>
        ) : (
          <div className="space-y-3">
            {requests.map((r) => (
              <BentoCard key={r.id} className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-bold">{r.classCode}</span>
                    <StatusBadge status={r.status} />
                  </div>
                  <p className="text-sm text-slate-700 dark:text-slate-300">{r.reason}</p>
                  <p className="text-xs text-slate-500">
                    Phòng hiện hành: <strong>{r.currentRoomCode}</strong> • Sĩ số: {r.studentCount}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => { void openRequest(r.id).catch((err: unknown) => setActionError(err instanceof Error ? err.message : "Không thể mở yêu cầu")); }}
                  className="min-h-10 shrink-0 rounded-lg border border-slate-300 px-4 py-2 text-xs font-semibold dark:border-slate-700"
                >
                  Chi tiết / Bổ sung
                </button>
              </BentoCard>
            ))}
          </div>
        )}
      </section>

      <dialog ref={createDialogRef} aria-labelledby="create-title" className="m-auto w-[calc(100%-2rem)] max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100">
        <h1 id="create-title" className="text-lg font-bold">Tạo yêu cầu đổi phòng</h1>
        {selectedSession && (
          <p className="mt-1 text-xs text-slate-500">
            {selectedSession.classCode} • Phòng hiện tại: {selectedSession.roomCode}
          </p>
        )}
        <form
          onSubmit={form.handleSubmit((vals) => {
            if (!selectedSession) return;
            createMutation.mutate({
              sessionId: selectedSession.id,
              reason: vals.reason,
              studentCount: Number(vals.studentCount),
              requiredFeatures: reqFeatures,
            });
          })}
          className="mt-4 space-y-4"
        >
          <div>
            <label htmlFor="c-reason" className="mb-1 block text-sm font-medium">Lý do *</label>
            <textarea id="c-reason" rows={3} {...form.register("reason")} className="w-full rounded-lg border border-slate-300 bg-transparent px-3 py-2 text-sm dark:border-slate-700" />
            {form.formState.errors.reason && <p className="text-xs text-rose-500">{form.formState.errors.reason.message}</p>}
          </div>
          <div>
            <label htmlFor="c-count" className="mb-1 block text-sm font-medium">Sĩ số *</label>
            <input id="c-count" type="number" {...form.register("studentCount")} className="min-h-11 w-full rounded-lg border border-slate-300 bg-transparent px-3 py-2 text-sm dark:border-slate-700" />
            {form.formState.errors.studentCount && <p className="text-xs text-rose-500">{form.formState.errors.studentCount.message}</p>}
          </div>
          <fieldset className="flex flex-wrap gap-3">
            <legend className="mb-1 text-sm font-medium">Thiết bị bắt buộc</legend>
            {FEATURES.map((f) => (
              <label key={f.code} className="inline-flex items-center gap-1.5 text-sm">
                <input
                  type="checkbox"
                  checked={reqFeatures.includes(f.code)}
                  onChange={() =>
                    setReqFeatures((prev) => (prev.includes(f.code) ? prev.filter((x) => x !== f.code) : [...prev, f.code]))
                  }
                />
                {f.label}
              </label>
            ))}
          </fieldset>
          {actionError && <p role="alert" className="text-xs text-rose-500">{actionError}</p>}
          <div className="flex justify-end gap-2">
            <button type="button" onClick={() => createDialogRef.current?.close()} className="min-h-10 rounded-lg border px-4 py-2 text-xs font-semibold dark:border-slate-700">Hủy</button>
            <button type="submit" disabled={createMutation.isPending} className="inline-flex min-h-10 items-center gap-1.5 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white">
              <Send className="h-3.5 w-3.5" /> Gửi yêu cầu
            </button>
          </div>
        </form>
      </dialog>

      <dialog ref={detailDialogRef} aria-labelledby="detail-title" className="m-auto w-[calc(100%-2rem)] max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100">
        {detailReq && (
          <div className="space-y-4">
            <div className="flex items-start justify-between gap-2">
              <h1 id="detail-title" className="text-lg font-bold">{detailReq.classCode}</h1>
              <StatusBadge status={detailReq.status} />
            </div>
            <div className="space-y-1.5 rounded-lg bg-slate-50 p-3 text-xs dark:bg-slate-800/60">
              {detailReq.events.map((ev) => (
                <p key={ev.id}>
                  <time dateTime={ev.createdAt}>{workflowTime(ev.createdAt)}</time> — <strong>{ev.actorName}</strong> ({ev.action}): {ev.comment}
                  {ev.toStatus && <span> · {ev.fromStatus ? `${ev.fromStatus} → ` : ""}{ev.toStatus}</span>}
                </p>
              ))}
            </div>
            {detailReq.status === "NEEDS_REVISION" ? (
              <form
                onSubmit={form.handleSubmit((vals) =>
                  resubmitMutation.mutate({
                    id: detailReq.id,
                    reason: vals.reason,
                    studentCount: Number(vals.studentCount),
                    requiredFeatures: reqFeatures,
                  })
                )}
                className="space-y-3"
              >
                <label htmlFor="r-reason" className="block text-xs font-semibold">Cập nhật lý do</label>
                <textarea id="r-reason" rows={2} {...form.register("reason")} className="w-full rounded-lg border border-slate-300 bg-transparent px-3 py-2 text-sm dark:border-slate-700" />
                <label htmlFor="r-count" className="block text-xs font-semibold">Cập nhật sĩ số</label>
                <input id="r-count" type="number" {...form.register("studentCount")} className="min-h-10 w-full rounded-lg border border-slate-300 bg-transparent px-3 py-2 text-sm dark:border-slate-700" />
                {form.formState.errors.reason && <p className="text-xs text-rose-500">{form.formState.errors.reason.message}</p>}
                {form.formState.errors.studentCount && <p className="text-xs text-rose-500">{form.formState.errors.studentCount.message}</p>}
                <fieldset className="flex flex-wrap gap-3">
                  <legend className="text-xs font-semibold">Cập nhật thiết bị bắt buộc</legend>
                  {FEATURES.map((feature) => (
                    <label key={feature.code} className="text-xs">
                      <input type="checkbox" checked={reqFeatures.includes(feature.code)} onChange={() => setReqFeatures((current) => current.includes(feature.code) ? current.filter((code) => code !== feature.code) : [...current, feature.code])} /> {feature.label}
                    </label>
                  ))}
                </fieldset>
                {actionError && <p role="alert" className="text-xs text-rose-500">{actionError}</p>}
                <div className="flex justify-end gap-2">
                  <button type="button" onClick={() => detailDialogRef.current?.close()} className="min-h-10 rounded-lg border px-4 py-2 text-xs font-semibold dark:border-slate-700">Đóng</button>
                  <button type="submit" disabled={resubmitMutation.isPending || withdrawMutation.isPending} className="min-h-10 rounded-lg bg-blue-600 px-4 py-2 text-xs font-semibold text-white">Gửi lại</button>
                </div>
              </form>
            ) : (
              <div className="flex justify-end">
                <button type="button" onClick={() => detailDialogRef.current?.close()} className="min-h-10 rounded-lg border px-4 py-2 text-xs font-semibold dark:border-slate-700">Đóng</button>
              </div>
            )}
            {canWithdrawRequest(detailReq.status) && (
              <button type="button" disabled={withdrawMutation.isPending || resubmitMutation.isPending} onClick={() => { if (window.confirm("Rút yêu cầu đổi phòng này?")) withdrawMutation.mutate(detailReq.id); }} className="min-h-10 rounded-lg border border-rose-300 px-4 text-xs font-semibold text-rose-700 disabled:opacity-50">
                {withdrawMutation.isPending ? "Đang rút yêu cầu..." : "Rút yêu cầu"}
              </button>
            )}
          </div>
        )}
      </dialog>
      {actionError && <p role="alert" className="text-sm text-rose-600">{actionError}</p>}
    </div>
  );
}
