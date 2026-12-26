import { auth } from "@clerk/nextjs/server";
import type { UIMessage } from "ai";

import {
  dbConnect,
  Message as MessageModel,
  Session as SessionModel,
} from "@/db/model";
import { normalizeToUIMessage } from "@/lib/message-utils";
import type { Session } from "@/lib/types";

type LeanSession = {
  id: string;
  clerkId: string;
  title?: string;
  model?: string;
  createdAt?: Date | string | number | null;
};

type LeanMessage = {
  id?: string;
  sessionId: string;
  clerkId?: string;
  role: string;
  content?: string;
  parts?: unknown;
  createdAt?: Date | string | number | null;
};

export const GET = async () => {
  try {
    const { userId } = await auth();
    if (!userId) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();

    const userSessions = (await SessionModel.find({ clerkId: userId })
      .sort({ createdAt: -1 })
      .lean()) as unknown as LeanSession[];

    if (userSessions.length === 0) {
      return Response.json([]);
    }

    const sessionIds = userSessions.map((s) => s.id);

    // Query by owned sessionIds so legacy messages saved before clerkId was in schema still load
    const userMessages = (await MessageModel.find({
      sessionId: { $in: sessionIds },
    })
      .sort({ createdAt: 1 })
      .lean()) as unknown as LeanMessage[];

    const messagesBySession = new Map<string, UIMessage[]>();
    for (const rawMsg of userMessages) {
      const normalized = normalizeToUIMessage(rawMsg);
      if (!normalized) continue;
      const list = messagesBySession.get(rawMsg.sessionId) ?? [];
      list.push(normalized);
      messagesBySession.set(rawMsg.sessionId, list);
    }

    const resSessions: Session[] = userSessions.map((session) => ({
      id: session.id,
      title: session.title || "New Chat",
      model: session.model,
      createdAt: session.createdAt
        ? new Date(session.createdAt).getTime()
        : Date.now(),
      messages: messagesBySession.get(session.id) ?? [],
    }));

    return Response.json(resSessions);
  } catch (error) {
    console.error("GET /api/getRemoteSessions error:", error);
    const message =
      error instanceof Error ? error.message : "Failed to load sessions";
    return Response.json({ error: message }, { status: 500 });
  }
};
