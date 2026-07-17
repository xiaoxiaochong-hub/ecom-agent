import { Package, Target, Brain } from "lucide-react";
import type { OrderInfo, IntentInfo, MemoryInfo } from "@/types/agent";

interface Props {
  order: OrderInfo | null;
  intent: IntentInfo | null;
  memory: MemoryInfo | null;
}

export function ContextPanel({ order, intent, memory }: Props) {
  const hasContent = order || intent || memory;
  if (!hasContent) return null;

  return (
    <aside className="w-64 shrink-0 border-l border-surface-200 bg-white overflow-y-auto scrollbar-thin p-4 space-y-4">
      <h3 className="text-xs font-semibold text-surface-400 uppercase tracking-wider">
        会话上下文
      </h3>

      {intent && (
        <div className="space-y-1.5">
          <div className="flex items-center gap-1.5">
            <Target size={13} className="text-primary-500" />
            <span className="text-xs font-medium text-surface-500">当前意图</span>
          </div>
          <div className="px-2.5 py-1.5 rounded-lg bg-primary-50 text-primary-700 text-xs font-medium">
            {intent.label}
          </div>
          <div className="flex items-center gap-1.5">
            <div className="flex-1 h-1.5 rounded-full bg-surface-100">
              <div
                className="h-full rounded-full bg-primary-500 transition-all"
                style={{ width: `${Math.round(intent.confidence * 100)}%` }}
              />
            </div>
            <span className="text-[10px] text-surface-400">
              {Math.round(intent.confidence * 100)}%
            </span>
          </div>
        </div>
      )}

      {order && (
        <div className="space-y-1.5">
          <div className="flex items-center gap-1.5">
            <Package size={13} className="text-primary-500" />
            <span className="text-xs font-medium text-surface-500">关联订单</span>
          </div>
          <div className="p-2.5 rounded-lg bg-surface-50 space-y-1 text-xs">
            <p className="font-medium text-surface-700">{order.orderId}</p>
            <p className="text-surface-500">状态: {order.status}</p>
            <p className="text-surface-500">
              金额: ¥{order.amount.toFixed(2)}
            </p>
            <div className="border-t border-surface-200 pt-1 mt-1">
              {order.items.map((item, i) => (
                <p key={i} className="text-surface-500 truncate">
                  {item.name} × {item.quantity}
                </p>
              ))}
            </div>
          </div>
        </div>
      )}

      {memory && (
        <div className="space-y-1.5">
          <div className="flex items-center gap-1.5">
            <Brain size={13} className="text-primary-500" />
            <span className="text-xs font-medium text-surface-500">用户记忆</span>
          </div>
          <div className="space-y-1">
            {memory.preferences.length > 0 && (
              <div className="text-xs">
                <span className="text-surface-400">偏好: </span>
                {memory.preferences.join("、")}
              </div>
            )}
            {memory.recentIssues.length > 0 && (
              <div className="text-xs">
                <span className="text-surface-400">历史问题: </span>
                {memory.recentIssues.join("、")}
              </div>
            )}
          </div>
        </div>
      )}
    </aside>
  );
}
