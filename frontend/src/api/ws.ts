import type { WsMessage } from "@/types/agent";

type WsHandler = (msg: WsMessage) => void;

export function createChatWebSocket(sessionId: string, onMessage: WsHandler) {
  const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
  const host = window.location.host;
  const url = `${protocol}//${host}/ws/sessions/${sessionId}/chat`;

  let ws: WebSocket | null = null;
  let reconnectTimer: ReturnType<typeof setTimeout> | null = null;
  let reconnectAttempts = 0;
  const maxReconnectAttempts = 5;
  let pendingMessages: string[] = [];

  function connect() {
    if (ws?.readyState === WebSocket.OPEN || ws?.readyState === WebSocket.CONNECTING) return;

    ws = new WebSocket(url);

    ws.onopen = () => {
      reconnectAttempts = 0;
      // Flush pending messages
      while (pendingMessages.length > 0) {
        const msg = pendingMessages.shift();
        if (msg && ws?.readyState === WebSocket.OPEN) {
          ws.send(msg);
        }
      }
    };

    ws.onmessage = (event) => {
      try {
        const msg: WsMessage = JSON.parse(event.data);
        onMessage(msg);
      } catch {
        // ignore malformed messages
      }
    };

    ws.onclose = () => {
      if (reconnectAttempts < maxReconnectAttempts) {
        const delay = Math.min(1000 * 2 ** reconnectAttempts, 16000);
        reconnectTimer = setTimeout(() => {
          reconnectAttempts++;
          connect();
        }, delay);
      }
    };

    ws.onerror = () => {
      ws?.close();
    };
  }

  function send(content: string) {
    const payload = JSON.stringify({ content });
    if (ws?.readyState === WebSocket.OPEN) {
      ws.send(payload);
    } else {
      pendingMessages.push(payload);
      if (!ws || ws.readyState === WebSocket.CLOSED) {
        connect();
      }
    }
  }

  function disconnect() {
    if (reconnectTimer) {
      clearTimeout(reconnectTimer);
      reconnectTimer = null;
    }
    pendingMessages = [];
    if (ws) {
      ws.onclose = null; // prevent reconnect
      ws.close();
      ws = null;
    }
  }

  return { connect, send, disconnect };
}
