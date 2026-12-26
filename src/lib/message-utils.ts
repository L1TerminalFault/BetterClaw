import type { UIMessage } from "ai";
import type { Session } from "./types";

export function extractTextFromMessage(message: UIMessage): string {
  if (!Array.isArray(message.parts)) return "";
  return message.parts
    .filter(
      (part): part is Extract<UIMessage["parts"][number], { type: "text" }> =>
        part.type === "text" && typeof part.text === "string",
    )
    .map((part) => part.text)
    .join("");
}

export function extractReasoningFromMessage(message: UIMessage): string {
  if (!Array.isArray(message.parts)) return "";
  return message.parts
    .filter(
      (
        part,
      ): part is Extract<UIMessage["parts"][number], { type: "reasoning" }> =>
        part.type === "reasoning" && typeof part.text === "string",
    )
    .map((part) => part.text)
    .join("");
}

export function createTextUIMessage(
  id: string,
  role: UIMessage["role"],
  text: string,
  createdAt?: Date | string | number,
): UIMessage {
  return {
    id,
    role,
    parts: [{ type: "text", text }],
    ...(createdAt !== undefined
      ? { metadata: { createdAt: new Date(createdAt).toISOString() } }
      : {}),
  };
}

/**
 * Normalizes legacy (AI SDK v3 `{ content }`) or v7 (`{ parts }`) messages into valid UIMessage objects.
 */
export function normalizeToUIMessage(raw: unknown): UIMessage | null {
  if (!raw || typeof raw !== "object") return null;
  const record = raw as {
    id?: unknown;
    role?: unknown;
    content?: unknown;
    parts?: unknown;
    metadata?: unknown;
    createdAt?: unknown;
  };

  const role: UIMessage["role"] =
    record.role === "user" ||
    record.role === "assistant" ||
    record.role === "system"
      ? record.role
      : "user";

  const id =
    typeof record.id === "string" && record.id.trim().length > 0
      ? record.id
      : crypto.randomUUID();

  let parts: UIMessage["parts"] = [];
  if (Array.isArray(record.parts) && record.parts.length > 0) {
    parts = record.parts.filter(
      (part): part is UIMessage["parts"][number] =>
        Boolean(part) &&
        typeof part === "object" &&
        "type" in part &&
        typeof (part as { type: unknown }).type === "string",
    );
  } else if (typeof record.content === "string") {
    parts = [{ type: "text", text: record.content }];
  }

  if (parts.length === 0) {
    parts = [{ type: "text", text: "" }];
  }

  const metadata =
    record.metadata && typeof record.metadata === "object"
      ? record.metadata
      : record.createdAt
        ? {
            createdAt: new Date(
              record.createdAt as string | number | Date,
            ).toISOString(),
          }
        : undefined;

  return {
    id,
    role,
    parts,
    ...(metadata !== undefined ? { metadata } : {}),
  };
}

export function getMessageTimestamp(message: UIMessage): Date | undefined {
  const metadata = message.metadata as { createdAt?: unknown } | undefined;
  if (!metadata?.createdAt) return undefined;
  const date = new Date(metadata.createdAt as string | number | Date);
  return Number.isNaN(date.getTime()) ? undefined : date;
}

export function formatSessionAsMarkdown(session: Session): string {
  const lines: string[] = [`# ${session.title || "BetterClaw Chat"}`, ""];
  if (session.createdAt) {
    lines.push(
      `> Exported from BetterClaw • ${new Date(session.createdAt).toLocaleString()}`,
    );
    lines.push("");
  }

  for (const msg of session.messages) {
    const label =
      msg.role === "user"
        ? "User"
        : msg.role === "assistant"
          ? "Assistant"
          : "System";
    lines.push(`## ${label}`);
    lines.push("");
    const text = extractTextFromMessage(msg);
    lines.push(text || "_(empty message)_");
    lines.push("");
  }

  return lines.join("\n");
}
