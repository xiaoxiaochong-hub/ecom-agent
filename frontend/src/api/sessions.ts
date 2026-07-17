import { api } from "./client";
import type { Session, CreateSessionResponse } from "@/types/session";

export const sessionsApi = {
  list: () => api.get<Session[]>("/sessions"),

  create: () => api.post<CreateSessionResponse>("/sessions"),

  get: (id: string) => api.get<Session>(`/sessions/${id}`),

  delete: (id: string) => api.delete<void>(`/sessions/${id}`),
};
