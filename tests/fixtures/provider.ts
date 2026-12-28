import type {
  ChatResponse,
  ProviderSession,
  ToolCall,
} from "@tensorpass/aiconnect";
import { vi } from "vitest";

import type { Question } from "@/assistant/conversation";

import { createClient } from "./mcp-client";

// Script just the provider. The real AI Connect loop, guard, MCP client,
// Next.js handler and portfolio functions run without a browser or account.
export function fixture() {
  const chat = vi.fn<ProviderSession["chat"]>();
  const controller = new AbortController();
  const exchanges: string[] = [];
  const onActivity = vi.fn<Question["onActivity"]>();
  const onEvidence = vi.fn<Question["onEvidence"]>();
  const input: Question = {
    question: "Which projects use React?",
    history: [],
    session: { providerId: "fixture", model: "fixture", chat },
    tools: createClient(exchanges),
    signal: controller.signal,
    onActivity,
    onEvidence,
  };
  return { input, chat, controller, exchanges, onActivity, onEvidence };
}

export function requestTools(...toolCalls: ToolCall[]): ChatResponse {
  return {
    model: "fixture",
    finishReason: "toolCalls",
    message: { role: "assistant", content: "", toolCalls },
  };
}

export function answer(content: string): ChatResponse {
  return {
    model: "fixture",
    finishReason: "stop",
    message: { role: "assistant", content },
  };
}

export const search = {
  id: "s",
  name: "search_projects",
  arguments: { query: "React" },
};
