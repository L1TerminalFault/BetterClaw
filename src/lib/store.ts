import { create } from "zustand";

import type { Session } from "@/lib/types";
import { DEFAULT_MODEL } from "@/lib/gen-utils";

type AppState = {
  localSession: boolean;
  sessions: Session[];
  sessionsLoaded: boolean;
  initChat: string | null;
  selectedModel: string;
  setInitChat: (chat: string | null) => void;
  setLocalSession: (localState: boolean) => void;
  setSessions: (sessions_: Session[]) => void;
  upsertSession: (session: Session) => void;
  removeSessionById: (id: string) => void;
  renameSessionById: (id: string, title: string) => void;
  setSessionsLoaded: (loaded: boolean) => void;
  setSelectedModel: (model: string) => void;
};

export const useStore = create<AppState>((set) => ({
  localSession: true,
  sessions: [],
  sessionsLoaded: false,
  initChat: null,
  selectedModel: DEFAULT_MODEL,
  setInitChat: (chat) => set({ initChat: chat }),
  setLocalSession: (localState) => set({ localSession: localState }),
  setSessions: (sessions_) => set({ sessions: sessions_ }),
  upsertSession: (session) =>
    set((state) => {
      const exists = state.sessions.some((s) => s.id === session.id);
      if (exists) {
        return {
          sessions: state.sessions.map((s) =>
            s.id === session.id ? session : s,
          ),
        };
      }
      return { sessions: [session, ...state.sessions] };
    }),
  removeSessionById: (id) =>
    set((state) => ({
      sessions: state.sessions.filter((s) => s.id !== id),
    })),
  renameSessionById: (id, title) =>
    set((state) => ({
      sessions: state.sessions.map((s) =>
        s.id === id ? { ...s, title } : s,
      ),
    })),
  setSessionsLoaded: (loaded) => set({ sessionsLoaded: loaded }),
  setSelectedModel: (model) => set({ selectedModel: model }),
}));
