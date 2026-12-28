import { useAiConnect } from "@tensorpass/aiconnect-react";
import { ArrowUpRight, LockKeyhole, WalletMinimal } from "lucide-react";
import { useState } from "react";

import { errorMessage } from "@/assistant/errors";
import { walletReady } from "@/assistant/wallet";

import { Dialog } from "./Dialog";

export function WalletDialog({
  close,
  browse,
}: {
  close: () => void;
  browse: () => void;
}) {
  const { state, client } = useAiConnect();
  const [issue, setIssue] = useState("");
  const [pending, setPending] = useState(false);
  const connected = walletReady(state);
  const checking =
    pending || state.status === "checking" || state.status === "connecting";
  const route = client.walletRoute;
  const missing = state.status === "noWallet";
  const failure =
    issue || (state.status === "error" ? errorMessage(state) : "");
  async function act(action: "disconnect" | "connect" | "android") {
    setPending(true);
    setIssue("");
    try {
      if (action === "android") {
        await client.handOverToApp();
        if (client.localAccess === "denied")
          setIssue(
            "Allow local network access for this site in your browser settings, then retry.",
          );
      } else if (action === "disconnect") {
        await client.disconnect();
        close();
      } else {
        await client.connect();
        if (walletReady(client.state)) close();
      }
    } catch {
      setIssue("AI Wallet didn’t respond. Check the wallet and try again.");
    } finally {
      setPending(false);
    }
  }
  return (
    <Dialog
      title={connected ? "AI Wallet connected" : "Connect AI Wallet"}
      close={close}
    >
      {connected ? (
        <>
          <p className="account">
            <span className="dot online" />
            {state.providerName} {state.model && " · " + state.model}
          </p>
          <p className="subtext">
            Change accounts in TensorPass AI Wallet. Disconnecting clears this
            conversation.
          </p>
          <button
            className="primary wide"
            disabled={pending}
            onClick={() => act("disconnect")}
          >
            {pending ? "Disconnecting…" : "Disconnect wallet"}
          </button>
        </>
      ) : (
        <>
          <p className="subtext">
            Use your own AI account through TensorPass. Approve this site in
            your wallet, then send your question.
          </p>
          {missing && (
            <div className="install">
              <h3>Wallet not detected</h3>
              <p>
                {route.kind === "install"
                  ? "Install AI Wallet, add an account and enable access for this site."
                  : route.kind === "iphoneSafari"
                    ? "Install TensorPass, then enable AI Wallet in Safari’s extension settings."
                    : "Open this page in TensorPass to use your account."}
              </p>
              {route.kind === "androidApp" ? (
                <button
                  className="primary wide"
                  disabled={pending}
                  onClick={() => act("android")}
                >
                  Open TensorPass
                </button>
              ) : (
                <a
                  className="primary wide"
                  target="_blank"
                  rel="noopener noreferrer"
                  href={route.kind === "install" ? route.url : route.appUrl}
                >
                  {route.kind === "install"
                    ? "Get AI Wallet"
                    : "Open TensorPass"}{" "}
                  <ArrowUpRight size={17} />
                </a>
              )}
              <p id="reload-note">Reloading clears your unsent draft.</p>
            </div>
          )}
          {missing ? (
            <button
              className="secondary wide"
              disabled={pending}
              aria-describedby="reload-note"
              onClick={() => client.reloadForWallet()}
            >
              Reload to detect wallet
            </button>
          ) : (
            <button
              className="primary wide"
              disabled={checking}
              onClick={() => act("connect")}
            >
              <WalletMinimal aria-hidden size={18} />
              {checking ? "Waiting for wallet…" : "Continue with AI Wallet"}
            </button>
          )}
          <button className="link wide" onClick={browse}>
            Browse sources without AI
          </button>
        </>
      )}
      {failure && (
        <p className="error" role="alert">
          {failure}
        </p>
      )}
      <div className="privacy">
        <LockKeyhole size={15} aria-hidden />
        <p>
          Your provider receives your question and recent context. Tool
          arguments go to this site. Keep personal and confidential details out
          of prompts. Your credentials stay in AI Wallet.
        </p>
      </div>
    </Dialog>
  );
}
