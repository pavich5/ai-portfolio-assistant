import {
  AiConnect,
  type ConnectedState,
  type ConnectionState,
} from "@tensorpass/aiconnect";

let browserClient: AiConnect | undefined;

function createClient() {
  const siteKey = process.env.NEXT_PUBLIC_TENSORPASS_SITE_KEY?.trim();
  return new AiConnect({ freeAnswers: false, ...(siteKey && { siteKey }) });
}

// The SDK registers page-lifetime listeners in its constructor. React may
// run a lazy initializer twice in development. Never cache a server instance.
export function getClient() {
  if (typeof window === "undefined") return createClient();
  return (browserClient ??= createClient());
}

export function walletReady(state: ConnectionState): state is ConnectedState {
  // AI Connect sets account for web sign-in. Only wallet sessions are eligible.
  return state.status === "connected" && !state.account;
}
