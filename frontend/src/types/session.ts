import type { Message } from "./message";

export interface Session {
  id: string;
  title: string;
  createdAt: string;
  updatedAt: string;
  messageCount: number;
  lastMessage?: string;
  messages?: Message[];
}

export interface CreateSessionResponse {
  session: Session;
}
