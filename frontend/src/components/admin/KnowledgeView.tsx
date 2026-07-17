import { useState } from "react";
import { useKnowledgeDocs } from "@/hooks/useAdminData";
import { adminApi } from "@/api/admin";
import { useQueryClient } from "@tanstack/react-query";
import { Plus, Save, Trash2, RefreshCw, FileText } from "lucide-react";

export function KnowledgeView() {
  const { data, isLoading } = useKnowledgeDocs();
  const queryClient = useQueryClient();
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [editingContent, setEditingContent] = useState("");
  const [editingName, setEditingName] = useState("");

  const selectedDoc = data?.find((d) => d.id === selectedId);

  const handleSelect = (id: string) => {
    const doc = data?.find((d) => d.id === id);
    if (doc) {
      setSelectedId(id);
      setEditingContent(doc.content);
      setEditingName(doc.name);
    }
  };

  const handleNew = () => {
    setSelectedId(null);
    setEditingName("新文档.md");
    setEditingContent("");
  };

  const handleSave = async () => {
    try {
      if (selectedId) {
        await adminApi.updateKnowledgeDoc(selectedId, {
          name: editingName,
          content: editingContent,
        });
      } else {
        const doc = await adminApi.createKnowledgeDoc({
          name: editingName,
          content: editingContent,
        });
        setSelectedId(doc.id);
      }
      queryClient.invalidateQueries({ queryKey: ["admin", "knowledge"] });
    } catch {
      // handle error
    }
  };

  const handleDelete = async () => {
    if (!selectedId) return;
    try {
      await adminApi.deleteKnowledgeDoc(selectedId);
      setSelectedId(null);
      queryClient.invalidateQueries({ queryKey: ["admin", "knowledge"] });
    } catch {
      // handle error
    }
  };

  const handleRebuild = async () => {
    try {
      await adminApi.rebuildIndex();
    } catch {
      // handle error
    }
  };

  return (
    <div className="flex-1 flex overflow-hidden">
      {/* Doc list */}
      <aside className="w-52 shrink-0 border-r border-surface-200 bg-white flex flex-col">
        <div className="p-3 border-b border-surface-200 flex items-center justify-between">
          <span className="text-xs font-semibold text-surface-500">文档列表</span>
          <button
            onClick={handleNew}
            className="p-1 rounded hover:bg-surface-100 text-surface-400 hover:text-primary-600"
          >
            <Plus size={14} />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto scrollbar-thin p-2 space-y-0.5">
          {isLoading ? (
            <p className="text-xs text-surface-400 text-center mt-4">加载中...</p>
          ) : (
            data?.map((doc) => (
              <button
                key={doc.id}
                onClick={() => handleSelect(doc.id)}
                className={`w-full text-left px-2.5 py-2 rounded-lg text-xs transition-colors flex items-center gap-2
                  ${doc.id === selectedId
                    ? "bg-primary-50 text-primary-700"
                    : "text-surface-600 hover:bg-surface-100"
                  }`}
              >
                <FileText size={13} />
                {doc.name}
              </button>
            ))
          )}
        </div>
        <div className="p-2 border-t border-surface-200">
          <button
            onClick={handleRebuild}
            className="w-full flex items-center justify-center gap-1.5 text-[11px] text-surface-500
                       hover:text-primary-600 py-1.5 rounded-lg hover:bg-surface-50 transition-colors"
          >
            <RefreshCw size={12} />
            重建索引
          </button>
        </div>
      </aside>

      {/* Editor */}
      <main className="flex-1 flex flex-col min-w-0">
        {selectedDoc || (!selectedId && editingName) ? (
          <>
            <div className="px-4 py-2 border-b border-surface-200 flex items-center gap-3">
              <input
                value={editingName}
                onChange={(e) => setEditingName(e.target.value)}
                className="text-sm font-medium bg-transparent focus:outline-none text-surface-700"
              />
              <div className="ml-auto flex items-center gap-1">
                <button
                  onClick={handleSave}
                  className="flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs
                             bg-primary-500 text-white hover:bg-primary-600 transition-colors"
                >
                  <Save size={12} />
                  保存
                </button>
                {selectedId && (
                  <button
                    onClick={handleDelete}
                    className="p-1.5 rounded-lg text-surface-400 hover:text-error hover:bg-red-50 transition-colors"
                  >
                    <Trash2 size={14} />
                  </button>
                )}
              </div>
            </div>
            <textarea
              value={editingContent}
              onChange={(e) => setEditingContent(e.target.value)}
              placeholder="编写 Markdown 内容..."
              className="flex-1 resize-none p-4 text-sm text-surface-700 focus:outline-none
                         font-mono leading-relaxed"
            />
            {selectedDoc && (
              <div className="px-4 py-2 border-t border-surface-200 flex items-center gap-4 text-[11px] text-surface-400">
                <span>后端: {selectedDoc.backend}</span>
                <span>分块: {selectedDoc.chunks} 块</span>
                <span>上次索引: {selectedDoc.lastIndexed}</span>
              </div>
            )}
          </>
        ) : (
          <div className="flex-1 flex items-center justify-center">
            <p className="text-sm text-surface-400">选择文档或新建文档开始编辑</p>
          </div>
        )}
      </main>
    </div>
  );
}
