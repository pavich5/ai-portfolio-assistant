import type { McpToolSource } from "@tensorpass/aiconnect";
import { useAiConnect } from "@tensorpass/aiconnect-react";
import { useCallback, useEffect, useRef, useState } from "react";

import { askPortfolio, validateInput, type Answer } from "./conversation";
import { errorMessage } from "./errors";
import type { Evidence } from "./evidence";
import { walletReady } from "./wallet";

const MAX_TURNS = 30;
const REQUEST_TIMEOUT_MS = 90_000;

type TurnState =
  | { status: "pending"; evidence: Evidence[]; activity: string }
  | ({ status: "complete" } & Answer)
  | { status: "failed"; problem: string; evidence: [] };

export type Turn = { id: number; question: string } & TurnState;

export function useAssistant(openWallet: () => void) {
  const { client, state } = useAiConnect();
  const [turns, setTurns] = useState<Turn[]>([]);
  const [warning, setWarning] = useState("");
  const [draft, setDraft] = useState("");
  const current = useRef<AbortController | null>(null);
  const sequence = useRef(0);
  const tools = useRef<McpToolSource | null>(null);

  const discardRequest = useCallback(() => {
    // Release ownership before abort so the listener cannot restore an old turn.
    const active = current.current;
    current.current = null;
    active?.abort();
  }, []);

  const reset = useCallback(() => {
    discardRequest();
    setWarning("");
    setDraft("");
    setTurns([]);
  }, [discardRequest]);

  useEffect(() => {
    let previous = client.state;
    const unsubscribe = client.subscribe((next) => {
      // Never silently forward history to a different account or model.
      if (
        walletReady(previous) &&
        (!walletReady(next) ||
          previous.providerName !== next.providerName ||
          previous.model !== next.model ||
          previous.session !== next.session)
      )
        reset();
      previous = next;
    });
    return () => {
      unsubscribe();
      discardRequest();
    };
  }, [client, discardRequest, reset]);

  function edit(value: string) {
    setDraft(value);
    setWarning("");
  }

  async function submit(text: string, mode: "send" | "retry") {
    // Lock synchronously, even if the second submit precedes React's render.
    if (current.current) return;
    const validation = validateInput(text);
    if (validation) {
      setWarning(validation);
      return;
    }
    const connection = client.state;
    if (!walletReady(connection)) {
      openWallet();
      return;
    }

    const controller = new AbortController();
    const { signal } = controller;
    current.current = controller;
    // A retry replaces the failed turn without discarding the next draft.
    const previous =
      mode === "retry" ? turns.slice(0, -1) : turns.slice(-(MAX_TURNS - 1));
    if (mode === "send") edit("");
    const id = ++sequence.current;
    const question = text.trim();

    function publish(result: TurnState) {
      if (controller === current.current)
        setTurns([...previous, { id, question, ...result }]);
    }

    let evidence: Evidence[] = [];
    const report = (activity: string) =>
      publish({ status: "pending", activity, evidence });
    report("Consulting your AI");
    const timer = window.setTimeout(
      () => controller.abort("timeout"),
      REQUEST_TIMEOUT_MS,
    );
    // Give control back even when the provider never settles its promise.
    signal.addEventListener(
      "abort",
      () => {
        window.clearTimeout(timer);
        if (current.current !== controller) return;
        const problem =
          signal.reason === "timeout"
            ? "The request timed out. Try a shorter question."
            : "Response stopped.";
        publish({ status: "failed", problem, evidence: [] });
        current.current = null;
      },
      { once: true },
    );

    try {
      // Defer the MCP client and its protocol validators until the first send.
      if (!tools.current) {
        const { McpToolSource } = await import("@tensorpass/aiconnect/mcp");
        signal.throwIfAborted();
        tools.current = new McpToolSource("/api/mcp", "AI Portfolio Assistant");
      }
      const answer = await askPortfolio({
        question,
        history: previous.filter(
          (turn) => turn.status === "complete" && turn.evidence.length,
        ),
        session: connection.session,
        tools: tools.current,
        signal,
        onActivity: report,
        onEvidence: (items) => {
          evidence = items;
          report("Reading sources");
        },
      });
      publish({ status: "complete", ...answer });
    } catch (error) {
      publish({ status: "failed", problem: errorMessage(error), evidence: [] });
    } finally {
      window.clearTimeout(timer);
      if (current.current === controller) current.current = null;
    }
  }

  function send() {
    void submit(draft, "send");
  }

  function retry() {
    const last = turns.at(-1);
    if (last?.status === "failed") void submit(last.question, "retry");
  }

  return {
    busy: turns.at(-1)?.status === "pending",
    draft,
    edit,
    turns,
    state,
    reset,
    send,
    retry,
    warning,
    stop: () => current.current?.abort(),
  };
}
