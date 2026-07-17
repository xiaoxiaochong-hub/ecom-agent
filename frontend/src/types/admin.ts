export interface DashboardStats {
  totalConversations: number;
  satisfactionRate: number;
  toolSuccessRate: number;
  handoffRate: number;
  avgResponseTime: number;
}

export interface DashboardTrends {
  conversationTrend: { date: string; count: number }[];
  intentDistribution: { name: string; value: number }[];
  toolUsage: { tool: string; calls: number; successRate: number }[];
  knowledgeHitRate: { date: string; rate: number }[];
}

export interface DashboardData {
  stats: DashboardStats;
  trends: DashboardTrends;
  pendingHandoffs: HandoffItem[];
}

export interface HandoffItem {
  id: string;
  sessionId: string;
  timestamp: string;
  userName: string;
  summary: string;
}

export interface ConversationListItem {
  id: string;
  sessionId: string;
  userName: string;
  intent: string;
  summary: string;
  timestamp: string;
  requiresHuman: boolean;
}

export interface ConversationDetail {
  id: string;
  sessionId: string;
  userName: string;
  messages: import("./message").Message[];
  reactSteps: import("./agent").ReActStep[];
  intent: string;
  confidence: number;
  toolCalls: import("./agent").ToolCall[];
  requiresHuman: boolean;
  memories: import("./agent").MemoryInfo | null;
}

export interface KnowledgeDoc {
  id: string;
  name: string;
  content: string;
  chunks: number;
  lastIndexed: string;
  backend: string;
}

export interface SkillInfo {
  name: string;
  description: string;
  steps: string[];
  loaded: boolean;
}

export interface SystemSettings {
  llm: { modelName: string; temperature: number; apiKey: string };
  react: { maxReactSteps: number };
  mcp: { mcpEnabled: boolean; mcpServerUrl: string };
  rag: { embeddingModel: string; ragBackend: string; topK: number };
  memory: { memoryEnabled: boolean; maxLtmFacts: number };
  skill: { skillsEnabled: boolean; skillsDir: string };
  multiAgent: { multiAgentEnabled: boolean };
}
