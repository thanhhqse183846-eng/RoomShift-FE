import { useEffect, useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MotionConfig } from "motion/react";
import { Building2, LogOut, Moon, Sun } from "lucide-react";
import { apiFetch, getToken, setToken, type User } from "@/lib/api";
import { LoginPage } from "@/features/auth/LoginPage";
import { LecturerDashboard } from "@/features/lecturer/LecturerDashboard";
import { CoordinatorDashboard } from "@/features/coordinator/CoordinatorDashboard";
import { StudentDashboard } from "@/features/student/StudentDashboard";
import { AdminDashboard } from "@/features/admin/AdminDashboard";

const queryClient = new QueryClient();

function AppShell() {
  const [user, setUser] = useState<User | null>(null);
  const [checking, setChecking] = useState(true);
  const [dark, setDark] = useState(false);

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
  }, [dark]);

  useEffect(() => {
    if (!getToken()) {
      setChecking(false);
      return;
    }
    apiFetch<User>("/auth/me")
      .then(setUser)
      .catch(() => setToken(null))
      .finally(() => setChecking(false));
  }, []);

  if (checking) {
    return <div className="flex min-h-screen items-center justify-center text-sm text-slate-500">Đang kiểm tra phiên...</div>;
  }

  if (!user) {
    return <LoginPage onLogin={setUser} />;
  }

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950">
      <header className="sticky top-0 z-10 border-b border-slate-200/80 bg-white/90 backdrop-blur dark:border-slate-800 dark:bg-slate-900/90">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-blue-600 text-white">
              <Building2 className="h-5 w-5" aria-hidden="true" />
            </div>
            <div>
              <h1 className="text-sm font-bold tracking-tight">RoomShift 2.0</h1>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                {user.name} • <span className="font-semibold text-blue-600 dark:text-blue-400">{user.role}</span>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              aria-label={dark ? "Chuyển sang giao diện sáng" : "Chuyển sang giao diện tối"}
              onClick={() => setDark((d) => !d)}
              className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-lg border border-slate-300 dark:border-slate-700"
            >
              {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={() => {
                setToken(null);
                setUser(null);
              }}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold dark:border-slate-700"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              Đăng xuất
            </button>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6">
        {user.role === "LECTURER" && <LecturerDashboard />}
        {user.role === "COORDINATOR" && <CoordinatorDashboard />}
        {user.role === "STUDENT" && <StudentDashboard />}
        {user.role === "ADMIN" && <AdminDashboard />}
      </main>
    </div>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <MotionConfig reducedMotion="user">
        <AppShell />
      </MotionConfig>
    </QueryClientProvider>
  );
}
