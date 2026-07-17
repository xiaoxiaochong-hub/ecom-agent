import { useState, useEffect } from "react";
import { useSettings } from "@/hooks/useAdminData";
import { adminApi } from "@/api/admin";
import { useQueryClient } from "@tanstack/react-query";
import { Save } from "lucide-react";
import type { SystemSettings } from "@/types/admin";

export function SettingsView() {
  const { data, isLoading } = useSettings();
  const queryClient = useQueryClient();
  const [form, setForm] = useState<SystemSettings | null>(null);
  const [saved, setSaved] = useState(false);

  useEffect(() => {
    if (data) setForm(data);
  }, [data]);

  const handleSave = async () => {
    if (!form) return;
    try {
      await adminApi.updateSettings(form);
      queryClient.invalidateQueries({ queryKey: ["admin", "settings"] });
      setSaved(true);
      setTimeout(() => setSaved(false), 2000);
    } catch {
      // handle error
    }
  };

  if (isLoading || !form) {
    return (
      <div className="flex-1 flex items-center justify-center">
        <p className="text-sm text-surface-400">加载中...</p>
      </div>
    );
  }

  const groups: { title: string; fields: { key: string; label: string; type: "text" | "number" | "toggle" | "password"; path: string[] }[] }[] = [
    {
      title: "LLM 配置",
      fields: [
        { key: "modelName", label: "模型名称", type: "text", path: ["llm", "modelName"] },
        { key: "temperature", label: "Temperature", type: "number", path: ["llm", "temperature"] },
        { key: "apiKey", label: "API Key", type: "password", path: ["llm", "apiKey"] },
      ],
    },
    {
      title: "ReAct 配置",
      fields: [
        { key: "maxSteps", label: "最大步骤数", type: "number", path: ["react", "maxReactSteps"] },
      ],
    },
    {
      title: "MCP 配置",
      fields: [
        { key: "enabled", label: "启用 MCP", type: "toggle", path: ["mcp", "mcpEnabled"] },
        { key: "serverUrl", label: "MCP Server URL", type: "text", path: ["mcp", "mcpServerUrl"] },
      ],
    },
    {
      title: "RAG 配置",
      fields: [
        { key: "model", label: "Embedding Model", type: "text", path: ["rag", "embeddingModel"] },
        { key: "backend", label: "向量后端", type: "text", path: ["rag", "ragBackend"] },
        { key: "topK", label: "Top-K", type: "number", path: ["rag", "topK"] },
      ],
    },
    {
      title: "Memory 配置",
      fields: [
        { key: "enabled", label: "启用 Memory", type: "toggle", path: ["memory", "memoryEnabled"] },
        { key: "maxFacts", label: "最大长期记忆数", type: "number", path: ["memory", "maxLtmFacts"] },
      ],
    },
  ];

  const getValue = (path: string[]): any => {
    let current: any = form;
    for (const key of path) current = current[key];
    return current;
  };

  const setValue = (path: string[], value: any) => {
    setForm((prev) => {
      if (!prev) return prev;
      const next = { ...prev };
      let current: any = next;
      for (let i = 0; i < path.length - 1; i++) {
        current[path[i]] = { ...current[path[i]] };
        current = current[path[i]];
      }
      current[path[path.length - 1]] = value;
      return next;
    });
  };

  return (
    <div className="flex-1 overflow-y-auto scrollbar-thin p-6 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="text-lg font-bold text-surface-800 font-display">系统配置</h1>
        <button
          onClick={handleSave}
          className="flex items-center gap-1.5 px-4 py-2 rounded-lg text-sm
                     bg-primary-500 text-white hover:bg-primary-600 transition-colors"
        >
          <Save size={14} />
          {saved ? "已保存" : "保存配置"}
        </button>
      </div>

      <div className="space-y-4 max-w-2xl">
        {groups.map((group) => (
          <div key={group.title} className="rounded-xl border border-surface-200 bg-white p-4 space-y-3">
            <h2 className="text-sm font-semibold text-surface-700">{group.title}</h2>
            {group.fields.map((field) => (
              <div key={field.key} className="flex items-center gap-4">
                <label className="w-36 text-xs text-surface-500 shrink-0">{field.label}</label>
                {field.type === "toggle" ? (
                  <button
                    onClick={() => setValue(field.path, !getValue(field.path))}
                    className={`relative w-9 h-5 rounded-full transition-colors ${
                      getValue(field.path) ? "bg-primary-500" : "bg-surface-200"
                    }`}
                  >
                    <span
                      className={`absolute top-0.5 w-4 h-4 rounded-full bg-white shadow-sm transition-transform ${
                        getValue(field.path) ? "translate-x-[18px]" : "translate-x-0.5"
                      }`}
                    />
                  </button>
                ) : field.type === "password" ? (
                  <input
                    type="password"
                    value={getValue(field.path) ?? ""}
                    onChange={(e) => setValue(field.path, e.target.value)}
                    className="flex-1 px-3 py-1.5 text-xs rounded-lg border border-surface-200
                               focus:outline-none focus:border-primary-300"
                  />
                ) : (
                  <input
                    type={field.type}
                    value={getValue(field.path) ?? ""}
                    onChange={(e) =>
                      setValue(
                        field.path,
                        field.type === "number" ? Number(e.target.value) : e.target.value,
                      )
                    }
                    className="flex-1 px-3 py-1.5 text-xs rounded-lg border border-surface-200
                               focus:outline-none focus:border-primary-300"
                  />
                )}
              </div>
            ))}
          </div>
        ))}
      </div>
    </div>
  );
}
