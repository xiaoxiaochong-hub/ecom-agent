import { useState } from "react";
import { useConversations } from "@/hooks/useAdminData";
import { Search, Filter, Eye } from "lucide-react";
import { ConversationDetail } from "./ConversationDetail";
import type { ConversationListItem } from "@/types/admin";

export function ConversationList() {
  const [search, setSearch] = useState("");
  const [intentFilter, setIntentFilter] = useState("");
  const [selectedId, setSelectedId] = useState<string | null>(null);

  const { data, isLoading } = useConversations({
    search: search || undefined,
    intent: intentFilter || undefined,
  });

  return (
    <div className="flex-1 overflow-y-auto scrollbar-thin p-6 space-y-4">
      <h1 className="text-lg font-bold text-surface-800 font-display">对话历史</h1>

      {/* Filters */}
      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-xs">
          <Search size={14} className="absolute left-2.5 top-1/2 -translate-y-1/2 text-surface-400" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="搜索关键词..."
            className="w-full pl-7 pr-3 py-2 text-xs rounded-lg border border-surface-200
                       placeholder:text-surface-400 focus:outline-none focus:border-primary-300"
          />
        </div>
        <select
          value={intentFilter}
          onChange={(e) => setIntentFilter(e.target.value)}
          className="text-xs px-3 py-2 rounded-lg border border-surface-200
                     text-surface-600 focus:outline-none focus:border-primary-300"
        >
          <option value="">全部意图</option>
          <option value="order_query">订单查询</option>
          <option value="return_refund">退货</option>
          <option value="product_inquiry">商品咨询</option>
          <option value="complaint">投诉</option>
        </select>
        <Filter size={14} className="text-surface-400" />
      </div>

      {/* Table */}
      <div className="rounded-xl border border-surface-200 bg-white overflow-hidden">
        {isLoading ? (
          <p className="text-sm text-surface-400 text-center py-12">加载中...</p>
        ) : !data || data.length === 0 ? (
          <p className="text-sm text-surface-400 text-center py-12">暂无对话记录</p>
        ) : (
          <table className="w-full text-xs">
            <thead>
              <tr className="border-b border-surface-100 text-surface-400">
                <th className="text-left px-4 py-2.5 font-medium">时间</th>
                <th className="text-left px-4 py-2.5 font-medium">用户</th>
                <th className="text-left px-4 py-2.5 font-medium">意图</th>
                <th className="text-left px-4 py-2.5 font-medium">摘要</th>
                <th className="text-right px-4 py-2.5 font-medium">操作</th>
              </tr>
            </thead>
            <tbody>
              {data.map((item: ConversationListItem) => (
                <tr
                  key={item.id}
                  className="border-b border-surface-50 hover:bg-surface-50 transition-colors"
                >
                  <td className="px-4 py-2.5 text-surface-500">{item.timestamp}</td>
                  <td className="px-4 py-2.5 text-surface-700 font-medium">{item.userName}</td>
                  <td className="px-4 py-2.5">
                    <span className="px-2 py-0.5 rounded-full bg-primary-50 text-primary-600 text-[10px] font-medium">
                      {item.intent}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-surface-500 max-w-xs truncate">{item.summary}</td>
                  <td className="px-4 py-2.5 text-right">
                    <button
                      onClick={() => setSelectedId(item.id)}
                      className="inline-flex items-center gap-1 text-primary-600 hover:text-primary-700 font-medium"
                    >
                      <Eye size={12} />
                      查看
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>

      {/* Detail drawer */}
      {selectedId && (
        <ConversationDetail
          conversationId={selectedId}
          onClose={() => setSelectedId(null)}
        />
      )}
    </div>
  );
}
