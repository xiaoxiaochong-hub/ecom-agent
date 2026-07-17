import { useEffect, useRef } from "react";
import { ChatBubble } from "./ChatBubble";
import { ReActPanel } from "./ReActPanel";
import { TypingIndicator } from "./TypingIndicator";
import type { Message } from "@/types/message";
import type { ReActStep } from "@/types/agent";

interface Props {
  messages: Message[];
  reactSteps: ReActStep[];
  isStreaming: boolean;
  streamingContent: string;
}

export function MessageList({ messages, reactSteps, isStreaming, streamingContent }: Props) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, streamingContent, reactSteps]);

  return (
    <div className="flex-1 overflow-y-auto scrollbar-thin px-4 py-4">
      <div className="max-w-3xl mx-auto space-y-3">
        {messages.map((msg) => (
          <ChatBubble key={msg.id} message={msg} />
        ))}

        {/* Show ReAct panel for in-progress thinking */}
        {isStreaming && reactSteps.length > 0 && (
          <ReActPanel steps={reactSteps} defaultOpen />
        )}

        {/* Show streaming content as a partial bubble */}
        {isStreaming && streamingContent && (
          <div className="flex justify-start">
            <div className="max-w-[80%] px-4 py-2.5 rounded-2xl rounded-tl-md bg-bubble-agent">
              <p className="text-sm text-surface-700 whitespace-pre-wrap">{streamingContent}</p>
            </div>
          </div>
        )}

        {/* Typing indicator when streaming hasn't started producing content yet */}
        {isStreaming && !streamingContent && reactSteps.length === 0 && (
          <TypingIndicator />
        )}

        <div ref={bottomRef} />
      </div>
    </div>
  );
}
