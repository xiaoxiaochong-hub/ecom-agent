import { useState } from "react";
import { Plus, Search, Trash2, MessageCircle } from "lucide-react";
import { cn } from "@/lib/utils";
import type { Session } from "@/types/session";

interface Props {
  sessions: Session[];
  activeId: string | null;
  onSelect: (id: string) => void;
  onNew: () => void;
  onDelete: (id: string) => void;
}

export function SessionSidebar({ sessions, activeId, onSelect, onNew, onDelete }: Props) {
  const [search, setSearch] = useState("");

  const filtered = search
    ? sessions.filter((s) => s.title.toLowerCase().includes(search.toLowerCase()))
    : sessions;

  return (
    <aside className="w-60 shrink-0 border-r border-surface-200 bg-white flex flex-col">
      {/* Header */}
      <div className="p-3 border-b border-surface-200">
        <button
          onClick={onNew}
          className="w-full flex items-center justify-center gap-2 px-3 py-2 rounded-lg
                     bg-primary-500 text-white text-sm font-medium
                     hover:bg-primary-600 active:bg-primary-700 transition-colors"
        >
          <Plus size={16} />
          新会话
        </button>
      </div>

      {/* Search */}
      <div className="px-3 py-2">
        <div className="relative">
          <Search
            size={14}
            className="absolute left-2.5 top-1/2 -translate-y-1/2 text-surface-400 pointer-events-none"
          />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="搜索会话..."
            className="w-full pl-7 pr-2 py-1.5 text-xs rounded-md border border-surface-200
                       bg-surface-50 placeholder:text-surface-400
                       focus:outline-none focus:border-primary-300 focus:ring-1 focus:ring-primary-200"
          />
        </div>
      </div>

      {/* Session list */}
      <div className="flex-1 overflow-y-auto scrollbar-thin">
        {filtered.length === 0 ? (
          <p className="text-xs text-surface-400 text-center mt-8">
            {search ? "无匹配会话" : "暂无会话"}
          </p>
        ) : (
          filtered.map((session) => (
            <div
              key={session.id}
              onClick={() => onSelect(session.id)}
              className={cn(
                "group flex items-center gap-2.5 px-3 py-2.5 mx-2 my-0.5 rounded-lg cursor-pointer transition-colors",
                session.id === activeId
                  ? "bg-primary-50 text-primary-700"
                  : "hover:bg-surface-100 text-surface-700",
              )}
            >
              <MessageCircle size={15} className="shrink-0 text-surface-400" />
              <div className="flex-1 min-w-0">
                <p className="text-xs font-medium truncate">
                  {session.title || "新会话"}
                </p>
                <p className="text-[10px] text-surface-400 truncate">
                  {session.lastMessage || session.messageCount > 0
                    ? `${session.messageCount} 条消息`
                    : "空会话"}
                </p>
              </div>
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onDelete(session.id);
                }}
                className="shrink-0 p-1 rounded opacity-0 group-hover:opacity-100
                           text-surface-400 hover:text-error hover:bg-red-50 transition-all"
                title="删除"
              >
                <Trash2 size={13} />
              </button>
            </div>
          ))
        )}
      </div>
    </aside>
  );
}
