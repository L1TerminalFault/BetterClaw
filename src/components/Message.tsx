"use client";

import type { UIMessage } from "ai";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Prism as SyntaxHighlighter } from "react-syntax-highlighter";
import { vscDarkPlus } from "react-syntax-highlighter/dist/esm/styles/prism";
import { LuCheck, LuCopy, LuRotateCcw, LuSparkles } from "react-icons/lu";
import { useState, type ReactNode } from "react";

import {
  extractReasoningFromMessage,
  extractTextFromMessage,
} from "@/lib/message-utils";

function CodeBlock({
  language,
  code,
}: {
  language: string;
  code: string;
}) {
  const [copied, setCopied] = useState(false);

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1200);
    } catch {
      // Clipboard API unavailable
    }
  };

  return (
    <div className="relative my-3 overflow-hidden rounded-xl border border-white/10 bg-[#141414]">
      <div className="flex items-center justify-between bg-white/5 px-3 py-1.5 text-xs text-white/50">
        <span className="font-mono">{language || "text"}</span>
        <button
          type="button"
          onClick={handleCopyCode}
          className="flex items-center gap-1 rounded-md px-2 py-0.5 hover:bg-white/10 hover:text-white transition-colors cursor-pointer"
        >
          {copied ? (
            <>
              <LuCheck className="size-3.5 text-emerald-400" />
              Copied
            </>
          ) : (
            <>
              <LuCopy className="size-3.5" />
              Copy
            </>
          )}
        </button>
      </div>
      <SyntaxHighlighter
        style={vscDarkPlus}
        language={language || "text"}
        PreTag="div"
        customStyle={{
          margin: 0,
          background: "transparent",
          padding: "0.875rem 1rem",
          fontSize: "0.85rem",
        }}
      >
        {code}
      </SyntaxHighlighter>
    </div>
  );
}

export default function Message({
  message,
  isLastAssistant = false,
  isLoading = false,
  onRegenerate,
}: {
  message: UIMessage;
  isLastAssistant?: boolean;
  isLoading?: boolean;
  onRegenerate?: () => void;
}) {
  const [copied, setCopied] = useState(false);
  const text = extractTextFromMessage(message);
  const reasoning = extractReasoningFromMessage(message);

  const handleCopy = async () => {
    if (copied || !text) return;
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1200);
    } catch {
      // Clipboard API unavailable
    }
  };

  if (message.role === "user") {
    return (
      <div className="flex flex-col group gap-1.5 w-full items-end">
        <div className="items-end flex max-w-[85%] sm:max-w-[70%] flex-col gap-1">
          <div className="flex px-5 py-3 mr-3 rounded-br-sm bg-white/8 border border-white/5 overflow-hidden rounded-3xl whitespace-pre-wrap break-words text-white/95">
            {text}
          </div>
          <div className="flex w-full justify-between items-center gap-4">
            <button
              type="button"
              onClick={handleCopy}
              title="Copy message"
              className="pl-4 p-1 flex hover:opacity-100 opacity-0 group-hover:opacity-60 transition-opacity rounded-lg cursor-pointer"
            >
              {copied ? (
                <LuCheck className="size-3.5 text-emerald-400" />
              ) : (
                <LuCopy className="text-white size-3.5" />
              )}
            </button>

            <div className="flex flex-col gap-1 items-end">
              <div className="p-1.5 rounded-full mr-1 bg-white/5" />
              <div className="p-0.5 rounded-full bg-white/8" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (message.role === "assistant") {
    return (
      <div className="flex flex-col group gap-1.5 w-full items-start pr-2 sm:pr-9">
        <div className="flex flex-col gap-1 items-start max-w-full sm:max-w-[90%]">
          <div className="pl-3 w-full">
            <div className="flex flex-col gap-2 px-5 py-3 max-w-full rounded-bl-sm overflow-x-auto scrollbar-custom bg-orange-200/5 border border-orange-200/8 rounded-3xl">
              {reasoning && (
                <details className="rounded-xl bg-black/25 border border-white/8 px-3 py-2 text-xs text-white/60">
                  <summary className="flex items-center gap-1.5 cursor-pointer select-none font-medium text-orange-300/80">
                    <LuSparkles className="size-3.5" />
                    Thinking
                  </summary>
                  <div className="mt-2 whitespace-pre-wrap leading-relaxed text-white/50">
                    {reasoning}
                  </div>
                </details>
              )}

              {text ? (
                <div className="prose prose-invert prose-sm sm:prose-base max-w-none prose-pre:p-0 prose-pre:bg-transparent prose-a:text-orange-400">
                  <ReactMarkdown
                    remarkPlugins={[remarkGfm]}
                    components={{
                      code({
                        className,
                        children,
                        ...props
                      }: {
                        className?: string;
                        children?: ReactNode;
                      }) {
                        const match = /language-(\w+)/.exec(className || "");
                        const codeString = String(children ?? "").replace(
                          /\n$/,
                          "",
                        );
                        const isBlock =
                          Boolean(match) || codeString.includes("\n");

                        if (isBlock) {
                          return (
                            <CodeBlock
                              language={match ? match[1] : ""}
                              code={codeString}
                            />
                          );
                        }

                        return (
                          <code
                            className="rounded bg-white/10 px-1.5 py-0.5 text-[0.875em] text-orange-200"
                            {...props}
                          >
                            {children}
                          </code>
                        );
                      },
                    }}
                  >
                    {text}
                  </ReactMarkdown>
                </div>
              ) : (
                <span className="text-sm italic text-white/40">
                  Thinking...
                </span>
              )}
            </div>
          </div>

          <div className="flex w-full items-center justify-between gap-4">
            <div className="flex flex-col gap-1 items-start">
              <div className="p-1.5 rounded-full ml-1 bg-orange-500/8" />
              <div className="p-0.5 rounded-full bg-orange-500/12" />
            </div>

            <div className="flex items-center gap-1 pr-2">
              {isLastAssistant && !isLoading && onRegenerate && (
                <button
                  type="button"
                  onClick={onRegenerate}
                  title="Regenerate response"
                  className="p-1.5 flex items-center gap-1 text-xs text-white/60 hover:text-white opacity-0 group-hover:opacity-100 transition-opacity rounded-lg hover:bg-white/5 cursor-pointer"
                >
                  <LuRotateCcw className="size-3.5" />
                </button>
              )}
              <button
                type="button"
                onClick={handleCopy}
                title="Copy response"
                className="p-1.5 flex hover:opacity-100 opacity-0 group-hover:opacity-60 transition-opacity rounded-lg hover:bg-white/5 cursor-pointer"
              >
                {copied ? (
                  <LuCheck className="size-3.5 text-emerald-400" />
                ) : (
                  <LuCopy className="text-white size-3.5" />
                )}
              </button>
            </div>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="text-white/70 bg-red-500/15 border border-red-500/20 px-4 py-2 rounded-2xl text-sm">
      {text}
    </div>
  );
}
