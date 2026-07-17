import { create } from "zustand";
import type { Session } from "@/types/session";
import type { Message } from "@/types/message";
import type { ReActStep, OrderInfo, IntentInfo, MemoryInfo } from "@/types/agent";

interface ChatState {
  sessions: Session[];
  activeSessionId: string | null;
  messages: Message[];
  reactSteps: ReActStep[];
  isStreaming: boolean;
  streamingContent: string;
  contextPanel: {
    activeOrder: OrderInfo | null;
    currentIntent: IntentInfo | null;
    userMemory: MemoryInfo | null;
  };

  setSessions: (sessions: Session[]) => void;
  addSession: (session: Session) => void;
  removeSession: (id: string) => void;
  setActiveSession: (id: string | null) => void;
  setMessages: (messages: Message[]) => void;
  addMessage: (message: Message) => void;
  appendStreamingContent: (chunk: string) => void;
  commitStreamingContent: (message: Message) => void;
  setReactSteps: (steps: ReActStep[]) => void;
  addReactStep: (step: ReActStep) => void;
  updateReactStep: (step: number, update: Partial<ReActStep>) => void;
  setIsStreaming: (v: boolean) => void;
  setContextPanel: (panel: Partial<ChatState["contextPanel"]>) => void;
  clearStreaming: () => void;
}

export const useChatStore = create<ChatState>((set, get) => ({
  sessions: [],
  activeSessionId: null,
  messages: [],
  reactSteps: [],
  isStreaming: false,
  streamingContent: "",
  contextPanel: {
    activeOrder: null,
    currentIntent: null,
    userMemory: null,
  },

  setSessions: (sessions) => set({ sessions }),
  addSession: (session) => set((s) => ({ sessions: [session, ...s.sessions] })),
  removeSession: (id) =>
    set((s) => ({
      sessions: s.sessions.filter((ses) => ses.id !== id),
      activeSessionId: s.activeSessionId === id ? null : s.activeSessionId,
    })),
  setActiveSession: (id) => set({ activeSessionId: id }),
  setMessages: (messages) => set({ messages }),
  addMessage: (message) =>
    set((s) => {
      if (s.messages.some((m) => m.id === message.id)) return s;
      return { messages: [...s.messages, message] };
    }),

  appendStreamingContent: (chunk) =>
    set((s) => ({ streamingContent: s.streamingContent + chunk })),
  commitStreamingContent: (message) =>
    set((s) => {
      if (s.messages.some((m) => m.id === message.id)) return { messages: s.messages, streamingContent: "" };
      return {
        messages: [...s.messages, message],
        streamingContent: "",
      };
    }),

  setReactSteps: (steps) => set({ reactSteps: steps }),
  addReactStep: (step) => set((s) => ({ reactSteps: [...s.reactSteps, step] })),
  updateReactStep: (stepNum, update) =>
    set((s) => ({
      reactSteps: s.reactSteps.map((st) =>
        st.step === stepNum ? { ...st, ...update } : st,
      ),
    })),
  setIsStreaming: (v) => set({ isStreaming: v }),
  setContextPanel: (panel) =>
    set((s) => ({ contextPanel: { ...s.contextPanel, ...panel } })),
  clearStreaming: () => set({ reactSteps: [], streamingContent: "" }),
}));
