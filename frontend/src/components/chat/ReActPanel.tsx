import { useState } from "react";
import { ChevronDown, Brain, Wrench, Eye } from "lucide-react";
import { cn } from "@/lib/utils";
import type { ReActStep } from "@/types/agent";

interface Props {
  steps: ReActStep[];
  defaultOpen?: boolean;
}

export function ReActPanel({ steps, defaultOpen = false }: Props) {
  const [open, setOpen] = useState(defaultOpen);
  const validSteps = steps.filter(Boolean);

  return (
    <div className="border border-surface-200 rounded-xl overflow-hidden bg-white/70">
      <button
        onClick={() => setOpen(!open)}
        className="w-full flex items-center gap-2 px-3 py-2 text-xs font-medium
                   text-surface-500 hover:text-surface-700 hover:bg-surface-50 transition-colors"
      >
        <Brain size={14} className="text-primary-500" />
        <span>思考过程 ({validSteps.length} 步)</span>
        <ChevronDown
          size={14}
          className={cn("ml-auto transition-transform", open && "rotate-180")}
        />
      </button>

      <div
        className={cn(
          "grid transition-all duration-200",
          open ? "grid-rows-[1fr]" : "grid-rows-[0fr]",
        )}
      >
        <div className="overflow-hidden">
          <div className="px-3 pb-3 space-y-2">
            {validSteps.map((step) => (
              <div
                key={step.step}
                className="text-xs border border-surface-100 rounded-lg overflow-hidden"
              >
                {/* Thought */}
                {step.thought && (
                  <div className="flex gap-2 px-3 py-2 bg-amber-50/50">
                    <Brain size={13} className="shrink-0 mt-0.5 text-amber-500" />
                    <p className="text-surface-600">{step.thought}</p>
                  </div>
                )}

                {/* Action */}
                {step.action.tool && (
                  <div className="flex gap-2 px-3 py-2 bg-blue-50/50">
                    <Wrench size={13} className="shrink-0 mt-0.5 text-blue-500" />
                    <div>
                      <span className="text-surface-500">调用工具: </span>
                      <code className="text-primary-600 font-mono">{step.action.tool}</code>
                      <span className="text-surface-400 ml-1">
                        {JSON.stringify(step.action.args)}
                      </span>
                    </div>
                  </div>
                )}

                {/* Observation */}
                {step.observation.data !== null && (
                  <div className="flex gap-2 px-3 py-2 bg-green-50/50">
                    <Eye size={13} className="shrink-0 mt-0.5 text-green-500" />
                    <p className="text-surface-600">
                      <span className="text-surface-400">返回: </span>
                      {typeof step.observation.data === "string"
                        ? step.observation.data
                        : JSON.stringify(step.observation.data)}
                    </p>
                  </div>
                )}

                {step.observation.error && (
                  <div className="flex gap-2 px-3 py-2 bg-red-50/50">
                    <Eye size={13} className="shrink-0 mt-0.5 text-red-500" />
                    <p className="text-red-600">{step.observation.error}</p>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
