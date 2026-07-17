import { useQuery } from "@tanstack/react-query";
import { adminApi } from "@/api/admin";

export function useDashboard() {
  return useQuery({
    queryKey: ["admin", "dashboard"],
    queryFn: adminApi.getDashboard,
    refetchInterval: 30_000,
  });
}

export function useConversations(params?: {
  page?: number;
  intent?: string;
  status?: string;
  search?: string;
}) {
  return useQuery({
    queryKey: ["admin", "conversations", params],
    queryFn: () => adminApi.getConversations(params),
  });
}

export function useConversationDetail(id: string | null) {
  return useQuery({
    queryKey: ["admin", "conversation", id],
    queryFn: () => adminApi.getConversation(id!),
    enabled: !!id,
  });
}

export function useKnowledgeDocs() {
  return useQuery({
    queryKey: ["admin", "knowledge"],
    queryFn: adminApi.getKnowledgeDocs,
  });
}

export function useSkills() {
  return useQuery({
    queryKey: ["admin", "skills"],
    queryFn: adminApi.getSkills,
  });
}

export function useSettings() {
  return useQuery({
    queryKey: ["admin", "settings"],
    queryFn: adminApi.getSettings,
  });
}
