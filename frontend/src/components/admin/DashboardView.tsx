import { useDashboard } from "@/hooks/useAdminData";
import {
  MessageSquareText,
  Smile,
  Wrench,
  UserPlus,
  Clock,
  AlertCircle,
} from "lucide-react";

const statConfig = [
  { key: "totalConversations", label: "总对话数", icon: MessageSquareText, format: (v: number) => v.toLocaleString() },
  { key: "satisfactionRate", label: "满意率", icon: Smile, format: (v: number) => `${(v * 100).toFixed(1)}%` },
  { key: "toolSuccessRate", label: "工具成功率", icon: Wrench, format: (v: number) => `${(v * 100).toFixed(1)}%` },
  { key: "handoffRate", label: "转人工率", icon: UserPlus, format: (v: number) => `${(v * 100).toFixed(1)}%` },
  { key: "avgResponseTime", label: "平均响应", icon: Clock, format: (v: number) => `${v.toFixed(1)}s` },
];

export function DashboardView() {
  const { data, isLoading, error } = useDashboard();

  if (isLoading) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <p className="text-sm text-surface-400">加载中...</p>
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <p className="text-sm text-error">加载仪表盘数据失败</p>
      </div>
    );
  }

  const { stats, pendingHandoffs } = data;

  return (
    <div className="flex-1 overflow-y-auto scrollbar-thin p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-bold text-surface-800 font-display">仪表盘</h1>
        <span className="text-xs text-surface-400">{new Date().toLocaleDateString("zh-CN")}</span>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-5 gap-3">
        {statConfig.map((cfg) => {
          const value = stats[cfg.key as keyof typeof stats] as number;
          return (
            <div
              key={cfg.key}
              className="rounded-xl border border-surface-200 bg-white p-4
                         hover:shadow-sm transition-shadow"
            >
              <div className="flex items-center gap-2 mb-2">
                <cfg.icon size={16} className="text-primary-500" />
                <span className="text-xs text-surface-400">{cfg.label}</span>
              </div>
              <p className="text-2xl font-bold text-surface-800 font-display">
                {cfg.format(value)}
              </p>
            </div>
          );
        })}
      </div>

      {/* Charts placeholder */}
      <div className="grid grid-cols-2 gap-4">
        <div className="rounded-xl border border-surface-200 bg-white p-4 h-64 flex items-center justify-center">
          <p className="text-sm text-surface-400">对话量趋势（需后端数据接入）</p>
        </div>
        <div className="rounded-xl border border-surface-200 bg-white p-4 h-64 flex items-center justify-center">
          <p className="text-sm text-surface-400">意图分布（需后端数据接入）</p>
        </div>
      </div>

      {/* Pending handoffs */}
      {pendingHandoffs.length > 0 && (
        <div className="rounded-xl border border-surface-200 bg-white overflow-hidden">
          <div className="flex items-center gap-2 px-4 py-3 border-b border-surface-100">
            <AlertCircle size={15} className="text-warning" />
            <h2 className="text-sm font-semibold text-surface-700">
              待处理转人工请求 ({pendingHandoffs.length})
            </h2>
          </div>
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-surface-100 text-surface-400">
                <th className="text-left px-4 py-2 font-medium">#</th>
                <th className="text-left px-4 py-2 font-medium">时间</th>
                <th className="text-left px-4 py-2 font-medium">用户</th>
                <th className="text-left px-4 py-2 font-medium">问题摘要</th>
                <th className="text-right px-4 py-2 font-medium">操作</th>
              </tr>
            </thead>
            <tbody>
              {pendingHandoffs.map((item, i) => (
                <tr key={item.id} className="border-b border-surface-50 hover:bg-surface-50">
                  <td className="px-4 py-2 text-surface-400">{i + 1}</td>
                  <td className="px-4 py-2 text-surface-600">{item.timestamp}</td>
                  <td className="px-4 py-2 text-surface-700 font-medium">{item.userName}</td>
                  <td className="px-4 py-2 text-surface-500">{item.summary}</td>
                  <td className="px-4 py-2 text-right">
                    <button className="text-xs text-primary-600 hover:text-primary-700 font-medium">
                      接管
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
