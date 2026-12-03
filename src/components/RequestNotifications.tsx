import { useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { apiFetch, type NotificationView } from "@/lib/api";
import { workflowTime } from "@/lib/request-workflow";
import { BentoCard } from "@/components/ui/bento";

export function RequestNotifications({ userId, onOpen }: { userId: string; onOpen: (id: string) => Promise<void> }) {
  const qc = useQueryClient();
  const [error, setError] = useState<string | null>(null);
  const queryKey = ["workflow-notifications", userId];
  const query = useQuery({ queryKey, queryFn: () => apiFetch<NotificationView[]>("/notifications"), refetchInterval: 10_000 });
  const read = useMutation({
    mutationFn: (id: string) => apiFetch(`/notifications/${id}/read`, { method: "POST" }),
    onSuccess: () => { void qc.invalidateQueries({ queryKey }); },
    onError: (err) => setError(err instanceof Error ? err.message : "Không thể cập nhật thông báo"),
  });
  const notifications = (query.data ?? []).filter((n) => n.requestId);
  return (
    <BentoCard>
      <h2 className="text-sm font-bold">Thông báo yêu cầu ({notifications.filter((n) => !n.readAt).length} chưa đọc)</h2>
      {query.isLoading && <p className="mt-2 text-xs text-slate-500">Đang tải thông báo...</p>}
      {query.isError && <button type="button" onClick={() => { void query.refetch(); }} className="mt-2 text-xs text-rose-600">Không tải được thông báo — Thử lại</button>}
      {!query.isLoading && !query.isError && notifications.length === 0 && <p className="mt-2 text-xs text-slate-500">Chưa có thông báo yêu cầu.</p>}
      <ul className="mt-2 space-y-2">
        {notifications.slice(0, 10).map((n) => (
          <li key={n.id} className="rounded-lg border border-slate-200 p-3 text-xs dark:border-slate-700">
            <p className={n.readAt ? "font-medium" : "font-bold"}>{n.title}</p>
            <p>{n.message}</p>
            <time className="text-slate-500" dateTime={n.createdAt}>{workflowTime(n.createdAt)}</time>
            <div className="mt-1 flex gap-3">
              <button type="button" onClick={() => { setError(null); void onOpen(n.requestId!).catch((err: unknown) => setError(err instanceof Error ? err.message : "Không thể mở yêu cầu")); }} className="min-h-9 font-semibold text-blue-600">Xem yêu cầu</button>
              {!n.readAt && <button type="button" disabled={read.isPending} onClick={() => read.mutate(n.id)} className="min-h-9 text-slate-600 dark:text-slate-300">Đánh dấu đã đọc</button>}
            </div>
          </li>
        ))}
      </ul>
      {error && <p role="alert" className="mt-2 text-xs text-rose-600">{error}</p>}
    </BentoCard>
  );
}
