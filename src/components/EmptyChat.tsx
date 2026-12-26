"use client";

import { useState, useEffect, useRef, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { LuSendHorizontal as SendIcon, LuTriangleAlert } from "react-icons/lu";
import { FaCircleNotch } from "react-icons/fa6";
import { useUser } from "@clerk/nextjs";

import {
  createNewLocalSession,
  getStoredModel,
  setStoredModel,
} from "@/lib/utils";
import {
  formatModelLabel,
  getRandomGreeting,
  listOfStarterPrompts,
  models,
} from "@/lib/gen-utils";
import type { Session, StarterPrompt } from "@/lib/types";
import { useStore } from "@/lib/store";

export default function EmptyChat() {
  const [textInput, setTextInput] = useState("");
  const [currentGreeting, setCurrentGreeting] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  const router = useRouter();
  const {
    localSession,
    setInitChat,
    upsertSession,
    selectedModel,
    setSelectedModel,
  } = useStore();
  const { user, isSignedIn } = useUser();

  useEffect(() => {
    inputRef.current?.focus();
    setCurrentGreeting(getRandomGreeting());
    const stored = getStoredModel();
    if (stored) setSelectedModel(stored);
  }, [setSelectedModel]);

  const handleModelChange = (model: string) => {
    setSelectedModel(model);
    setStoredModel(model);
  };

  const addNewLocalSession = (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed) return;
    const created = createNewLocalSession(trimmed, selectedModel);
    upsertSession(created);
    setInitChat(trimmed);
    router.push(`/chat/${created.id}`);
  };

  const addNewRemoteSession = async (promptText: string) => {
    const trimmed = promptText.trim();
    if (!trimmed) return;
    if (!user?.id) {
      setError("Please sign in to save chats to the remote database.");
      return;
    }

    setError(null);
    setLoading(true);
    const id = crypto.randomUUID();
    const newSession = {
      id,
      title: trimmed,
      createdAt: Date.now(),
      model: selectedModel,
    };

    try {
      const response = await fetch("/api/addRemoteSession", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(newSession),
      });

      const data = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(data?.error || "Failed to create remote session.");
      }

      const createdSession: Session = {
        id: data?.id || id,
        title: data?.title || trimmed,
        createdAt: data?.createdAt || newSession.createdAt,
        model: data?.model || selectedModel,
        messages: [],
      };

      upsertSession(createdSession);
      setInitChat(trimmed);
      router.push(`/chat/${createdSession.id}`);
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Could not reach remote database. Try switching to Local mode.",
      );
      setLoading(false);
    }
  };

  const startSession = (promptText: string) => {
    if (localSession || !isSignedIn) {
      addNewLocalSession(promptText);
    } else {
      void addNewRemoteSession(promptText);
    }
  };

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    startSession(textInput);
  };

  const selectButton = (elm: StarterPrompt) => {
    setTextInput(elm.prompt);
    startSession(elm.prompt);
  };

  return (
    <div className="flex flex-col gap-10 w-full h-full items-center justify-center px-4">
      {loading ? (
        <div className="flex flex-col items-center gap-3 text-white/50">
          <FaCircleNotch className="size-8 animate-spin text-orange-500/80" />
          <span className="text-xs">Creating chat...</span>
        </div>
      ) : (
        <div className="flex flex-col gap-8 w-full max-w-3xl items-center justify-center pb-16">
          <h1 className="md:p-4 lg:text-5xl text-3xl text-center font-light tracking-tight text-white/90 min-h-14">
            {currentGreeting}
          </h1>

          {error && (
            <div className="flex items-center gap-2 rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-2.5 text-xs text-red-200 max-w-xl">
              <LuTriangleAlert className="size-4 shrink-0 text-red-400" />
              <span>{error}</span>
            </div>
          )}

          <div className="flex w-full flex-col items-center gap-6">
            <div className="flex bg-white/6 w-full max-w-2xl focus-within:border-white/15 hover:border-white/10 transition-all border border-white/8 rounded-full shadow-xl shadow-black/30 backdrop-blur-2xl">
              <form onSubmit={handleSubmit} className="w-full flex items-center">
                <input
                  ref={inputRef}
                  type="text"
                  value={textInput}
                  placeholder="Say something..."
                  onChange={(e) => setTextInput(e.target.value)}
                  className="p-4 px-6 outline-none w-full bg-transparent text-sm sm:text-base placeholder:text-white/30"
                />
                <button
                  type="submit"
                  disabled={!textInput.trim()}
                  className="p-2 shrink-0 cursor-pointer disabled:cursor-not-allowed"
                >
                  <SendIcon
                    className={`p-2 size-9 rounded-full transition-all ${
                      textInput.trim()
                        ? "bg-orange-600 hover:bg-orange-500 text-white"
                        : "text-white/25"
                    }`}
                  />
                </button>
              </form>
            </div>

            <div className="flex items-center gap-3 text-xs text-white/45">
              <span>Model:</span>
              <select
                value={selectedModel}
                onChange={(e) => handleModelChange(e.target.value)}
                aria-label="Select AI model"
                className="rounded-full bg-white/5 hover:bg-white/10 border border-white/8 px-3 py-1.5 text-xs text-white/75 outline-none backdrop-blur-xl transition-colors cursor-pointer"
              >
                {models.map((modelId) => (
                  <option key={modelId} value={modelId} className="bg-[#141414]">
                    {formatModelLabel(modelId)}
                  </option>
                ))}
              </select>
              <span className="hidden sm:inline text-white/30">
                • Saving to {localSession || !isSignedIn ? "Local" : "Remote DB"}
              </span>
            </div>

            <div className="gap-2.5 flex justify-center flex-wrap max-w-2xl">
              {listOfStarterPrompts.map((elm) => (
                <button
                  type="button"
                  key={elm.id}
                  onClick={() => selectButton(elm)}
                  className="px-4 py-2 flex gap-2.5 items-center text-xs sm:text-sm border border-white/8 shadow-md transition-colors shadow-black/30 hover:bg-white/10 hover:border-white/15 bg-white/5 rounded-full cursor-pointer"
                >
                  <elm.icon className="size-4 text-orange-400/90" />
                  {elm.title}
                </button>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
