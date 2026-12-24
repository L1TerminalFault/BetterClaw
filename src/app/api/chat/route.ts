// import { openai } from "@ai-sdk/openai";

import { createOpenRouter } from "@openrouter/ai-sdk-provider";
import { streamText } from "ai";

export async function POST(req: Request) {
  const { messages } = await req.json();

  const openrouter = createOpenRouter({
    apiKey: process.env.OPENROUTER_API_KEY,
  });

  const result = await streamText({
    model: openrouter("openai/gpt-oss-20b:free"),
    messages,
    maxOutputTokens: 2048,
    onFinish({ text }) {
      console.log("Generated text:", text);
    },
  });

  return result.toDataStreamResponse();
}

