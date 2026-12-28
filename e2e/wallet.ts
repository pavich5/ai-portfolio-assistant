import type { Page } from "@playwright/test";
import type {
  ChatEvent,
  WalletChatParams,
  WalletLink,
  WalletProvider,
} from "@tensorpass/aiconnect";

type Scenario =
  | "approved"
  | "disconnected"
  | "delayed-approval"
  | "decline"
  | "stalled"
  | "rate-limit";

type WalletEvent = "approve" | "revoke" | "switch" | "continue";

export function walletEvent(page: Page, event: WalletEvent) {
  return page.evaluate(
    (name) => window.dispatchEvent(new Event("test-" + name)),
    event,
  );
}

// Test-only implementation of the documented page ↔ wallet boundary. The
// shipped client, React provider, tool loop and /api/mcp all run unmodified.
export async function mockWallet(page: Page, scenario: Scenario = "approved") {
  await page.addInitScript((mode) => {
    let connected = !["disconnected", "delayed-approval", "decline"].includes(
      mode,
    );
    let providerName = "Test wallet";
    const listeners = new Set<(link: WalletLink) => void>();
    function link(): WalletLink {
      return connected
        ? { connected: true, providerName, model: "fixture" }
        : { connected: false };
    }
    window.addEventListener("test-revoke", () => {
      connected = false;
      listeners.forEach((listener) => listener(link()));
    });
    window.addEventListener("test-switch", () => {
      providerName = "Second wallet";
      listeners.forEach((listener) => listener(link()));
    });
    function waitFor(event: WalletEvent) {
      return new Promise<void>((resolve) =>
        window.addEventListener("test-" + event, () => resolve(), {
          once: true,
        }),
      );
    }
    const wallet: WalletProvider = {
      isAIWallet: true,
      onLink(listener) {
        listeners.add(listener);
        return () => listeners.delete(listener);
      },
      async request(
        method,
        params,
        onEvent?: (event: ChatEvent) => void,
        signal?: AbortSignal,
      ) {
        if (method === "status") return link();
        if (method === "connect") {
          if (mode === "delayed-approval") await waitFor("approve");
          if (mode === "decline")
            throw Object.assign(new Error("sensitive"), {
              status: 403,
              reason: "declined",
            });
          connected = true;
          return link();
        }
        if (method === "disconnect") {
          connected = false;
          return;
        }
        if (method !== "chat" || !connected)
          throw new Error("Unexpected wallet request");
        if (mode === "rate-limit")
          throw Object.assign(new Error("sensitive"), { status: 429 });
        if (mode === "stalled")
          return new Promise((_, reject) => {
            signal?.addEventListener("abort", () => reject(signal.reason), {
              once: true,
            });
          });
        const { messages, tools } = params as WalletChatParams;
        const last = messages.at(-1);
        const question = String(
          messages.findLast((m) => m.role === "user")?.content,
        );
        const experience = /Ludotech/.test(question);
        const match = /best fit/.test(question);
        const name = experience
          ? "get_experience"
          : match
            ? "recommend_projects"
            : "search_projects";
        if (last?.role === "user") {
          if (!tools?.some((tool) => tool.name === name))
            throw new Error("Tool not offered");
          return {
            model: "fixture",
            finishReason: "toolCalls",
            message: {
              role: "assistant",
              content: "",
              toolCalls: [
                {
                  id: "t1",
                  name,
                  arguments: experience
                    ? {}
                    : match
                      ? { jobDescription: "Stripe, PostgreSQL" }
                      : { query: "React" },
                },
              ],
            },
          };
        }
        if (
          last?.role !== "tool" ||
          !String(last.content).includes(
            experience ? "Ludotech" : "Globetrotter",
          )
        ) {
          throw new Error("Missing real tool data");
        }
        const first = experience ? "[ludotech]" : "[globetrotter]";
        const second = experience
          ? "[pabau-engineer]"
          : match
            ? "[pabau]"
            : "[cockpit]";
        onEvent?.({ kind: "text", delta: first.slice(0, 4) });
        onEvent?.({ kind: "text", delta: first.slice(4) });
        if (question.includes("stream probe")) {
          // The test must observe the partial response before it releases the rest.
          await waitFor("continue");
        }
        onEvent?.({ kind: "text", delta: second });
        return {
          model: "fixture",
          finishReason: "stop",
          message: {
            role: "assistant",
            content: first + second + " [ghost] confidential",
          },
        };
      },
    };
    Object.defineProperty(window, "aiwallet", { value: wallet });
  }, scenario);
}
