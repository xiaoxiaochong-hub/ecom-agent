import { useEffect, useRef, useCallback } from "react";
import type { WsMessage } from "@/types/agent";

export function useWebSocket(
  sessionId: string | null,
  onMessage: (msg: WsMessage) => void,
) {
  const wsRef = useRef<WebSocket | null>(null);
  const reconnectTimer = useRef<ReturnType<typeof setTimeout>>();
  const attemptsRef = useRef(0);

  const connect = useCallback(() => {
    if (!sessionId) return;
    if (wsRef.current?.readyState === WebSocket.OPEN) return;

    const protocol = window.location.protocol === "https:" ? "wss:" : "ws:";
    const host = window.location.host;
    const url = `${protocol}//${host}/ws/sessions/${sessionId}/chat`;

    const ws = new WebSocket(url);
    wsRef.current = ws;

    ws.onopen = () => {
      attemptsRef.current = 0;
    };

    ws.onmessage = (event) => {
      try {
        const msg: WsMessage = JSON.parse(event.data);
        onMessage(msg);
      } catch {
        // ignore
      }
    };

    ws.onclose = () => {
      if (attemptsRef.current < 5) {
        const delay = Math.min(1000 * 2 ** attemptsRef.current, 16000);
        reconnectTimer.current = setTimeout(() => {
          attemptsRef.current++;
          connect();
        }, delay);
      }
    };

    ws.onerror = () => ws.close();
  }, [sessionId, onMessage]);

  const disconnect = useCallback(() => {
    if (reconnectTimer.current) clearTimeout(reconnectTimer.current);
    if (wsRef.current) {
      wsRef.current.onclose = null;
      wsRef.current.close();
      wsRef.current = null;
    }
  }, []);

  useEffect(() => {
    connect();
    return () => disconnect();
  }, [connect, disconnect]);

  return { disconnect };
}
