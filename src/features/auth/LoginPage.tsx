import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Building2, CheckCircle2, LogIn, ShieldCheck } from "lucide-react";
import { apiFetch, LoginFormSchema, setToken, type User } from "@/lib/api";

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
    defaultValues: {
      email: import.meta.env.DEV ? "lecturer1@roomshift.edu.vn" : "",
      password: import.meta.env.DEV ? "RoomShift@2026" : "",
    },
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
    <div className="grid min-h-screen grid-cols-1 lg:grid-cols-12">
      {/* Left Brand Panel (#14213D Deep Navy) */}
      <section className="flex flex-col justify-between bg-[#14213D] p-8 text-white lg:col-span-5 lg:p-12">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#315CF5] text-white shadow-md">
            <Building2 className="h-6 w-6" aria-hidden="true" />
          </div>
          <div>
            <span className="font-display block text-lg font-bold tracking-tight">RoomShift 3.0</span>
            <span className="text-xs text-slate-300">Smart Campus Management Platform</span>
          </div>
        </div>

        <div className="my-10 space-y-6">
          <h1 className="font-display text-3xl font-bold leading-tight tracking-tight sm:text-4xl">
            Điều phối phòng học thông minh & minh bạch theo thời gian thực.
          </h1>
          <p className="text-sm leading-relaxed text-slate-300">
            Nền tảng chuẩn doanh nghiệp cho Giảng viên, Điều phối viên, Sinh viên và Quản trị viên đại học.
          </p>
          <ul className="space-y-3 text-sm text-slate-200">
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-[#315CF5]" aria-hidden="true" />
              <span>Chống trùng lịch đồng thời bằng Pessimistic Locking trên PostgreSQL</span>
            </li>
            <li className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-[#315CF5]" aria-hidden="true" />
              <span>Gợi ý phòng tối ưu theo cơ sở, sức chứa, thiết bị và lịch bảo trì</span>
            </li>
            <li className="flex items-center gap-2.5">
              <ShieldCheck className="h-4 w-4 text-[#315CF5]" aria-hidden="true" />
              <span>Outbox thông báo đúng lớp, Audit Trail & phân quyền RBAC</span>
            </li>
          </ul>
        </div>

        <p className="text-xs text-slate-400">RoomShift Enterprise 3.0 • University Operations</p>
      </section>

      {/* Right Login Form */}
      <main className="flex items-center justify-center bg-[#F4F6FA] p-6 dark:bg-slate-950 lg:col-span-7">
        <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-sm dark:border-slate-800 dark:bg-slate-900 sm:p-8">
          <div className="mb-6">
            <h2 className="font-display text-xl font-bold text-[#111827] dark:text-white">Đăng nhập hệ thống</h2>
            <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
              Sử dụng tài khoản trường để truy cập không gian làm việc theo vai trò.
            </p>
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
                className="min-h-11 w-full rounded-xl border border-slate-300 bg-transparent px-3 py-2 text-sm dark:border-slate-700"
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
                className="min-h-11 w-full rounded-xl border border-slate-300 bg-transparent px-3 py-2 text-sm dark:border-slate-700"
              />
              {errors.password && <p className="mt-1 text-xs text-rose-500">{errors.password.message}</p>}
            </div>

            {serverError && (
              <div role="alert" aria-live="polite" className="rounded-xl border border-rose-300 bg-rose-50 px-3 py-2 text-xs text-rose-800 dark:bg-rose-950/60 dark:text-rose-200">
                {serverError}
              </div>
            )}

            <button
              type="submit"
              disabled={isSubmitting}
              className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#315CF5] px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-60"
            >
              <LogIn className="h-4 w-4" aria-hidden="true" />
              <span>{isSubmitting ? "Đang xác thực..." : "Đăng nhập"}</span>
            </button>
          </form>

          {import.meta.env.DEV && (
            <div className="mt-6 border-t border-slate-200 pt-4 dark:border-slate-800">
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                Dev Quick Access (RoomShift@2026)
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
                    className="flex min-h-10 items-center justify-between rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-800/60 dark:hover:bg-slate-800"
                  >
                    <span>{acc.label}</span>
                    <span className="font-mono text-[11px] text-[#315CF5]">{acc.role}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
