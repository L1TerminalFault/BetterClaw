"use client";

import {
  useEffect,
  useRef,
  type ChangeEvent,
  type FormEvent,
  type KeyboardEvent,
} from "react";
import { LuSendHorizontal, LuSquare } from "react-icons/lu";

import { formatModelLabel, models } from "@/lib/gen-utils";

export default function InputBar({
  handleSubmitAction,
  input,
  isLoading = false,
  selectedModel,
  onModelChange,
  onStop,
  handleInputChangeAction,
}: {
  handleSubmitAction: (e?: FormEvent<HTMLFormElement>) => void;
  input: string;
  isLoading?: boolean;
  selectedModel?: string;
  onModelChange?: (model: string) => void;
  onStop?: () => void;
  handleInputChangeAction: (
    e: ChangeEvent<HTMLInputElement> | ChangeEvent<HTMLTextAreaElement>,
  ) => void;
}) {
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);

  useEffect(() => {
    const el = textareaRef.current;
    if (!el) return;
    el.style.height = "auto";
    el.style.height = `${Math.min(el.scrollHeight, 180)}px`;
  }, [input]);

  const handleKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      if (!isLoading && input.trim()) {
        handleSubmitAction();
      }
    }
  };

  return (
    <div className="fixed bottom-0 left-0 z-20 w-full px-4 sm:px-10 pb-6 flex flex-col items-center justify-center pointer-events-none">
      <div className="pointer-events-auto flex flex-col w-full max-w-3xl gap-2">
        <div className="flex w-full bg-[#161616]/85 focus-within:border-white/15 hover:border-white/10 transition-all border border-white/8 rounded-3xl shadow-2xl shadow-black/50 backdrop-blur-2xl">
          <form
            onSubmit={handleSubmitAction}
            className="w-full flex items-end gap-1 p-1.5 pl-4"
          >
            <textarea
              ref={textareaRef}
              rows={1}
              value={input}
              placeholder="Say something... (Shift+Enter for new line)"
              onChange={handleInputChangeAction}
              onKeyDown={handleKeyDown}
              className="py-3 pr-2 outline-none w-full resize-none bg-transparent text-sm sm:text-base placeholder:text-white/30 max-h-44 scrollbar-hidden"
            />
            {isLoading && onStop ? (
              <button
                type="button"
                onClick={onStop}
                title="Stop generating"
                className="p-2 shrink-0 cursor-pointer"
              >
                <div className="flex size-9 items-center justify-center rounded-full bg-orange-600/80 hover:bg-orange-600 text-white transition-colors">
                  <LuSquare className="size-3.5 fill-current" />
                </div>
              </button>
            ) : (
              <button
                type="submit"
                disabled={!input.trim()}
                title="Send message"
                className="p-2 shrink-0 disabled:cursor-not-allowed cursor-pointer"
              >
                <LuSendHorizontal
                  className={`p-2 size-9 rounded-full transition-all ${
                    input.trim()
                      ? "bg-orange-600 hover:bg-orange-500 text-white"
                      : "text-white/25"
                  }`}
                />
              </button>
            )}
          </form>
        </div>

        {selectedModel && onModelChange && (
          <div className="flex items-center justify-between px-3">
            <select
              value={selectedModel}
              onChange={(e) => onModelChange(e.target.value)}
              aria-label="Select AI model"
              className="rounded-full bg-white/5 hover:bg-white/10 border border-white/8 px-3 py-1 text-[11px] text-white/60 outline-none backdrop-blur-xl transition-colors cursor-pointer"
            >
              {models.map((modelId) => (
                <option key={modelId} value={modelId} className="bg-[#141414]">
                  {formatModelLabel(modelId)}
                </option>
              ))}
            </select>
            <span className="text-[11px] text-white/30 hidden sm:inline">
              Enter to send • Shift+Enter for newline
            </span>
          </div>
        )}
      </div>
    </div>
  );
}
