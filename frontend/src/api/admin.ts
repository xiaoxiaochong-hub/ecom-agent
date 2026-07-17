import { api } from "./client";
import type {
  DashboardData,
  ConversationListItem,
  ConversationDetail,
  KnowledgeDoc,
  SkillInfo,
  SystemSettings,
} from "@/types/admin";

export const adminApi = {
  getDashboard: () => api.get<DashboardData>("/admin/dashboard"),

  getConversations: (params?: { page?: number; intent?: string; status?: string; search?: string }) => {
    const searchParams = new URLSearchParams();
    if (params?.page) searchParams.set("page", String(params.page));
    if (params?.intent) searchParams.set("intent", params.intent);
    if (params?.status) searchParams.set("status", params.status);
    if (params?.search) searchParams.set("search", params.search);
    const qs = searchParams.toString();
    return api.get<ConversationListItem[]>(`/admin/conversations${qs ? `?${qs}` : ""}`);
  },

  getConversation: (id: string) => api.get<ConversationDetail>(`/admin/conversations/${id}`),

  handoff: (id: string) => api.post<void>(`/admin/conversations/${id}/handoff`),

  getKnowledgeDocs: () => api.get<KnowledgeDoc[]>("/admin/knowledge"),

  createKnowledgeDoc: (doc: Pick<KnowledgeDoc, "name" | "content">) =>
    api.post<KnowledgeDoc>("/admin/knowledge", doc),

  updateKnowledgeDoc: (id: string, doc: Pick<KnowledgeDoc, "name" | "content">) =>
    api.put<KnowledgeDoc>(`/admin/knowledge/${id}`, doc),

  deleteKnowledgeDoc: (id: string) => api.delete<void>(`/admin/knowledge/${id}`),

  rebuildIndex: () => api.post<void>("/admin/knowledge/rebuild-index"),

  getSkills: () => api.get<SkillInfo[]>("/admin/skills"),

  getSettings: () => api.get<SystemSettings>("/admin/settings"),

  updateSettings: (settings: Partial<SystemSettings>) =>
    api.put<SystemSettings>("/admin/settings", settings),
};
