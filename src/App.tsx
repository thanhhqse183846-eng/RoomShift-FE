import { useEffect, useState } from "react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MotionConfig } from "motion/react";
import {
  Activity,
  BarChart3,
  Building2,
  Calendar,
  FileSpreadsheet,
  LayoutDashboard,
} from "lucide-react";
import { apiFetch, getToken, setToken, type User } from "@/lib/api";
import { AppShell, type NavItem } from "@/components/layout/AppShell";
import { LoginPage } from "@/features/auth/LoginPage";
import { LecturerDashboard } from "@/features/lecturer/LecturerDashboard";
import { CoordinatorDashboard } from "@/features/coordinator/CoordinatorDashboard";
import { StudentDashboard } from "@/features/student/StudentDashboard";
import { AdminDashboard } from "@/features/admin/AdminDashboard";

const queryClient = new QueryClient();

function getNavForRole(role: User["role"]): NavItem[] {
  switch (role) {
    case "LECTURER":
      return [{ id: "workspace", label: "Lịch giảng & Yêu cầu", icon: <Calendar className="h-4 w-4" /> }];
    case "COORDINATOR":
      return [{ id: "operations", label: "Điều phối phòng", icon: <LayoutDashboard className="h-4 w-4" /> }];
    case "STUDENT":
      return [{ id: "portal", label: "Lịch học & Bản đồ", icon: <Building2 className="h-4 w-4" /> }];
    case "ADMIN":
      return [
        { id: "overview", label: "Tổng quan hệ thống", icon: <LayoutDashboard className="h-4 w-4" /> },
        { id: "analytics", label: "Phân tích & Báo cáo", icon: <BarChart3 className="h-4 w-4" /> },
        { id: "rooms", label: "Danh mục phòng", icon: <Building2 className="h-4 w-4" /> },
        { id: "import", label: "Import CSV", icon: <FileSpreadsheet className="h-4 w-4" /> },
        { id: "audit", label: "Audit Logs", icon: <Activity className="h-4 w-4" /> },
      ];
  }
}

function AppContent() {
  const [user, setUser] = useState<User | null>(null);
  const [checking, setChecking] = useState(true);
  const [dark, setDark] = useState(false);
  const [activeNav, setActiveNav] = useState("overview");

  useEffect(() => {
    document.documentElement.classList.toggle("dark", dark);
  }, [dark]);

  useEffect(() => {
    if (!getToken()) {
      setChecking(false);
      return;
    }
    apiFetch<User>("/auth/me")
      .then((u) => {
        setUser(u);
        setActiveNav(getNavForRole(u.role)[0]?.id ?? "overview");
      })
      .catch(() => setToken(null))
      .finally(() => setChecking(false));
  }, []);

  if (checking) {
    return (
      <div className="flex min-h-screen items-center justify-center text-sm text-slate-500">
        Đang kiểm tra phiên đăng nhập...
      </div>
    );
  }

  if (!user) {
    return (
      <LoginPage
        onLogin={(u) => {
          setUser(u);
          setActiveNav(getNavForRole(u.role)[0]?.id ?? "overview");
        }}
      />
    );
  }

  const navItems = getNavForRole(user.role);

  return (
    <AppShell
      user={user}
      navItems={navItems}
      activeNav={activeNav}
      onSelectNav={setActiveNav}
      dark={dark}
      onToggleDark={() => setDark((d) => !d)}
      onLogout={() => {
        setToken(null);
        setUser(null);
      }}
    >
      {user.role === "LECTURER" && <LecturerDashboard />}
      {user.role === "COORDINATOR" && <CoordinatorDashboard />}
      {user.role === "STUDENT" && <StudentDashboard />}
      {user.role === "ADMIN" && <AdminDashboard activeTab={activeNav} />}
    </AppShell>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <MotionConfig reducedMotion="user">
        <AppContent />
      </MotionConfig>
    </QueryClientProvider>
  );
}
