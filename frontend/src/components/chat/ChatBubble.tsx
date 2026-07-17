import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { cn } from "@/lib/utils";
import type { Message } from "@/types/message";

interface Props {
  message: Message;
}

export function ChatBubble({ message }: Props) {
  const isUser = message.role === "user";
  const isSystem = message.role === "system";

  if (isSystem) {
    return (
      <div className="flex justify-center">
        <span className="text-xs text-surface-400 px-3 py-1 rounded-full bg-surface-100">
          {message.content}
        </span>
      </div>
    );
  }

  return (
    <div className={cn("flex", isUser ? "justify-end" : "justify-start")}>
      <div
        className={cn(
          "max-w-[80%] px-4 py-2.5 rounded-2xl",
          isUser
            ? "rounded-tr-md bg-bubble-user text-surface-800"
            : "rounded-tl-md bg-bubble-agent text-surface-700",
        )}
      >
        {isUser ? (
          <p className="text-sm whitespace-pre-wrap">{message.content}</p>
        ) : (
          <div className="text-sm prose prose-sm max-w-none prose-p:my-1 prose-ul:my-1 prose-ol:my-1 prose-li:my-0.5">
            <ReactMarkdown remarkPlugins={[remarkGfm]}>
              {message.content}
            </ReactMarkdown>
          </div>
        )}

        {/* Follow-up questions */}
        {message.metadata?.followUpQuestions && message.metadata.followUpQuestions.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {message.metadata.followUpQuestions.map((q, i) => (
              <button
                key={i}
                className="text-xs px-2.5 py-1 rounded-full border border-surface-200
                           bg-white hover:bg-primary-50 hover:border-primary-300
                           text-surface-600 hover:text-primary-600 transition-colors"
              >
                {q}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
