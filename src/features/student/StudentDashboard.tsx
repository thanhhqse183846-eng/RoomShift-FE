import { useRef, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Bell, Calendar, Check, MapPin } from "lucide-react";
import {
  apiFetch,
  type NotificationView,
  type SessionView,
  type StudentSessionDetailView,
} from "@/lib/api";
import { BentoCard } from "@/components/ui/bento";

export function StudentDashboard() {
  const qc = useQueryClient();
  const [detail, setDetail] = useState<StudentSessionDetailView | null>(null);
  const dialogRef = useRef<HTMLDialogElement>(null);

  const sessionsQuery = useQuery({
    queryKey: ["student", "sessions"],
    queryFn: () => apiFetch<SessionView[]>("/student/sessions"),
  });

  const notifsQuery = useQuery({
    queryKey: ["student", "notifications"],
    queryFn: () => apiFetch<NotificationView[]>("/student/notifications"),
  });

  const markReadMutation = useMutation({
    mutationFn: (id: string) => apiFetch<NotificationView>(`/student/notifications/${id}/read`, { method: "PATCH" }),
    onSuccess: () => void qc.invalidateQueries({ queryKey: ["student", "notifications"] }),
  });

  async function openDetail(sessionId: string) {
    const data = await apiFetch<StudentSessionDetailView>(`/student/sessions/${sessionId}`);
    setDetail(data);
    dialogRef.current?.showModal();
  }

  const sessions = sessionsQuery.data ?? [];
  const notifs = notifsQuery.data ?? [];

  return (
    <div className="space-y-6">
      <section className="space-y-3">
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <Bell className="h-5 w-5 text-blue-600" aria-hidden="true" />
          Thông báo đổi phòng ({notifs.filter((n) => !n.readAt).length} chưa đọc)
        </h2>
        {notifs.length === 0 ? (
          <BentoCard className="text-center text-sm text-slate-500">Chưa có thông báo đổi phòng.</BentoCard>
        ) : (
          <div className="space-y-2">
            {notifs.map((n) => (
              <BentoCard key={n.id} className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div>
                  <p className="text-sm font-bold">{n.title}</p>
                  <p className="text-xs text-slate-600 dark:text-slate-300">{n.message}</p>
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => void openDetail(n.sessionId)}
                    className="min-h-10 rounded-lg bg-blue-600 px-3 py-1.5 text-xs font-semibold text-white"
                  >
                    Xem sơ đồ
                  </button>
                  {!n.readAt && (
                    <button
                      type="button"
                      onClick={() => markReadMutation.mutate(n.id)}
                      className="inline-flex min-h-10 items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-semibold dark:border-slate-700"
                    >
                      <Check className="h-3.5 w-3.5" /> Đã đọc
                    </button>
                  )}
                </div>
              </BentoCard>
            ))}
          </div>
        )}
      </section>

      <section className="space-y-3">
        <h2 className="flex items-center gap-2 text-lg font-bold">
          <Calendar className="h-5 w-5 text-blue-600" aria-hidden="true" />
          Lịch học hiện hành
        </h2>
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {sessions.map((s) => (
            <BentoCard key={s.id} className="space-y-3">
              <div className="flex items-start justify-between">
                <div>
                  <span className="text-xs font-bold uppercase text-blue-600">{s.classCode}</span>
                  <h3 className="font-semibold">{s.className}</h3>
                </div>
                {s.changeCount > 0 && (
                  <span className="rounded-full bg-emerald-100 px-2.5 py-0.5 text-xs font-bold text-emerald-900 dark:bg-emerald-950 dark:text-emerald-200">
                    Đã đổi phòng
                  </span>
                )}
              </div>
              <div className="rounded-xl bg-slate-900 p-3 text-white dark:bg-slate-800">
                <p className="text-[11px] uppercase text-slate-400">Phòng hiện hành</p>
                <p className="text-lg font-bold">
                  {s.roomCode} • {s.startTime.slice(11, 16)}–{s.endTime.slice(11, 16)}
                </p>
                <p className="text-xs text-slate-300">{s.startTime.slice(0, 10)} • {s.campusName}</p>
              </div>
              <button
                type="button"
                onClick={() => void openDetail(s.id)}
                className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-lg border border-slate-300 px-3 py-2 text-xs font-semibold dark:border-slate-700"
              >
                <MapPin className="h-4 w-4 text-blue-600" /> Chi tiết & Sơ đồ chỉ đường
              </button>
            </BentoCard>
          ))}
        </div>
      </section>

      <dialog ref={dialogRef} aria-labelledby="stu-modal-title" className="m-auto w-[calc(100%-2rem)] max-w-xl rounded-2xl border border-slate-200 bg-white p-6 shadow-xl dark:border-slate-800 dark:bg-slate-900 dark:text-slate-100">
        {detail && (
          <div className="space-y-4">
            <h1 id="stu-modal-title" className="text-lg font-bold">
              {detail.classCode} — Phòng hiện hành: {detail.currentRoomCode}
            </h1>
            <div className="rounded-xl border border-slate-200 bg-slate-50 p-4 dark:border-slate-800 dark:bg-slate-800/60">
              {detail.mapAsset ? (
                <>
                  <img src={detail.mapAsset.svgOrImageUrl} alt={`Sơ đồ ${detail.currentRoomCode}`} className="w-full rounded-lg bg-white" />
                  <p className="mt-2 text-xs">{detail.mapAsset.directionsText}</p>
                </>
              ) : (
                <p className="text-xs">Chưa có bản đồ chi tiết. Địa chỉ nội bộ: {detail.fallbackLocation}</p>
              )}
            </div>
            <div className="flex justify-end">
              <button type="button" onClick={() => dialogRef.current?.close()} className="min-h-10 rounded-lg border px-4 py-2 text-xs font-semibold dark:border-slate-700">Đóng</button>
            </div>
          </div>
        )}
      </dialog>
    </div>
  );
}
