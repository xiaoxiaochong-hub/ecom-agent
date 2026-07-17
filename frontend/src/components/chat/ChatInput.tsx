import { useState, useRef, useEffect, KeyboardEvent } from "react";
import { Send } from "lucide-react";
import { cn } from "@/lib/utils";

interface Props {
  onSend: (content: string) => void;
  disabled?: boolean;
}

export function ChatInput({ onSend, disabled }: Props) {
  const [value, setValue] = useState("");
  const textareaRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    if (textareaRef.current) {
      textareaRef.current.style.height = "auto";
      textareaRef.current.style.height = `${Math.min(textareaRef.current.scrollHeight, 120)}px`;
    }
  }, [value]);

  const handleSend = () => {
    const trimmed = value.trim();
    if (!trimmed || disabled) return;
    onSend(trimmed);
    setValue("");
  };

  const handleKeyDown = (e: KeyboardEvent) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  };

  return (
    <div className="shrink-0 border-t border-surface-200 bg-white px-4 py-3">
      <div className="max-w-3xl mx-auto flex items-end gap-2">
        <textarea
          ref={textareaRef}
          value={value}
          onChange={(e) => setValue(e.target.value)}
          onKeyDown={handleKeyDown}
          placeholder={disabled ? "正在为您转接人工客服..." : "输入消息... (Enter 发送, Shift+Enter 换行)"}
          disabled={disabled}
          rows={1}
          className={cn(
            "flex-1 resize-none rounded-xl border border-surface-200 px-3.5 py-2.5",
            "text-sm placeholder:text-surface-400",
            "focus:outline-none focus:border-primary-300 focus:ring-1 focus:ring-primary-200",
            "bg-surface-50 disabled:bg-surface-100 disabled:cursor-not-allowed",
            "max-h-[120px]",
          )}
        />
        <button
          onClick={handleSend}
          disabled={disabled || !value.trim()}
          className={cn(
            "shrink-0 w-9 h-9 rounded-xl flex items-center justify-center transition-colors",
            value.trim() && !disabled
              ? "bg-primary-500 text-white hover:bg-primary-600 active:bg-primary-700"
              : "bg-surface-100 text-surface-300 cursor-not-allowed",
          )}
        >
          <Send size={16} />
        </button>
      </div>
    </div>
  );
}
