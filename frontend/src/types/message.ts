export type MessageRole = "user" | "agent" | "system";

export interface Message {
  id: string;
  sessionId: string;
  role: MessageRole;
  content: string;
  timestamp: string;
  metadata?: MessageMetadata;
}

export interface MessageMetadata {
  intent?: string;
  intentConfidence?: number;
  requiresHuman?: boolean;
  followUpQuestions?: string[];
}

export interface SendMessagePayload {
  content: string;
}

export interface SendMessageResponse {
  message: Message;
  reply: Message;
}
