import { useState, type ReactNode } from "react";
import {
  Bell,
  Building2,
  ChevronLeft,
  ChevronRight,
  LogOut,
  Menu,
  Moon,
  Sun,
  X,
} from "lucide-react";
import type { User } from "@/lib/api";

export interface NavItem {
  id: string;
  label: string;
  icon: ReactNode;
}

export function AppShell({
  user,
  navItems,
  activeNav,
  onSelectNav,
  unreadCount = 0,
  dark,
  onToggleDark,
  onLogout,
  children,
}: {
  user: User;
  navItems: NavItem[];
  activeNav: string;
  onSelectNav: (id: string) => void;
  unreadCount?: number;
  dark: boolean;
  onToggleDark: () => void;
  onLogout: () => void;
  children: ReactNode;
}) {
  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const activeLabel = navItems.find((n) => n.id === activeNav)?.label ?? "Workspace";

  return (
    <div className="flex min-h-screen bg-[#F4F6FA] text-[#111827] dark:bg-slate-950 dark:text-slate-100">
      {/* Desktop Collapsible Sidebar */}
      <aside
        className={`hidden border-r border-slate-200/80 bg-[#14213D] text-white transition-all md:flex md:flex-col ${
          collapsed ? "w-18" : "w-64"
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-white/10 px-4">
          <div className="flex items-center gap-2.5 overflow-hidden">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#315CF5] text-white shadow-sm">
              <Building2 className="h-5 w-5" aria-hidden="true" />
            </div>
            {!collapsed && (
              <div className="truncate">
                <span className="font-display block text-sm font-bold tracking-tight">RoomShift 3.0</span>
                <span className="block text-[11px] text-slate-300">Smart Campus</span>
              </div>
            )}
          </div>
          <button
            type="button"
            aria-label={collapsed ? "Mở rộng sidebar" : "Thu gọn sidebar"}
            onClick={() => setCollapsed((c) => !c)}
            className="rounded-lg p-1.5 text-slate-300 hover:bg-white/10 hover:text-white"
          >
            {collapsed ? <ChevronRight className="h-4 w-4" /> : <ChevronLeft className="h-4 w-4" />}
          </button>
        </div>

        <nav aria-label="Primary navigation" className="flex-1 space-y-1 p-3">
          {navItems.map((item) => {
            const active = item.id === activeNav;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectNav(item.id)}
                className={`flex min-h-11 w-full items-center gap-3 rounded-xl px-3 py-2 text-left text-sm font-medium transition ${
                  active
                    ? "bg-[#315CF5] text-white shadow-xs"
                    : "text-slate-300 hover:bg-white/10 hover:text-white"
                }`}
              >
                <span className="shrink-0">{item.icon}</span>
                {!collapsed && <span className="truncate">{item.label}</span>}
              </button>
            );
          })}
        </nav>

        <div className="border-t border-white/10 p-3">
          <div className="rounded-xl bg-white/5 px-3 py-2 text-xs">
            {!collapsed && (
              <>
                <p className="truncate font-semibold text-white">{user.name}</p>
                <p className="truncate font-mono text-[11px] text-blue-300">{user.role}</p>
              </>
            )}
          </div>
        </div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 flex md:hidden">
          <div className="fixed inset-0 bg-slate-950/60" onClick={() => setMobileOpen(false)} />
          <aside className="relative z-50 flex w-64 flex-col bg-[#14213D] text-white">
            <div className="flex h-16 items-center justify-between border-b border-white/10 px-4">
              <span className="font-display text-sm font-bold">RoomShift 3.0</span>
              <button type="button" aria-label="Đóng menu" onClick={() => setMobileOpen(false)} className="p-2">
                <X className="h-5 w-5" />
              </button>
            </div>
            <nav className="flex-1 space-y-1 p-3">
              {navItems.map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onSelectNav(item.id);
                    setMobileOpen(false);
                  }}
                  className={`flex min-h-11 w-full items-center gap-3 rounded-xl px-3 py-2 text-sm font-medium ${
                    item.id === activeNav ? "bg-[#315CF5] text-white" : "text-slate-300 hover:bg-white/10"
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              ))}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Area */}
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-3 border-b border-slate-200/80 bg-white/90 px-4 backdrop-blur dark:border-slate-800 dark:bg-slate-900/90 sm:px-6">
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Mở menu điều hướng"
              onClick={() => setMobileOpen(true)}
              className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-lg border border-slate-200 md:hidden dark:border-slate-700"
            >
              <Menu className="h-5 w-5" />
            </button>
            <nav aria-label="Breadcrumb" className="flex items-center gap-2 text-xs sm:text-sm">
              <span className="font-semibold text-slate-500 dark:text-slate-400">RoomShift</span>
              <span className="text-slate-400">/</span>
              <span className="font-bold text-[#14213D] dark:text-white">{activeLabel}</span>
            </nav>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative inline-flex min-h-10 min-w-10 items-center justify-center rounded-lg border border-slate-200 px-2.5 dark:border-slate-700" aria-label={`Thông báo chưa đọc: ${unreadCount}`}>
              <Bell className="h-4 w-4 text-slate-600 dark:text-slate-300" aria-hidden="true" />
              {unreadCount > 0 && (
                <span className="ml-1.5 rounded-full bg-[#315CF5] px-1.5 py-0.5 text-[10px] font-bold text-white">
                  {unreadCount}
                </span>
              )}
            </div>
            <button
              type="button"
              aria-label={dark ? "Chuyển giao diện sáng" : "Chuyển giao diện tối"}
              onClick={onToggleDark}
              className="inline-flex min-h-10 min-w-10 items-center justify-center rounded-lg border border-slate-200 dark:border-slate-700"
            >
              {dark ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
            </button>
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex min-h-10 items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold hover:bg-slate-100 dark:border-slate-700 dark:hover:bg-slate-800"
            >
              <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Đăng xuất</span>
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-6xl flex-1 p-4 sm:p-6">{children}</main>
      </div>
    </div>
  );
}
