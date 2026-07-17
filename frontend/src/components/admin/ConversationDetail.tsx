import { useConversationDetail } from "@/hooks/useAdminData";
import { X, Brain, Wrench, Eye } from "lucide-react";

interface Props {
  conversationId: string;
  onClose: () => void;
}

export function ConversationDetail({ conversationId, onClose }: Props) {
  const { data, isLoading } = useConversationDetail(conversationId);

  return (
    <div className="fixed inset-0 z-50 flex justify-end">
      <div className="absolute inset-0 bg-black/20" onClick={onClose} />
      <div className="relative w-full max-w-lg bg-white shadow-xl overflow-y-auto scrollbar-thin">
        <div className="sticky top-0 bg-white/90 backdrop-blur-sm border-b border-surface-200 px-4 py-3 flex items-center justify-between">
          <h2 className="text-sm font-semibold text-surface-800">对话详情</h2>
          <button
            onClick={onClose}
            className="p-1 rounded-lg hover:bg-surface-100 text-surface-400 hover:text-surface-600"
          >
            <X size={18} />
          </button>
        </div>

        <div className="p-4 space-y-4">
          {isLoading ? (
            <p className="text-sm text-surface-400 text-center py-8">加载中...</p>
          ) : !data ? (
            <p className="text-sm text-surface-400 text-center py-8">数据不可用</p>
          ) : (
            <>
              {/* Messages */}
              <div className="space-y-3">
                {data.messages?.map((msg) => (
                  <div
                    key={msg.id}
                    className={`flex ${msg.role === "user" ? "justify-end" : "justify-start"}`}
                  >
                    <div
                      className={`max-w-[85%] px-3 py-2 rounded-xl text-xs ${
                        msg.role === "user"
                          ? "bg-bubble-user text-surface-700 rounded-tr-sm"
                          : msg.role === "system"
                            ? "bg-surface-100 text-surface-400 text-center"
                            : "bg-bubble-agent text-surface-600 rounded-tl-sm"
                      }`}
                    >
                      <p className="whitespace-pre-wrap">{msg.content}</p>
                      <span className="text-[10px] text-surface-400 mt-1 block">
                        {msg.timestamp}
                      </span>
                    </div>
                  </div>
                ))}
              </div>

              {/* ReAct Steps */}
              {data.reactSteps && data.reactSteps.length > 0 && (
                <details className="border border-surface-200 rounded-xl overflow-hidden">
                  <summary className="flex items-center gap-2 px-3 py-2 text-xs font-medium text-surface-500 cursor-pointer hover:bg-surface-50">
                    <Brain size={13} className="text-primary-500" />
                    ReAct 轨迹 ({data.reactSteps.length} 步)
                  </summary>
                  <div className="px-3 pb-3 space-y-2">
                    {data.reactSteps.map((step, i) => (
                      <div key={i} className="text-[11px] border border-surface-100 rounded-lg p-2 space-y-1">
                        <div className="flex gap-1.5 text-surface-600">
                          <Brain size={11} className="shrink-0 mt-0.5 text-amber-500" />
                          {step.thought}
                        </div>
                        <div className="flex gap-1.5 text-surface-600">
                          <Wrench size={11} className="shrink-0 mt-0.5 text-blue-500" />
                          调用: {step.action.tool}({JSON.stringify(step.action.args)})
                        </div>
                        <div className="flex gap-1.5 text-surface-600">
                          <Eye size={11} className="shrink-0 mt-0.5 text-green-500" />
                          结果: {JSON.stringify(step.observation.data)}
                        </div>
                      </div>
                    ))}
                  </div>
                </details>
              )}

              {/* Meta */}
              <div className="text-xs text-surface-500 space-y-1 border-t border-surface-100 pt-3">
                <p>意图: {data.intent} (置信度: {Math.round(data.confidence * 100)}%)</p>
                <p>转人工: {data.requiresHuman ? "是" : "否"}</p>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
