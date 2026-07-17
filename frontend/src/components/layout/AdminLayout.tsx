import { Outlet, NavLink, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  MessageSquareText,
  BookOpen,
  Puzzle,
  Settings,
  ChevronLeft,
} from "lucide-react";
import { cn } from "@/lib/utils";

const navItems = [
  { to: "/admin", icon: LayoutDashboard, label: "仪表盘", end: true },
  { to: "/admin/conversations", icon: MessageSquareText, label: "对话历史" },
  { to: "/admin/knowledge", icon: BookOpen, label: "知识库" },
  { to: "/admin/skills", icon: Puzzle, label: "技能模块" },
  { to: "/admin/settings", icon: Settings, label: "系统配置" },
];

export function AdminLayout() {
  const location = useLocation();

  return (
    <div className="flex h-screen overflow-hidden">
      <aside className="w-56 shrink-0 flex flex-col border-r border-surface-200 bg-white">
        <div className="h-14 flex items-center gap-2 px-4 border-b border-surface-200">
          <NavLink
            to="/chat"
            className="flex items-center gap-1.5 text-xs text-surface-500 hover:text-primary-600 transition-colors"
          >
            <ChevronLeft size={14} />
            返回对话
          </NavLink>
        </div>
        <nav className="flex-1 p-3 space-y-1">
          {navItems.map((item) => {
            const isActive = item.end
              ? location.pathname === item.to
              : location.pathname.startsWith(item.to);
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors",
                  isActive
                    ? "bg-primary-50 text-primary-700"
                    : "text-surface-600 hover:bg-surface-100 hover:text-surface-800",
                )}
              >
                <item.icon size={18} />
                {item.label}
              </NavLink>
            );
          })}
        </nav>
      </aside>
      <main className="flex-1 flex flex-col min-w-0 overflow-hidden">
        <Outlet />
      </main>
    </div>
  );
}
