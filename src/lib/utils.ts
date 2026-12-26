"use client";

import type { UIMessage } from "ai";

import type { Session } from "./types";
import { normalizeToUIMessage } from "./message-utils";

const SESSIONS_KEY = "__betterclaw_sessions__";
const FIRST_TIME_KEY = "__betterclaw_not_first_time__";
const STORAGE_MODE_KEY = "__betterclaw_storage_mode__";
const MODEL_KEY = "__betterclaw_selected_model__";

function isBrowser(): boolean {
  return typeof window !== "undefined";
}

export const getLocalSessions = (): Session[] => {
  if (!isBrowser()) return [];
  try {
    const raw = window.localStorage.getItem(SESSIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed
      .map((s) => {
        const messages = Array.isArray(s.messages)
          ? s.messages
              .map((m: unknown) => normalizeToUIMessage(m))
              .filter((m: UIMessage | null): m is UIMessage => m !== null)
          : [];
        return {
          id: String(s.id),
          title: typeof s.title === "string" ? s.title : "New Chat",
          createdAt:
            typeof s.createdAt === "number"
              ? s.createdAt
              : s.createdAt
                ? new Date(s.createdAt).getTime()
                : Date.now(),
          model: typeof s.model === "string" ? s.model : undefined,
          messages,
        } satisfies Session;
      })
      .sort((a, b) => (b.createdAt ?? 0) - (a.createdAt ?? 0));
  } catch {
    return [];
  }
};

export const setLocalSessions = (sessions: Session[]) => {
  if (!isBrowser()) return;
  try {
    window.localStorage.setItem(SESSIONS_KEY, JSON.stringify(sessions));
  } catch {
    // Ignore storage quota errors gracefully
  }
};

export const getSession = (id: string): Session | undefined => {
  return getLocalSessions().find((session) => session.id === id);
};

export const createNewLocalSession = (
  title?: string,
  model?: string,
): Session => {
  const newSession: Session = {
    id: crypto.randomUUID(),
    createdAt: Date.now(),
    title: title?.trim() || "New Chat",
    messages: [],
    ...(model ? { model } : {}),
  };
  const previousSessions = getLocalSessions();
  setLocalSessions([newSession, ...previousSessions]);
  return newSession;
};

export const updateSession = (newSession: Session) => {
  const existing = getLocalSessions();
  const updatedSessions = existing.map((session) =>
    session.id === newSession.id ? newSession : session,
  );
  setLocalSessions(updatedSessions);
};

export const renameLocalSession = (id: string, title: string) => {
  const current = getSession(id);
  if (!current) return;
  updateSession({ ...current, title: title.trim() || "New Chat" });
};

export const addMessagestoLocalSession = (
  id: string,
  messages: UIMessage[],
) => {
  const currentSession = getSession(id);
  if (!currentSession) return;

  const existingIds = new Set(currentSession.messages.map((m) => m.id));
  const merged = [...currentSession.messages];
  for (const msg of messages) {
    const idx = existingIds.has(msg.id)
      ? merged.findIndex((m) => m.id === msg.id)
      : -1;
    if (idx >= 0) {
      merged[idx] = msg;
    } else {
      merged.push(msg);
      existingIds.add(msg.id);
    }
  }

  updateSession({ ...currentSession, messages: merged });
};

export const deleteSession = (id: string) => {
  const sessions = getLocalSessions().filter((session) => session.id !== id);
  setLocalSessions(sessions);
};

export const isFirstTimeUsage = (): boolean => {
  if (!isBrowser()) return true;
  return window.localStorage.getItem(FIRST_TIME_KEY) === null;
};

export const setNotFirstTime = () => {
  if (!isBrowser()) return;
  window.localStorage.setItem(FIRST_TIME_KEY, "1");
};

export const getStoredLocalSessionPreference = (): boolean | null => {
  if (!isBrowser()) return null;
  const val = window.localStorage.getItem(STORAGE_MODE_KEY);
  if (val === "local") return true;
  if (val === "remote") return false;
  return null;
};

export const setStoredLocalSessionPreference = (isLocal: boolean) => {
  if (!isBrowser()) return;
  window.localStorage.setItem(STORAGE_MODE_KEY, isLocal ? "local" : "remote");
};

export const getStoredModel = (): string | null => {
  if (!isBrowser()) return null;
  return window.localStorage.getItem(MODEL_KEY);
};

export const setStoredModel = (model: string) => {
  if (!isBrowser()) return;
  window.localStorage.setItem(MODEL_KEY, model);
};
