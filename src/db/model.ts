import mongoose from "mongoose";

import type { RemoteSession, StoredMessage } from "@/lib/types";

declare global {
  var mongooseCache:
    | {
        conn: typeof mongoose | null;
        promise: Promise<typeof mongoose> | null;
      }
    | undefined;
}

const cached =
  globalThis.mongooseCache ??
  (globalThis.mongooseCache = {
    conn: null,
    promise: null,
  });

export async function dbConnect() {
  const uri = process.env.MONGODB_URI;
  if (!uri) {
    throw new Error("MONGODB_URI environment variable is not configured");
  }

  if (cached.conn) {
    return cached.conn;
  }

  if (!cached.promise) {
    cached.promise = mongoose.connect(uri, {
      bufferCommands: false,
    });
  }

  try {
    cached.conn = await cached.promise;
  } catch (err) {
    cached.promise = null;
    throw err;
  }

  return cached.conn;
}

const sessionSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    clerkId: { type: String, required: true, index: true },
    title: { type: String, default: "New Chat" },
    model: { type: String },
    createdAt: { type: Date, default: Date.now },
  },
  { versionKey: false },
);

sessionSchema.index({ clerkId: 1, createdAt: -1 });

const messageSchema = new mongoose.Schema(
  {
    id: { type: String, required: true },
    sessionId: { type: String, required: true, index: true },
    clerkId: { type: String, required: true, index: true },
    role: {
      type: String,
      enum: ["user", "assistant", "system"],
      required: true,
    },
    content: { type: String, default: "" },
    parts: { type: mongoose.Schema.Types.Mixed, default: undefined },
    createdAt: { type: Date, default: Date.now },
  },
  { versionKey: false },
);

messageSchema.index({ clerkId: 1, sessionId: 1, createdAt: 1 });
messageSchema.index({ sessionId: 1, id: 1 }, { unique: true });

export const Message =
  mongoose.models.Message || mongoose.model("Message", messageSchema);

export const Session =
  mongoose.models.Session || mongoose.model("Session", sessionSchema);

export const addMessage = async ({
  id,
  sessionId,
  clerkId,
  createdAt,
  content,
  parts,
  role,
}: StoredMessage) => {
  const sessionDate = createdAt ? new Date(createdAt) : new Date();
  const messageObj = new Message({
    id,
    sessionId,
    clerkId,
    createdAt: Number.isNaN(sessionDate.getTime()) ? new Date() : sessionDate,
    content,
    parts,
    role,
  });
  await messageObj.save();
  return messageObj;
};

export const addSession = async ({
  id,
  clerkId,
  title,
  model,
  createdAt,
}: Omit<RemoteSession, "createdAt"> & {
  createdAt?: number | Date | string | null;
}) => {
  const parsedDate = createdAt ? new Date(createdAt) : new Date();
  const validDate = Number.isNaN(parsedDate.getTime())
    ? new Date()
    : parsedDate;

  const sessionObj = await Session.findOneAndUpdate(
    { id },
    {
      $setOnInsert: {
        id,
        clerkId,
        title: title?.trim() || "New Chat",
        ...(model ? { model } : {}),
        createdAt: validDate,
      },
    },
    { upsert: true, returnDocument: "after", lean: true },
  );

  return sessionObj;
};

export const renameSession = async (
  sessionId: string,
  clerkId: string,
  updates: { title?: string; model?: string },
) => {
  const setFields: Record<string, string> = {};
  if (typeof updates.title === "string") {
    setFields.title = updates.title.trim() || "New Chat";
  }
  if (typeof updates.model === "string" && updates.model.trim()) {
    setFields.model = updates.model.trim();
  }

  return Session.findOneAndUpdate(
    { id: sessionId, clerkId },
    { $set: setFields },
    { returnDocument: "after", lean: true },
  );
};

export const deleteSession = async (sessionId: string, clerkId: string) => {
  const deleted = await Session.findOneAndDelete({
    id: sessionId,
    clerkId,
  }).lean();

  if (deleted) {
    await Message.deleteMany({ sessionId });
  }

  return deleted;
};
