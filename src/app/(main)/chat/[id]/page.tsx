"use client";

import { useChat } from "@ai-sdk/react";
import { DefaultChatTransport, type UIMessage } from "ai";
import { useParams, useRouter } from "next/navigation";
import {
  useEffect,
  useState,
  useCallback,
  useRef,
  useMemo,
  type FormEvent,
  type ChangeEvent,
} from "react";
import { FaCircleNotch } from "react-icons/fa6";
import {
  LuCheck,
  LuCloudOff,
  LuDownload,
  LuRotateCcw,
  LuTriangleAlert,
  LuX,
} from "react-icons/lu";
import { useUser } from "@clerk/nextjs";

import ChatUI from "@/components/ChatUI";
import InputBar from "@/components/InputBar";
import type { RemoteMessagePayload, Session } from "@/lib/types";
import {
  getSession,
  addMessagestoLocalSession,
  getStoredModel,
  setStoredModel,
} from "@/lib/utils";
import {
  extractTextFromMessage,
  formatSessionAsMarkdown,
  getMessageTimestamp,
  normalizeToUIMessage,
} from "@/lib/message-utils";
import { useStore } from "@/lib/store";

type SyncState = "idle" | "saving" | "saved" | "error";

export default function ChatEach() {
  const [loading, setLoading] = useState(true);
  const [chatError, setChatError] = useState<string | null>(null);
  const [syncState, setSyncState] = useState<SyncState>("idle");
  const [input, setInput] = useState("");

  const timestampsRef = useRef<Map<string, Date>>(new Map());
  const hydratedSessionRef = useRef<string | null>(null);
  const sentInitRef = useRef<string | null>(null);
  const syncTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const router = useRouter();
  const { user, isSignedIn } = useUser();
  const {
    localSession,
    sessions,
    sessionsLoaded,
    initChat: initText,
    setInitChat: setInitText,
    selectedModel,
    setSelectedModel,
    upsertSession,
  } = useStore();
  const { id } = useParams();
  const idStr = id?.toString();

  // Keep refs of latest values so useChat callbacks stay stable
  const localSessionRef = useRef(localSession);
  const userIdRef = useRef(user?.id);
  const selectedModelRef = useRef(selectedModel);
  const sessionsRef = useRef(sessions);
  useEffect(() => {
    localSessionRef.current = localSession;
  }, [localSession]);
  useEffect(() => {
    userIdRef.current = user?.id;
  }, [user?.id]);
  useEffect(() => {
    selectedModelRef.current = selectedModel;
  }, [selectedModel]);
  useEffect(() => {
    sessionsRef.current = sessions;
  }, [sessions]);

  useEffect(() => {
    const stored = getStoredModel();
    if (stored) setSelectedModel(stored);
  }, [setSelectedModel]);

  useEffect(() => {
    return () => {
      if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
    };
  }, []);

  const markSync = useCallback((state: SyncState) => {
    setSyncState(state);
    if (syncTimerRef.current) clearTimeout(syncTimerRef.current);
    if (state === "saved") {
      syncTimerRef.current = setTimeout(() => setSyncState("idle"), 2500);
    }
  }, []);

  const addMessagesToRemoteSession = useCallback(
    async (payloads: RemoteMessagePayload[], sessionId: string) => {
      markSync("saving");
      try {
        const res = await fetch("/api/addMessagesToRemoteSession", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            sessionId,
            messages: payloads,
          }),
        });
        if (!res.ok) {
          markSync("error");
          return;
        }
        markSync("saved");
      } catch {
        markSync("error");
      }
    },
    [markSync],
  );

  const persistUIMessage = useCallback(
    (msg: UIMessage, sessionId: string) => {
      const createdAt =
        timestampsRef.current.get(msg.id) ??
        getMessageTimestamp(msg) ??
        new Date();
      timestampsRef.current.set(msg.id, createdAt);

      const enriched: UIMessage = {
        ...msg,
        metadata: {
          ...((msg.metadata as Record<string, unknown>) ?? {}),
          createdAt: createdAt.toISOString(),
        },
      };

      if (localSessionRef.current) {
        addMessagestoLocalSession(sessionId, [enriched]);
        const updated = getSession(sessionId);
        if (updated) upsertSession(updated);
      } else if (userIdRef.current) {
        const content = extractTextFromMessage(enriched);
        const payload: RemoteMessagePayload = {
          id: enriched.id,
          role: enriched.role,
          content,
          parts: enriched.parts,
          createdAt: createdAt.toISOString(),
          sessionId,
          clerkId: userIdRef.current,
        };
        void addMessagesToRemoteSession([payload], sessionId);

        const current = sessionsRef.current.find((s) => s.id === sessionId);
        if (current) {
          const exists = current.messages.some((m) => m.id === enriched.id);
          const mergedMessages = exists
            ? current.messages.map((m) => (m.id === enriched.id ? enriched : m))
            : [...current.messages, enriched];
          upsertSession({ ...current, messages: mergedMessages });
        }
      }
    },
    [addMessagesToRemoteSession, upsertSession],
  );

  const transport = useMemo(
    () => new DefaultChatTransport({ api: "/api/chat" }),
    [],
  );

  const {
    messages,
    sendMessage,
    regenerate,
    stop,
    status,
    setMessages,
    clearError,
  } = useChat({
    id: idStr,
    transport,
    onFinish: ({ message, isError }) => {
      if (!idStr || isError) return;
      const text = extractTextFromMessage(message);
      if (!text.trim()) return;
      persistUIMessage(message, idStr);
    },
    onError: (err) => {
      let friendly = err.message || "Failed to generate a response.";
      try {
        const parsed = JSON.parse(friendly) as { error?: string };
        if (parsed?.error) friendly = parsed.error;
      } catch {
        // Keep raw message if not JSON
      }
      setChatError(friendly);
    },
  });

  const isLoading = status === "submitted" || status === "streaming";

  const sendUserText = useCallback(
    async (text: string) => {
      const trimmed = text.trim();
      if (!trimmed || !idStr) return;

      setChatError(null);
      clearError();

      const userMsgId = crypto.randomUUID();
      const now = new Date();
      timestampsRef.current.set(userMsgId, now);

      const userMessage: UIMessage = {
        id: userMsgId,
        role: "user",
        parts: [{ type: "text", text: trimmed }],
        metadata: { createdAt: now.toISOString() },
      };

      persistUIMessage(userMessage, idStr);

      await sendMessage(
        {
          id: userMsgId,
          role: "user",
          parts: [{ type: "text", text: trimmed }],
          metadata: { createdAt: now.toISOString() },
        },
        { body: { model: selectedModelRef.current } },
      );
    },
    [idStr, clearError, persistUIMessage, sendMessage],
  );

  const handleInputChange = useCallback(
    (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
      setInput(e.target.value);
    },
    [],
  );

  const handleSubmit = useCallback(
    async (e?: FormEvent<HTMLFormElement>) => {
      e?.preventDefault();
      const trimmed = input.trim();
      if (!trimmed || isLoading || !idStr) return;
      setInput("");
      await sendUserText(trimmed);
    },
    [input, isLoading, idStr, sendUserText],
  );

  const handleRegenerate = useCallback(async () => {
    if (isLoading || messages.length === 0) return;
    setChatError(null);
    clearError();
    await regenerate({ body: { model: selectedModelRef.current } });
  }, [isLoading, messages.length, clearError, regenerate]);

  const handleModelChange = useCallback(
    (model: string) => {
      setSelectedModel(model);
      setStoredModel(model);
      if (!localSession && isSignedIn && idStr) {
        void fetch("/api/updateRemoteSession", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id: idStr, model }),
        });
      }
    },
    [setSelectedModel, localSession, isSignedIn, idStr],
  );

  const handleExportMarkdown = useCallback(() => {
    if (!idStr) return;
    const session = sessions.find((s) => s.id === idStr);
    const exportSession: Session = {
      id: idStr,
      title: session?.title || "BetterClaw Chat",
      createdAt: session?.createdAt || Date.now(),
      messages,
    };
    const md = formatSessionAsMarkdown(exportSession);
    const blob = new Blob([md], { type: "text/markdown;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    const slug = (exportSession.title || "chat")
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, "")
      .slice(0, 48);
    a.href = url;
    a.download = `${slug || "betterclaw-chat"}.md`;
    a.click();
    URL.revokeObjectURL(url);
  }, [idStr, sessions, messages]);

  // Hydrate session messages once available
  useEffect(() => {
    if (!idStr) {
      router.replace("/chat");
      return;
    }

    if (hydratedSessionRef.current === idStr) return;

    if (localSession) {
      const currentSession = getSession(idStr);
      if (!currentSession) {
        router.replace("/chat");
        return;
      }

      hydratedSessionRef.current = idStr;
      if (currentSession.model) {
        setSelectedModel(currentSession.model);
      }
      const hydrated = currentSession.messages
        .map((m) => normalizeToUIMessage(m))
        .filter((m): m is UIMessage => m !== null);
      hydrated.forEach((m) => {
        const ts = getMessageTimestamp(m);
        if (ts) timestampsRef.current.set(m.id, ts);
      });
      setMessages(hydrated);
      setLoading(false);
    } else {
      const currentSession = sessions.find((session) => session.id === idStr);
      if (!currentSession) {
        if (!sessionsLoaded) return;
        router.replace("/chat");
        return;
      }

      hydratedSessionRef.current = idStr;
      if (currentSession.model) {
        setSelectedModel(currentSession.model);
      }
      const hydrated = (currentSession.messages ?? [])
        .map((m) => normalizeToUIMessage(m))
        .filter((m): m is UIMessage => m !== null);
      hydrated.forEach((m) => {
        const ts = getMessageTimestamp(m);
        if (ts) timestampsRef.current.set(m.id, ts);
      });
      setMessages(hydrated);
      setLoading(false);
    }
  }, [
    idStr,
    localSession,
    sessions,
    sessionsLoaded,
    router,
    setMessages,
    setSelectedModel,
  ]);

  // Auto-send initial prompt passed from EmptyChat once hydrated
  useEffect(() => {
    if (loading || !idStr || !initText) return;
    if (sentInitRef.current === idStr) return;
    sentInitRef.current = idStr;
    const prompt = initText;
    setInitText(null);
    void sendUserText(prompt);
  }, [loading, idStr, initText, setInitText, sendUserText]);

  const currentSessionTitle =
    sessions.find((s) => s.id === idStr)?.title || "Chat";

  return (
    <div className="relative flex w-full h-full items-center justify-center">
      {loading ? (
        <div className="flex flex-col items-center gap-3 text-white/50">
          <FaCircleNotch className="size-8 animate-spin text-orange-500/80" />
          <span className="text-xs">Loading conversation...</span>
        </div>
      ) : (
        <>
          {/* Subtle top-right chat actions */}
          <div className="fixed top-20 right-6 z-20 flex items-center gap-2">
            {!localSession && syncState !== "idle" && (
              <div
                className={`flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs backdrop-blur-xl border ${
                  syncState === "error"
                    ? "bg-red-500/15 border-red-500/30 text-red-300"
                    : "bg-white/5 border-white/10 text-white/60"
                }`}
              >
                {syncState === "saving" ? (
                  <>
                    <FaCircleNotch className="size-3 animate-spin" />
                    Saving...
                  </>
                ) : syncState === "saved" ? (
                  <>
                    <LuCheck className="size-3.5 text-emerald-400" />
                    Saved
                  </>
                ) : (
                  <>
                    <LuCloudOff className="size-3.5" />
                    Sync failed
                  </>
                )}
              </div>
            )}

            {messages.length > 0 && (
              <button
                type="button"
                onClick={handleExportMarkdown}
                title={`Export "${currentSessionTitle}" as Markdown`}
                className="flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs text-white/60 hover:text-white bg-white/5 hover:bg-white/10 border border-white/10 backdrop-blur-xl transition-colors cursor-pointer"
              >
                <LuDownload className="size-3.5" />
                <span className="hidden sm:inline">Export</span>
              </button>
            )}
          </div>

          <div className="flex flex-col p-3 overflow-y-auto scrollbar-hidden max-w-6xl w-full h-full items-center">
            <ChatUI
              messages={messages}
              isLoading={isLoading}
              onRegenerate={handleRegenerate}
            />

            {chatError && (
              <div className="w-full max-w-3xl mb-36 px-4">
                <div className="flex items-center justify-between gap-3 rounded-2xl border border-red-500/30 bg-red-500/10 px-4 py-3 text-sm text-red-200 backdrop-blur-xl">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <LuTriangleAlert className="size-4 shrink-0 text-red-400" />
                    <span className="truncate">{chatError}</span>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    {messages.length > 0 && (
                      <button
                        type="button"
                        onClick={handleRegenerate}
                        className="flex items-center gap-1 rounded-full bg-white/10 hover:bg-white/20 px-2.5 py-1 text-xs transition-colors cursor-pointer"
                      >
                        <LuRotateCcw className="size-3" />
                        Retry
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => setChatError(null)}
                      aria-label="Dismiss error"
                      className="rounded-full p-1 hover:bg-white/10 transition-colors cursor-pointer"
                    >
                      <LuX className="size-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>

          <InputBar
            input={input}
            isLoading={isLoading}
            selectedModel={selectedModel}
            onModelChange={handleModelChange}
            onStop={stop}
            handleSubmitAction={handleSubmit}
            handleInputChangeAction={handleInputChange}
          />
        </>
      )}
    </div>
  );
}
