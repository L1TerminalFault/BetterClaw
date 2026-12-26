import { createOpenRouter } from "@openrouter/ai-sdk-provider";
import { convertToModelMessages, streamText, type UIMessage } from "ai";

import { DEFAULT_MODEL, models } from "@/lib/gen-utils";
import { normalizeToUIMessage } from "@/lib/message-utils";

const allowedModels = new Set(models);

const DEFAULT_INSTRUCTIONS =
  "You are BetterClaw, a helpful, concise, and friendly AI assistant. Format code and structured content cleanly using Markdown.";

export async function POST(req: Request) {
  try {
    const apiKey = process.env.OPENROUTER_API_KEY;
    if (!apiKey) {
      return Response.json(
        {
          error:
            "OPENROUTER_API_KEY is not configured. Add it to your .env.local file and restart the server.",
        },
        { status: 500 },
      );
    }

    const body = await req.json();
    const rawMessages: unknown[] = Array.isArray(body?.messages)
      ? body.messages
      : [];

    const normalizedMessages: UIMessage[] = rawMessages
      .map((m) => normalizeToUIMessage(m))
      .filter(
        (m): m is UIMessage =>
          m !== null && (m.role === "user" || m.role === "assistant"),
      );

    if (normalizedMessages.length === 0) {
      return Response.json(
        { error: "At least one user or assistant message is required." },
        { status: 400 },
      );
    }

    const requestedModel =
      typeof body?.model === "string" ? body.model.trim() : "";
    const selectedModel =
      requestedModel && allowedModels.has(requestedModel)
        ? requestedModel
        : DEFAULT_MODEL;

    const customInstructions =
      typeof body?.systemPrompt === "string" && body.systemPrompt.trim()
        ? body.systemPrompt.trim()
        : DEFAULT_INSTRUCTIONS;

    const openrouter = createOpenRouter({ apiKey });

    const modelMessages = await convertToModelMessages(normalizedMessages, {
      ignoreIncompleteToolCalls: true,
    });

    const result = streamText({
      model: openrouter.chat(selectedModel),
      instructions: customInstructions,
      messages: modelMessages,
      maxOutputTokens: 4096,
      abortSignal: req.signal,
    });

    return result.toUIMessageStreamResponse({
      onError: (error) => {
        if (error instanceof Error) {
          return error.message;
        }
        return typeof error === "string"
          ? error
          : "An unexpected error occurred while generating a response.";
      },
    });
  } catch (error) {
    console.error("POST /api/chat error:", error);
    const message =
      error instanceof Error ? error.message : "Internal Server Error";
    return Response.json({ error: message }, { status: 500 });
  }
}
