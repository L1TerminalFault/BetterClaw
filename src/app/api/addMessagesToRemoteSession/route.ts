import { auth } from "@clerk/nextjs/server";
import type { UIMessage } from "ai";

import {
  Message as MessageModel,
  Session as SessionModel,
  dbConnect,
} from "@/db/model";
import {
  extractTextFromMessage,
  normalizeToUIMessage,
} from "@/lib/message-utils";

export const POST = async (req: Request) => {
  try {
    const { userId } = await auth();
    if (!userId) {
      return Response.json({ error: "Unauthorized" }, { status: 401 });
    }

    await dbConnect();

    const body = await req.json();
    const sessionId =
      typeof body?.sessionId === "string" ? body.sessionId.trim() : "";
    const rawMessages: unknown[] = Array.isArray(body?.messages)
      ? body.messages
      : [];

    if (!sessionId) {
      return Response.json(
        { error: "sessionId is required" },
        { status: 400 },
      );
    }

    if (rawMessages.length === 0) {
      return Response.json({ ok: true, saved: 0 });
    }

    const session = await SessionModel.findOne({
      id: sessionId,
      clerkId: userId,
    }).lean();

    if (!session) {
      return Response.json({ error: "Session not found" }, { status: 404 });
    }

    const normalized: Array<{
      id: string;
      sessionId: string;
      clerkId: string;
      role: UIMessage["role"];
      content: string;
      parts: UIMessage["parts"];
      createdAt: Date;
    }> = [];

    for (const raw of rawMessages) {
      const uiMsg = normalizeToUIMessage(raw);
      if (!uiMsg) continue;

      const record = raw as { createdAt?: unknown };
      const parsedDate = record?.createdAt
        ? new Date(record.createdAt as string | number | Date)
        : new Date();
      const createdAt = Number.isNaN(parsedDate.getTime())
        ? new Date()
        : parsedDate;

      normalized.push({
        id: uiMsg.id,
        sessionId,
        clerkId: userId,
        role: uiMsg.role,
        content: extractTextFromMessage(uiMsg),
        parts: uiMsg.parts,
        createdAt,
      });
    }

    if (normalized.length === 0) {
      return Response.json({ ok: true, saved: 0 });
    }

    const ids = normalized.map((m) => m.id);
    const existing = await MessageModel.find(
      { sessionId, id: { $in: ids } },
      { id: 1 },
    ).lean();
    const existingIds = new Set(
      existing.map((doc) => String((doc as { id: string }).id)),
    );

    const newMessages = normalized.filter((m) => !existingIds.has(m.id));
    if (newMessages.length > 0) {
      try {
        await MessageModel.insertMany(newMessages, { ordered: false });
      } catch (insertError: unknown) {
        // Ignore duplicate key races on concurrent saves
        const code = (insertError as { code?: number })?.code;
        if (code !== 11000) {
          throw insertError;
        }
      }
    }

    return Response.json({ ok: true, saved: newMessages.length });
  } catch (error) {
    console.error("POST /api/addMessagesToRemoteSession error:", error);
    const message =
      error instanceof Error ? error.message : "Failed to save messages";
    return Response.json({ error: message }, { status: 500 });
  }
};
