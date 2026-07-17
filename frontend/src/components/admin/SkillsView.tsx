import { useSkills } from "@/hooks/useAdminData";
import { Puzzle, CheckCircle, RefreshCw } from "lucide-react";

export function SkillsView() {
  const { data, isLoading } = useSkills();

  return (
    <div className="flex-1 overflow-y-auto scrollbar-thin p-6 space-y-4">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-bold text-surface-800 font-display">技能模块</h1>
        <button className="flex items-center gap-1.5 text-xs text-surface-500 hover:text-primary-600 transition-colors">
          <RefreshCw size={13} />
          刷新
        </button>
      </div>

      {isLoading ? (
        <p className="text-sm text-surface-400 text-center py-12">加载中...</p>
      ) : !data || data.length === 0 ? (
        <p className="text-sm text-surface-400 text-center py-12">暂无已注册的技能模块</p>
      ) : (
        <div className="space-y-3">
          {data.map((skill) => (
            <details
              key={skill.name}
              className="border border-surface-200 rounded-xl bg-white group"
            >
              <summary className="flex items-center gap-3 px-4 py-3 cursor-pointer hover:bg-surface-50 transition-colors">
                <Puzzle size={16} className="text-primary-500" />
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-surface-700">{skill.name}</p>
                  <p className="text-xs text-surface-400 truncate">{skill.description}</p>
                </div>
                {skill.loaded ? (
                  <span className="flex items-center gap-1 text-[11px] text-success font-medium">
                    <CheckCircle size={12} />
                    已加载
                  </span>
                ) : (
                  <span className="text-[11px] text-surface-400">未加载</span>
                )}
              </summary>
              <div className="px-4 pb-3 border-t border-surface-100 pt-2">
                <p className="text-xs font-medium text-surface-400 mb-1.5">编排步骤:</p>
                <ol className="space-y-1">
                  {skill.steps.map((step, i) => (
                    <li key={i} className="text-xs text-surface-600 flex gap-2">
                      <span className="text-surface-300 font-mono">{i + 1}.</span>
                      {step}
                    </li>
                  ))}
                </ol>
              </div>
            </details>
          ))}
        </div>
      )}
    </div>
  );
}
