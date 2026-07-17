export type IntentType =
  | "order_query"
  | "return_refund"
  | "product_inquiry"
  | "complaint"
  | "after_sales"
  | "promotion"
  | "account"
  | "other";

export interface IntentInfo {
  intent: IntentType;
  confidence: number;
  label: string;
}

export interface ReActStep {
  step: number;
  thought: string;
  action: ToolCall;
  observation: ToolResult;
}

export interface ToolCall {
  tool: string;
  args: Record<string, unknown>;
}

export interface ToolResult {
  success: boolean;
  data: unknown;
  error?: string;
}

export interface OrderInfo {
  orderId: string;
  status: string;
  amount: number;
  items: OrderItem[];
  createdAt: string;
}

export interface OrderItem {
  name: string;
  quantity: number;
  price: number;
  image?: string;
}

export interface MemoryInfo {
  preferences: string[];
  recentIssues: string[];
  tags: string[];
}

export type WsMessage =
  | { type: "thought"; step: number; content: string }
  | { type: "tool_call"; step: number; tool: string; args: Record<string, unknown> }
  | { type: "tool_result"; step: number; tool: string; result: unknown }
  | { type: "reply_chunk"; content: string }
  | { type: "metadata"; intent: string; confidence: number; requires_human: boolean }
  | { type: "done" };
