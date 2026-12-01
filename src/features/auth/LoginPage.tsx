import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Building2, LogIn } from "lucide-react";
import { apiFetch, LoginFormSchema, setToken, type User } from "@/lib/api";
import { BentoCard } from "@/components/ui/bento";

const DEMO_ACCOUNTS = [
  { label: "Giảng viên 1", email: "lecturer1@roomshift.edu.vn", role: "LECTURER" },
  { label: "Điều phối viên 1", email: "coordinator1@roomshift.edu.vn", role: "COORDINATOR" },
  { label: "Sinh viên 1 (SE1801)", email: "student1@roomshift.edu.vn", role: "STUDENT" },
  { label: "Quản trị viên (Admin)", email: "admin@roomshift.edu.vn", role: "ADMIN" },
];

export function LoginPage({ onLogin }: { onLogin: (user: User) => void }) {
  const [serverError, setServerError] = useState<string | null>(null);
  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm({
    resolver: zodResolver(LoginFormSchema),
    defaultValues: { email: "lecturer1@roomshift.edu.vn", password: "RoomShift@2026" },
  });

  async function onSubmit(values: { email: string; password: string }) {
    setServerError(null);
    try {
      const res = await apiFetch<{ accessToken: string; user: User }>("/auth/login", {
        method: "POST",
        body: JSON.stringify(values),
      });
      setToken(res.accessToken);
      onLogin(res.user);
    } catch (err) {
      setServerError(err instanceof Error ? err.message : "Đăng nhập thất bại");
    }
  }

  return (
    <main className="mx-auto flex min-h-screen max-w-md flex-col justify-center px-4 py-10">
      <BentoCard className="p-6 sm:p-8">
        <div className="mb-6 flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-600 text-white">
            <Building2 className="h-6 w-6" aria-hidden="true" />
          </div>
          <div>
            <h1 className="text-xl font-bold tracking-tight">RoomShift 2.0</h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">Enterprise Classroom Coordination</p>
          </div>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label htmlFor="email" className="mb-1 block text-sm font-medium">
              Email trường <span className="text-rose-500">*</span>
            </label>
            <input
              id="email"
              type="email"
              autoComplete="username"
              {...register("email")}
              className="min-h-11 w-full rounded-lg border border-slate-300 bg-transparent px-3 py-2 text-sm dark:border-slate-700"
            />
            {errors.email && <p className="mt-1 text-xs text-rose-500">{errors.email.message}</p>}
          </div>

          <div>
            <label htmlFor="password" className="mb-1 block text-sm font-medium">
              Mật khẩu <span className="text-rose-500">*</span>
            </label>
            <input
              id="password"
              type="password"
              autoComplete="current-password"
              {...register("password")}
              className="min-h-11 w-full rounded-lg border border-slate-300 bg-transparent px-3 py-2 text-sm dark:border-slate-700"
            />
            {errors.password && <p className="mt-1 text-xs text-rose-500">{errors.password.message}</p>}
          </div>

          {serverError && (
            <div role="alert" aria-live="polite" className="rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-xs text-rose-800 dark:bg-rose-950/60 dark:text-rose-200">
              {serverError}
            </div>
          )}

          <button
            type="submit"
            disabled={isSubmitting}
            className="flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
          >
            <LogIn className="h-4 w-4" aria-hidden="true" />
            <span>{isSubmitting ? "Đang xác thực..." : "Đăng nhập"}</span>
          </button>
        </form>

        <div className="mt-6 border-t border-slate-200 pt-4 dark:border-slate-800">
          <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
            Demo Accounts (RoomShift@2026)
          </p>
          <div className="grid grid-cols-1 gap-1.5">
            {DEMO_ACCOUNTS.map((acc) => (
              <button
                key={acc.email}
                type="button"
                onClick={() => {
                  setValue("email", acc.email);
                  setValue("password", "RoomShift@2026");
                  setServerError(null);
                }}
                className="flex min-h-10 items-center justify-between rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-800/60 dark:hover:bg-slate-800"
              >
                <span>{acc.label}</span>
                <span className="font-mono text-[11px] text-blue-600 dark:text-blue-400">{acc.role}</span>
              </button>
            ))}
          </div>
        </div>
      </BentoCard>
    </main>
  );
}
