import { NavLink, useLocation } from "react-router-dom";
import { MessageCircle, BarChart3 } from "lucide-react";
import { cn } from "@/lib/utils";

export function Sidebar() {
  const location = useLocation();

  return (
    <aside className="w-14 shrink-0 flex flex-col items-center border-r border-surface-200 bg-white py-3 gap-1">
      {/* Logo */}
      <div className="w-9 h-9 rounded-lg bg-primary-500 flex items-center justify-center mb-2">
        <span className="text-white text-sm font-bold">夕</span>
      </div>

      <NavLink
        to="/chat"
        className={cn(
          "w-9 h-9 rounded-lg flex items-center justify-center transition-colors",
          location.pathname.startsWith("/chat")
            ? "bg-primary-50 text-primary-600"
            : "text-surface-400 hover:bg-surface-100 hover:text-surface-600",
        )}
        title="对话"
      >
        <MessageCircle size={20} />
      </NavLink>

      <NavLink
        to="/admin"
        className={cn(
          "w-9 h-9 rounded-lg flex items-center justify-center transition-colors",
          location.pathname.startsWith("/admin")
            ? "bg-primary-50 text-primary-600"
            : "text-surface-400 hover:bg-surface-100 hover:text-surface-600",
        )}
        title="管理"
      >
        <BarChart3 size={20} />
      </NavLink>
    </aside>
  );
}
