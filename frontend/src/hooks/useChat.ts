import { useCallback, useRef, useEffect } from "react";
import { useChatStore } from "@/stores/chatStore";
import { sessionsApi } from "@/api/sessions";
import type { WsMessage, ReActStep } from "@/types/agent";
import type { Message } from "@/types/message";

export function useChat() {
  const store = useChatStore();
  const wsRef = useRef<WebSocket | null>(null);
  const stepAccum = useRef<ReActStep[]>([]);
  const replyAccum = useRef("");
  const doneGuard = useRef(false);

  const closeWs = useCallback(() => {
    if (wsRef.current) {
      wsRef.current.onclose = null;
      wsRef.current.close();
      wsRef.current = null;
    }
  }, []);

  const connectWs = useCallback((sessionId: string) => {
    closeWs();
    stepAccum.current = [];
    replyAccum.current = "";

    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const url = `${protocol}//${window.location.host}/ws/sessions/${sessionId}/chat`;
    const ws = new WebSocket(url);

    ws.onmessage = (event) => {
      try {
        const msg: WsMessage = JSON.parse(event.data);
        const s = useChatStore.getState();

        switch (msg.type) {
          case "thought": {
            const step: ReActStep = {
              step: msg.step,
              thought: msg.content,
              action: { tool: "", args: {} },
              observation: { success: true, data: null },
            };
            stepAccum.current[msg.step - 1] = step;
            s.setReactSteps([...stepAccum.current]);
            break;
          }
          case "tool_call": {
            const step = stepAccum.current[msg.step - 1];
            if (step) {
              step.action = { tool: msg.tool, args: msg.args };
              s.setReactSteps([...stepAccum.current]);
            }
            break;
          }
          case "tool_result": {
            const step = stepAccum.current[msg.step - 1];
            if (step) {
              step.observation = { success: true, data: msg.result };
              s.setReactSteps([...stepAccum.current]);
            }
            break;
          }
          case "reply_chunk":
            replyAccum.current += msg.content;
            s.appendStreamingContent(msg.content);
            break;
          case "metadata":
            s.setContextPanel({
              currentIntent: {
                intent: msg.intent as any,
                confidence: msg.confidence,
                label: msg.intent,
              },
            });
            break;
          case "done": {
            if (doneGuard.current) break;
            doneGuard.current = true;
            const agentMessage: Message = {
              id: crypto.randomUUID(),
              sessionId,
              role: "agent",
              content: replyAccum.current,
              timestamp: new Date().toISOString(),
              metadata: { requiresHuman: msg.requires_human ?? false },
            };
            s.commitStreamingContent(agentMessage);
            s.setIsStreaming(false);
            break;
          }
        }
      } catch (e) {
        console.error("WS message error:", e);
      }
    };

    ws.onerror = () => {
      ws.close();
    };

    wsRef.current = ws;
  }, [closeWs]);

  const loadSessions = useCallback(async () => {
    try {
      const list = await sessionsApi.list();
      store.setSessions(list);
    } catch { /* offline */ }
  }, [store]);

  const createSession = useCallback(async () => {
    closeWs();
    try {
      const res = await sessionsApi.create();
      store.addSession(res.session);
      store.setActiveSession(res.session.id);
      store.setMessages([]);
      store.clearStreaming();
      connectWs(res.session.id);
      return res.session;
    } catch {
      const id = crypto.randomUUID();
      const local = { id, title: "新会话", createdAt: new Date().toISOString(), updatedAt: new Date().toISOString(), messageCount: 0 };
      store.addSession(local);
      store.setActiveSession(id);
      store.setMessages([]);
      store.clearStreaming();
      connectWs(id);
      return local;
    }
  }, [store, closeWs, connectWs]);

  const selectSession = useCallback(async (id: string) => {
    // Skip if already on this session
    if (useChatStore.getState().activeSessionId === id) return;

    closeWs();
    store.setActiveSession(id);
    store.clearStreaming();
    connectWs(id);

    // Load history from backend
    try {
      const data = await sessionsApi.get(id);
      if (data.messages?.length) {
        store.setMessages(data.messages);
      } else {
        store.setMessages([]);
      }
    } catch {
      store.setMessages([]);
    }
  }, [store, closeWs, connectWs]);

  const deleteSession = useCallback(async (id: string) => {
    store.removeSession(id);
    try { await sessionsApi.delete(id); } catch { /* offline */ }
  }, [store]);

  const sendMessage = useCallback((content: string) => {
    const sid = useChatStore.getState().activeSessionId;
    if (!sid || !content.trim()) return;

    stepAccum.current = [];
    replyAccum.current = "";
    doneGuard.current = false;

    const userMsg: Message = {
      id: crypto.randomUUID(),
      sessionId: sid,
      role: "user",
      content: content.trim(),
      timestamp: new Date().toISOString(),
    };
    useChatStore.getState().addMessage(userMsg);
    useChatStore.getState().setIsStreaming(true);
    useChatStore.getState().clearStreaming();

    if (wsRef.current?.readyState === WebSocket.OPEN) {
      wsRef.current.send(JSON.stringify({ content: content.trim() }));
    } else {
      // Reconnect then send
      connectWs(sid);
      const ws = wsRef.current;
      if (ws) {
        const trySend = () => {
          if (ws.readyState === WebSocket.OPEN) {
            ws.send(JSON.stringify({ content: content.trim() }));
          } else {
            ws.addEventListener("open", () => {
              ws.send(JSON.stringify({ content: content.trim() }));
            }, { once: true });
          }
        };
        trySend();
      }
    }
  }, [connectWs]);

  useEffect(() => {
    return () => closeWs();
  }, [closeWs]);

  return {
    ...store,
    loadSessions,
    createSession,
    selectSession,
    deleteSession,
    sendMessage,
  };
}
