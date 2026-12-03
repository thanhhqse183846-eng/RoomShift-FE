import type { ReactNode } from "react";
import { motion } from "motion/react";
import { AlertTriangle, CheckCircle2, Clock } from "lucide-react";
import { clsx } from "clsx";

export function BentoCard({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.18, ease: "easeOut" }}
      className={clsx(
        "rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900",
        className
      )}
    >
      {children}
    </motion.div>
  );
}

const STATUS_CFG = {
  PENDING: {
    label: "Đang chờ (PENDING)",
    cls: "border-amber-300 bg-amber-50 text-amber-900 dark:border-amber-700/60 dark:bg-amber-950/60 dark:text-amber-200",
    Icon: Clock,
  },
  NEEDS_REVISION: {
    label: "Cần bổ sung (NEEDS_REVISION)",
    cls: "border-rose-300 bg-rose-50 text-rose-900 dark:border-rose-700/60 dark:bg-rose-950/60 dark:text-rose-200",
    Icon: AlertTriangle,
  },
  APPROVED: {
    label: "Đã duyệt (APPROVED)",
    cls: "border-emerald-300 bg-emerald-50 text-emerald-900 dark:border-emerald-700/60 dark:bg-emerald-950/60 dark:text-emerald-200",
    Icon: CheckCircle2,
  },
  CANCELLED: {
    label: "Đã rút (CANCELLED)",
    cls: "border-slate-300 bg-slate-100 text-slate-700 dark:border-slate-700 dark:bg-slate-800 dark:text-slate-200",
    Icon: AlertTriangle,
  },
} as const;

export function StatusBadge({ status }: { status: keyof typeof STATUS_CFG | string }) {
  const cfg = STATUS_CFG[status as keyof typeof STATUS_CFG] ?? STATUS_CFG.PENDING;
  const Icon = cfg.Icon;
  return (
    <span className={clsx("inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold", cfg.cls)}>
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      <span>{cfg.label}</span>
    </span>
  );
}
