import { BrandMark } from "@tensorpass/aiconnect-react";
import {
  ArrowUpRight,
  BriefcaseBusiness,
  CodeXml,
  FolderOpen,
  ScanText,
  SquarePen,
  WalletMinimal,
} from "lucide-react";
import { useRef, useState } from "react";

import { useAssistant } from "@/assistant/useAssistant";
import { walletReady } from "@/assistant/wallet";

import { Composer } from "./Composer";
import { RoleMatchDialog } from "./dialogs/RoleMatchDialog";
import { SourcesDialog } from "./dialogs/SourcesDialog";
import { WalletDialog } from "./dialogs/WalletDialog";
import { Logo } from "./Logo";
import { Orb } from "./Orb";
import { Transcript } from "./Transcript";

const prompts = [
  {
    name: "Tech stack",
    icon: CodeXml,
    question:
      "What technologies does Antonio work with, and where has he used them?",
  },
  {
    name: "Experience",
    icon: BriefcaseBusiness,
    question:
      "Walk me through Antonio’s engineering experience at Ludotech and Pabau.",
  },
  {
    name: "Projects",
    icon: FolderOpen,
    question:
      "Which of Antonio’s projects show his work with React and TypeScript?",
  },
];

type Panel = { kind: "wallet" | "sources" | "match" };

export function Assistant() {
  const [panel, setPanel] = useState<Panel | null>(null);
  const openWallet = () => setPanel({ kind: "wallet" });
  const openSources = () => setPanel({ kind: "sources" });
  // An approval may finish after the user has moved to a different dialog,
  // even a second instance of the same one. Only its opener may close it.
  const close = () =>
    setPanel((current) => (current === panel ? null : current));

  const { busy, draft, edit, turns, state, reset, send, retry, stop, warning } =
    useAssistant(openWallet);
  const input = useRef<HTMLTextAreaElement>(null);
  const connected = walletReady(state);
  const active = turns.length > 0;

  function fill(question: string) {
    close();
    edit(question);
    requestAnimationFrame(() => input.current?.focus());
  }

  return (
    <div className={"app" + (active ? " chatting" : "")}>
      <header className="topbar">
        <div className="identity">
          <Logo />
          <span>AI Portfolio Assistant</span>
        </div>
        <nav aria-label="Portfolio and wallet">
          <a
            className="profile-link"
            href="https://antoniopavic.dev/"
            target="_blank"
            rel="noopener noreferrer"
          >
            Portfolio <ArrowUpRight size={15} />
          </a>
          <a
            className="profile-link"
            href="https://github.com/pavich5"
            target="_blank"
            rel="noopener noreferrer"
          >
            GitHub <ArrowUpRight size={15} />
          </a>
          <div className="divider" />
          {active && (
            <button
              className="icon new"
              aria-label="New chat"
              title="Clear and start a new chat"
              onClick={() => {
                reset();
                input.current?.focus();
              }}
            >
              <SquarePen size={19} />
            </button>
          )}
          <button
            aria-haspopup="dialog"
            className="primary connect"
            onClick={openWallet}
            aria-label={
              connected ? "Connected. Manage AI Wallet" : "Connect wallet"
            }
          >
            {connected ? (
              <span className="dot online" />
            ) : (
              <WalletMinimal size={17} aria-hidden />
            )}
            {connected ? (
              "Connected"
            ) : (
              <span>
                Connect<span className="optional"> wallet</span>
              </span>
            )}
          </button>
        </nav>
      </header>
      <main>
        {!active && (
          <div className="intro">
            <Orb />
            <h1>Ask about Antonio Pavic</h1>
            <p>
              Explore his skills, experience, and projects with your own AI.
            </p>
          </div>
        )}
        {active && (
          <Transcript
            turns={turns}
            retry={() => {
              input.current?.focus({ preventScroll: true });
              retry();
            }}
          />
        )}
        <div className="composer-zone">
          <Composer
            input={input}
            active={active}
            busy={busy}
            draft={draft}
            warning={warning}
            state={state}
            edit={edit}
            send={send}
            stop={stop}
            openSources={openSources}
            openWallet={openWallet}
          />
          {!active && (
            <div
              className="prompts"
              role="group"
              aria-label="Suggested questions"
            >
              {prompts.map(({ name, icon: Icon, question }) => (
                <button
                  key={name}
                  type="button"
                  onClick={() => fill(question)}
                  title={question}
                >
                  <Icon size={17} aria-hidden />
                  {name}
                </button>
              ))}
              <button
                type="button"
                aria-haspopup="dialog"
                onClick={() => setPanel({ kind: "match" })}
                title="Compare a job description to public projects"
              >
                <ScanText size={17} aria-hidden />
                Match a role
              </button>
            </div>
          )}
        </div>
      </main>
      <footer>
        <a
          href="https://tensorpass.app/docs"
          target="_blank"
          rel="noopener noreferrer"
        >
          Powered by <BrandMark className="tp" />{" "}
          <span>TensorPass AI Connect</span>
        </a>
      </footer>
      {panel?.kind === "wallet" && (
        <WalletDialog close={close} browse={openSources} />
      )}
      {panel?.kind === "sources" && <SourcesDialog close={close} />}
      {panel?.kind === "match" && (
        <RoleMatchDialog close={close} draft={fill} />
      )}
    </div>
  );
}
