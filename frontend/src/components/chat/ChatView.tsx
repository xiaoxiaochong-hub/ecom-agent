import { useEffect } from "react";
import { useChat } from "@/hooks/useChat";
import { SessionSidebar } from "./SessionSidebar";
import { MessageList } from "./MessageList";
import { ChatInput } from "./ChatInput";
import { ContextPanel } from "./ContextPanel";
import { WelcomeScreen } from "./WelcomeScreen";

export function ChatView() {
  const chat = useChat();

  useEffect(() => {
    chat.loadSessions();
  }, []);

  const hasMessages = chat.messages.length > 0 || chat.isStreaming;
  const showWelcome = !chat.activeSessionId;

  return (
    <div className="flex h-full">
      <SessionSidebar
        sessions={chat.sessions}
        activeId={chat.activeSessionId}
        onSelect={chat.selectSession}
        onNew={chat.createSession}
        onDelete={chat.deleteSession}
      />
      <div className="flex-1 flex flex-col min-w-0">
        {showWelcome ? (
          <WelcomeScreen onStart={chat.createSession} />
        ) : (
          <>
            <MessageList
              messages={chat.messages}
              reactSteps={chat.reactSteps}
              isStreaming={chat.isStreaming}
              streamingContent={chat.streamingContent}
            />
            <ChatInput
              onSend={chat.sendMessage}
              disabled={chat.isStreaming}
            />
          </>
        )}
      </div>
      {hasMessages && (
        <ContextPanel
          order={chat.contextPanel.activeOrder}
          intent={chat.contextPanel.currentIntent}
          memory={chat.contextPanel.userMemory}
        />
      )}
    </div>
  );
}
