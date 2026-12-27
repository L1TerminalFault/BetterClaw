import type { UIMessage } from "ai";
import type { IconType } from "react-icons";

export type Session = {
  id: string;
  title: string;
  messages: UIMessage[];
  createdAt: number;
  model?: string;
};

export type StarterPrompt = {
  id: number;
  title: string;
  prompt: string;
  icon: IconType;
};

export type RemoteSession = {
  id: string;
  clerkId: string;
  title: string;
  createdAt: number | Date;
  model?: string;
};

export type StoredMessage = {
  id: string;
  clerkId: string;
  sessionId: string;
  role: UIMessage["role"];
  content: string;
  parts?: UIMessage["parts"];
  createdAt: Date | string | number;
};

export type RemoteMessagePayload = {
  id: string;
  role: UIMessage["role"];
  content: string;
  parts?: UIMessage["parts"];
  createdAt?: Date | string | number;
  sessionId?: string;
  clerkId?: string;
};
