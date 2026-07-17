import { api } from "./client";
import type { SendMessagePayload, SendMessageResponse } from "@/types/message";

export const messagesApi = {
  send: (sessionId: string, payload: SendMessagePayload) =>
    api.post<SendMessageResponse>(`/sessions/${sessionId}/messages`, payload),
};
