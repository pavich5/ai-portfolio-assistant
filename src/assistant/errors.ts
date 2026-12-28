import { failureCodeOf, GuardStop } from "@tensorpass/aiconnect";

export class LookupError extends Error {}

export function errorMessage(error: unknown) {
  if (error instanceof GuardStop)
    return error.stage === "question"
      ? "Ask a shorter question about Antonio’s public work without changing the assistant’s instructions."
      : "AI Connect stopped an unsafe response. Try a more specific question.";
  if (error instanceof LookupError)
    return "The portfolio lookup failed. Try again or browse the sources.";
  switch (failureCodeOf(error)) {
    case "site_tools_failed":
      return "Couldn’t load the portfolio tools. Check your connection and retry.";
    case "site_declined":
      return "Approval declined. Connect again to allow this site in AI Wallet.";
    case "wallet_window_closed":
      return "Approval window closed. Connect again when you’re ready.";
    case "account_limit":
    case "site_daily_limit":
    case "account_no_credit":
    case "plan_budget_spent":
      return "Usage limit reached. Switch accounts in AI Wallet or try later.";
    case "site_busy":
      return "AI Wallet is busy. Wait a moment and try again.";
    case "wallet_updated":
      return "AI Wallet was updated. Reload this tab to reconnect.";
    case "wallet_locked":
      return "Unlock AI Wallet and try again.";
    case "no_account":
    case "wallet_not_set_up":
    case "account_removed":
    case "account_signed_out":
    case "account_key_invalid":
      return "Sign in to an account in AI Wallet and reconnect.";
    case "site_not_connected":
    case "approval_needed":
      return "Reconnect AI Wallet and approve this site.";
    case "conversation_too_long":
      return "Start a new chat or shorten the job description.";
    case "answer_interrupted":
      return "The reply ended early. Try a shorter question.";
    case "model_unavailable":
    case "provider_down":
    case "provider_unreachable":
      return "Your AI provider is unavailable. Change accounts in AI Wallet or try again later.";
    default:
      return "AI Wallet couldn’t complete the request. Check your connection and try again.";
  }
}
