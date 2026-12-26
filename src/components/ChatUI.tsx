"use client";

import type { UIMessage } from "ai";
import { useEffect, useRef } from "react";

import MessageElm from "@/components/Message";

export default function ChatUI({
  messages,
  isLoading,
  onRegenerate,
}: {
  messages: UIMessage[];
  isLoading: boolean;
  onRegenerate?: () => void;
}) {
  const bottomRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, isLoading]);

  let lastAssistantIndex = -1;
  for (let i = messages.length - 1; i >= 0; i--) {
    if (messages[i].role === "assistant") {
      lastAssistantIndex = i;
      break;
    }
  }

  return (
    <div className="flex max-w-6xl w-full flex-1 gap-3 items-center flex-col">
      <div className="flex flex-col gap-3 p-3 w-full max-w-4xl pt-24 pb-44">
        {messages.map((message, index) => (
          <MessageElm
            key={message.id}
            message={message}
            isLastAssistant={index === lastAssistantIndex}
            isLoading={isLoading}
            onRegenerate={onRegenerate}
          />
        ))}

        {isLoading &&
          (messages.length === 0 ||
            messages[messages.length - 1]?.role === "user") && (
            <div className="flex w-full pl-3">
              <div className="flex items-center gap-1.5 px-4 py-3 rounded-full bg-orange-200/5 border border-orange-200/10 rounded-bl-sm">
                <div className="size-1.5 animate-pulse rounded-full bg-orange-400/70" />
                <div className="size-1.5 animate-pulse rounded-full [animation-delay:150ms] bg-orange-400/70" />
                <div className="size-1.5 animate-pulse rounded-full [animation-delay:300ms] bg-orange-400/70" />
              </div>
            </div>
          )}

        <div ref={bottomRef} />
      </div>
    </div>
  );
}
