"use client";

import { useState, useEffect, useCallback, useMemo, type MouseEvent } from "react";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import {
  TbLayoutSidebarLeftExpand,
  TbLayoutSidebarRightExpand,
} from "react-icons/tb";
import {
  MdOutlineDelete as Delete,
  MdOutlineDevices as LocalIcon,
} from "react-icons/md";
import { FaPlus as Plus, FaCircleNotch } from "react-icons/fa6";
import {
  LuCheck,
  LuPencil,
  LuRefreshCw,
  LuSearch,
  LuServer as RemoteIcon,
  LuX,
} from "react-icons/lu";
import { useUser } from "@clerk/nextjs";

import {
  getLocalSessions,
  deleteSession,
  renameLocalSession,
  getStoredLocalSessionPreference,
  setStoredLocalSessionPreference,
} from "@/lib/utils";
import { useStore } from "@/lib/store";

export default function SideBar() {
  const [expanded, setExpanded] = useState(true);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editingTitle, setEditingTitle] = useState("");
  const [preferenceRestored, setPreferenceRestored] = useState(false);

  const pathname = usePathname();
  const router = useRouter();
  const { isSignedIn, isLoaded } = useUser();
  const {
    localSession,
    setLocalSession,
    sessions,
    setSessions,
    removeSessionById,
    renameSessionById,
    setSessionsLoaded,
  } = useStore();

  // Restore saved storage mode preference once on mount
  useEffect(() => {
    if (window.innerWidth < 1024) {
      setExpanded(false);
    }
    const savedPref = getStoredLocalSessionPreference();
    if (savedPref !== null) {
      setLocalSession(savedPref);
    }
    setPreferenceRestored(true);
  }, [setLocalSession]);

  const fetchRemoteSessions = useCallback(async () => {
    setLoading(true);
    setLoadError(null);
    try {
      const response = await fetch("/api/getRemoteSessions");
      const data = await response.json().catch(() => null);
      if (!response.ok) {
        throw new Error(data?.error || "Failed to load remote chats.");
      }
      setSessions(Array.isArray(data) ? data : []);
      setSessionsLoaded(true);
    } catch (err) {
      setLoadError(
        err instanceof Error ? err.message : "Failed to load remote chats.",
      );
      setSessionsLoaded(true);
    } finally {
      setLoading(false);
    }
  }, [setSessions, setSessionsLoaded]);

  useEffect(() => {
    if (!preferenceRestored || !isLoaded) return;

    if (isSignedIn && !localSession) {
      void fetchRemoteSessions();
    } else {
      if (!isSignedIn && !localSession) {
        setLocalSession(true);
      }
      setLoadError(null);
      setSessions(getLocalSessions());
      setSessionsLoaded(true);
      setLoading(false);
    }
  }, [
    preferenceRestored,
    isLoaded,
    isSignedIn,
    localSession,
    fetchRemoteSessions,
    setLocalSession,
    setSessions,
    setSessionsLoaded,
  ]);

  const toggleStorageMode = () => {
    const nextLocal = !localSession;
    setLocalSession(nextLocal);
    setStoredLocalSessionPreference(nextLocal);
    setSessionsLoaded(false);
  };

  const handleOpenSession = (id: string) => {
    if (editingId === id) return;
    router.push(`/chat/${id}`);
  };

  const handleDeleteSession = async (
    id: string,
    e: MouseEvent<HTMLButtonElement>,
  ) => {
    e.stopPropagation();
    if (deletingId) return;

    if (isSignedIn && !localSession) {
      setDeletingId(id);
      try {
        const res = await fetch(
          `/api/deleteRemoteSession?id=${encodeURIComponent(id)}`,
          { method: "DELETE" },
        );
        if (!res.ok) {
          throw new Error("Failed to delete remote session.");
        }
        removeSessionById(id);
      } catch (err) {
        setLoadError(
          err instanceof Error ? err.message : "Failed to delete session.",
        );
      } finally {
        setDeletingId(null);
      }
    } else {
      deleteSession(id);
      removeSessionById(id);
    }

    if (pathname.includes(id)) {
      router.push("/chat");
    }
  };

  const startRename = (
    id: string,
    currentTitle: string,
    e: MouseEvent<HTMLButtonElement>,
  ) => {
    e.stopPropagation();
    setEditingId(id);
    setEditingTitle(currentTitle);
  };

  const commitRename = async (id: string) => {
    const trimmed = editingTitle.trim();
    setEditingId(null);
    if (!trimmed) return;

    renameSessionById(id, trimmed);
    if (isSignedIn && !localSession) {
      try {
        await fetch("/api/updateRemoteSession", {
          method: "PATCH",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ id, title: trimmed }),
        });
      } catch {
        setLoadError("Failed to rename remote session.");
      }
    } else {
      renameLocalSession(id, trimmed);
    }
  };

  const filteredSessions = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    if (!query) return sessions;
    return sessions.filter((s) => s.title.toLowerCase().includes(query));
  }, [sessions, searchQuery]);

  return (
    <div className="fixed pointer-events-none top-0 left-0 pt-24 pb-6 lg:px-5 px-3 h-full z-30 flex flex-col items-start">
      <div
        className={`relative flex flex-col rounded-3xl pointer-events-auto gap-3 ${
          expanded
            ? "min-h-80 max-h-full w-72 p-4"
            : "w-12 max-h-12 min-h-0 p-0"
        } bg-[#141414]/80 border border-white/8 backdrop-blur-2xl shadow-xl shadow-black/40 transition-all duration-300 overflow-hidden`}
      >
        <div className="flex items-center w-full justify-between text-white/70 shrink-0">
          <div
            className={`pl-2 flex items-center justify-between w-full pr-10 transition-opacity duration-200 ${
              expanded ? "opacity-100" : "opacity-0 pointer-events-none"
            }`}
          >
            <div className="text-sm font-medium whitespace-nowrap">
              Chats{" "}
              <span className="text-[11px] font-normal text-orange-400/80 ml-1">
                {!localSession && isSignedIn ? "Remote" : "Local"}
              </span>
            </div>

            {isSignedIn && (
              <button
                type="button"
                onClick={toggleStorageMode}
                title={
                  localSession
                    ? "Switch to Remote Database"
                    : "Switch to Local Storage"
                }
                className="transition-colors hover:bg-white/10 p-1.5 rounded-full cursor-pointer text-white/60 hover:text-white"
              >
                {!localSession ? (
                  <LocalIcon className="size-4" />
                ) : (
                  <RemoteIcon className="size-4" />
                )}
              </button>
            )}
          </div>

          <button
            type="button"
            onClick={() => setExpanded((prev) => !prev)}
            title={expanded ? "Collapse sidebar" : "Expand sidebar"}
            className={`${
              expanded ? "right-3 top-3" : "right-1.5 top-1.5"
            } absolute transition-colors hover:bg-white/10 rounded-full p-2 cursor-pointer`}
          >
            {expanded ? (
              <TbLayoutSidebarRightExpand className="size-5" />
            ) : (
              <TbLayoutSidebarLeftExpand className="size-5" />
            )}
          </button>
        </div>

        {expanded && (
          <>
            <div className="relative shrink-0">
              <LuSearch className="size-3.5 text-white/35 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search chats..."
                className="w-full rounded-full bg-white/5 border border-white/8 pl-8 pr-3 py-1.5 text-xs text-white/80 placeholder:text-white/30 outline-none focus:border-white/20 transition-colors"
              />
            </div>

            {loadError && (
              <div className="flex items-center justify-between gap-2 rounded-xl bg-red-500/10 border border-red-500/25 px-3 py-2 text-[11px] text-red-200 shrink-0">
                <span className="truncate">{loadError}</span>
                {!localSession && (
                  <button
                    type="button"
                    onClick={() => void fetchRemoteSessions()}
                    title="Retry loading remote sessions"
                    className="shrink-0 hover:text-white cursor-pointer"
                  >
                    <LuRefreshCw className="size-3.5" />
                  </button>
                )}
              </div>
            )}

            <div className="flex flex-col gap-1 scrollbar-custom overflow-y-auto flex-1 min-h-0 pr-0.5">
              {loading ? (
                <div className="py-12 w-full text-white/50 flex justify-center">
                  <FaCircleNotch className="text-white/30 animate-spin size-5" />
                </div>
              ) : filteredSessions.length === 0 ? (
                <div className="py-12 w-full text-white/35 text-xs flex justify-center">
                  {searchQuery ? "No matching chats" : "No chats yet"}
                </div>
              ) : (
                filteredSessions.map((session) => (
                  <div
                    onClick={() => handleOpenSession(session.id)}
                    key={session.id}
                    className={`${
                      pathname.includes(session.id)
                        ? "bg-white/10 text-white"
                        : "text-white/70"
                    } hover:bg-white/7 group pl-3 pr-1 py-1.5 gap-1.5 flex items-center justify-between rounded-2xl transition-colors cursor-pointer`}
                  >
                    {editingId === session.id ? (
                      <div
                        className="flex items-center gap-1 w-full"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <input
                          autoFocus
                          value={editingTitle}
                          onChange={(e) => setEditingTitle(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") {
                              void commitRename(session.id);
                            } else if (e.key === "Escape") {
                              setEditingId(null);
                            }
                          }}
                          className="w-full bg-white/10 rounded-lg px-2 py-1 text-xs outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => void commitRename(session.id)}
                          className="p-1 text-emerald-400 hover:bg-white/10 rounded-full cursor-pointer"
                        >
                          <LuCheck className="size-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => setEditingId(null)}
                          className="p-1 text-white/50 hover:bg-white/10 rounded-full cursor-pointer"
                        >
                          <LuX className="size-3.5" />
                        </button>
                      </div>
                    ) : (
                      <>
                        <div className="truncate text-sm flex-1 min-w-0">
                          {session.title}
                        </div>
                        <div className="flex items-center gap-0.5 shrink-0 opacity-0 group-hover:opacity-100 transition-opacity">
                          <button
                            type="button"
                            onClick={(e) =>
                              startRename(session.id, session.title, e)
                            }
                            title="Rename chat"
                            className="p-1.5 rounded-full hover:bg-white/10 text-white/50 hover:text-white cursor-pointer"
                          >
                            <LuPencil className="size-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={(e) =>
                              void handleDeleteSession(session.id, e)
                            }
                            title="Delete chat"
                            disabled={deletingId === session.id}
                            className="p-1.5 rounded-full hover:bg-red-500/20 text-white/50 hover:text-red-300 cursor-pointer"
                          >
                            {deletingId === session.id ? (
                              <FaCircleNotch className="size-3.5 animate-spin" />
                            ) : (
                              <Delete className="size-3.5" />
                            )}
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                ))
              )}
            </div>

            <Link
              href="/chat"
              className="w-full pl-3 pr-1 py-1 text-sm text-white/75 hover:text-white flex items-center justify-between rounded-2xl hover:bg-white/5 transition-colors shrink-0 border border-white/5"
            >
              <span>New chat</span>
              <div className="p-1.5 rounded-full bg-orange-600/80 text-white">
                <Plus className="size-3.5" />
              </div>
            </Link>
          </>
        )}
      </div>
    </div>
  );
}
