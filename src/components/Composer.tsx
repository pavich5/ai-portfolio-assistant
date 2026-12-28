import type { ConnectionState } from "@tensorpass/aiconnect";
import { ArrowUp, BookOpen, Square } from "lucide-react";
import type { RefObject } from "react";

import { walletReady } from "@/assistant/wallet";
import { MAX_INPUT } from "@/portfolio/limits";

type ComposerProps = {
  input: RefObject<HTMLTextAreaElement | null>;
  active: boolean;
  busy: boolean;
  draft: string;
  warning: string;
  state: ConnectionState;
  edit: (value: string) => void;
  send: () => void;
  stop: () => void;
  openWallet: () => void;
  openSources: () => void;
};

export function Composer({
  input,
  active,
  busy,
  draft,
  warning,
  state,
  edit,
  send,
  stop,
  openWallet,
  openSources,
}: ComposerProps) {
  const connected = walletReady(state);
  const waiting = state.status === "checking" || state.status === "connecting";
  const status = connected
    ? state.providerName
    : waiting
      ? "Checking wallet"
      : "Wallet disconnected";
  const canSend = !waiting && !busy && Boolean(draft.trim());
  return (
    <>
      <form
        className="composer"
        autoComplete="off"
        onSubmit={(event) => {
          event.preventDefault();
          if (!canSend) return;
          // Keep focus on a stable control when the send button becomes Stop.
          input.current?.focus({ preventScroll: true });
          send();
        }}
      >
        <textarea
          ref={input}
          autoComplete="off"
          aria-label="Ask about Antonio"
          aria-describedby="input-note"
          aria-invalid={Boolean(warning)}
          maxLength={MAX_INPUT}
          rows={2}
          dir="auto"
          placeholder={
            active
              ? "Ask a follow-up…"
              : "Ask a question or paste a job description…"
          }
          value={draft}
          onChange={(event) => edit(event.target.value)}
          onKeyDown={(event) => {
            if (
              event.key === "Enter" &&
              !event.shiftKey &&
              !event.nativeEvent.isComposing &&
              !window.matchMedia("(pointer: coarse)").matches
            ) {
              event.preventDefault();
              if (canSend && !event.repeat)
                event.currentTarget.form?.requestSubmit();
            }
          }}
        />
        <div className="composer-bar">
          <button
            className="source-button"
            aria-haspopup="dialog"
            type="button"
            onClick={openSources}
          >
            <BookOpen size={16} aria-hidden />
            Sources
          </button>
          <div className="spacer" />
          {draft.length > MAX_INPUT - 500 && (
            <span className="count">
              {draft.length}/{MAX_INPUT}
            </span>
          )}
          <button
            type="button"
            className="status"
            aria-haspopup="dialog"
            onClick={openWallet}
            aria-label={status + ". Wallet settings"}
          >
            <span className={"dot" + (connected ? " online" : "")} />
            <span>
              {!connected && !waiting ? (
                <>
                  <span className="full-status">Wallet </span>disconnected
                </>
              ) : (
                status
              )}
            </span>
          </button>
          {busy ? (
            <button
              key="stop"
              type="button"
              className="send"
              aria-label="Stop response"
              onClick={() => {
                input.current?.focus({ preventScroll: true });
                stop();
              }}
            >
              <Square size={16} fill="currentColor" />
            </button>
          ) : (
            <button
              key="send"
              type="submit"
              className="send"
              aria-label="Send question"
              disabled={!canSend}
            >
              <ArrowUp size={22} strokeWidth={2.2} />
            </button>
          )}
        </div>
      </form>
      <div
        id="input-note"
        className={warning || draft.trim() ? "input-note" : "sr-only"}
      >
        {warning ? (
          <span role="alert">{warning}</span>
        ) : (
          "Use public details only. Your AI provider receives this question."
        )}
      </div>
    </>
  );
}
