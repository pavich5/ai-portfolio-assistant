# AI Portfolio Assistant

Ask which of Antonio Pavic’s projects demonstrate payment verification, where he worked with Rust, or which work is most relevant to a job description. Your AI picks the evidence. Each result links back to a public source you can check.

A standalone **Next.js 16 · React 19 · TypeScript** application for the [SDK Engineer](https://tensorpass.app/careers/sdk-engineer) and [Platform Engineer](https://tensorpass.app/careers/platform-engineer) roles at TensorPass. It uses **AI Connect 0.1.29** and a read-only **Model Context Protocol (MCP)** server. No provider API key, account database or access to Antonio’s private repositories is required.

[Run locally](#run-locally) · [Architecture](#follow-a-request-through-the-code) · [Tests](#verify-the-build)

![The assistant on a desktop with four suggested topics, a source browser and wallet status](docs/landing.png)

## Run locally

Use Node.js 24 and npm. Clone the repository and start the development server.

```sh
git clone https://github.com/pavich5/ai-portfolio-assistant.git
cd ai-portfolio-assistant
npm ci
npm run dev
```

Open [localhost:3000](http://localhost:3000) in its own tab. **Sources** and **Match a role** work immediately. Search for `PostgreSQL` or select **Platform Engineer** to see which project details match. These views use the same functions as the server and run entirely on the device. **Use in question** prepares a draft for review.

### Connect an AI account

1. For a configured site, sign in to [TensorPass Your sites](https://plan.tensorpass.app/sites) and create the public key for the intended hostname. You can also run `npx @tensorpass/aiconnect site-key your-domain.example` with your own hostname. The CLI requires interactive approval.
2. Copy `.env.example` to `.env.local`, set `NEXT_PUBLIC_TENSORPASS_SITE_KEY` to the public key and restart Next.js. The key also works on localhost and 127.0.0.1. It identifies the site. Never put a provider credential in a `NEXT_PUBLIC_` variable.
3. Install [AI Wallet](https://tensorpass.app/download) in a supported browser, enable it for the site and connect a tool-capable AI account inside the wallet. On iPhone, enable the TensorPass extension in Safari. See [phone setup](https://tensorpass.app/docs/phones).
4. Choose **Connect wallet → Continue with AI Wallet** and approve the origin in the wallet. If previously approved, the SDK can restore the connection automatically. Select a suggested question, edit it and press Send. Approval by itself never submits a draft. If you installed the wallet after opening the page, copy any unsent draft before choosing **Reload to detect wallet**.

The [site key guide](https://tensorpass.app/docs/quickstart/site-key) calls for a public site key. Without one, the SDK logs a warning and disables key-dependent services. Local browsing, the MCP route, automated checks and the installed-wallet path are independent of those services. This demo disables free answers and offers only wallet access. Requests count against the visitor’s own account limits. No site key, live wallet approval or paid account is bundled.

## Try three questions

| Recruiter question                                                        | What to inspect                                                                                  |
| ------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ |
| Where did Antonio use Rust and React together?                            | Cockpit at Ludotech, including transcripts, UI migration and live updates.                       |
| How did Antonio improve database performance?                             | The Pabau reporting project and its documented change from 60 seconds to 3 seconds.              |
| Which projects best fit a platform role focused on Stripe and PostgreSQL? | Globetrotter’s checkout checks and Pabau’s reporting work, with matching terms and source links. |

On desktop, Enter sends and Shift+Enter adds a line. On a touch device, use the arrow button. Stop cancels an active turn. New chat clears the transcript. Open the connected status to disconnect.

![A sourced response to a platform question using the Playwright wallet fixture](docs/response.png)

_The response screenshot uses a simulated wallet and model. The tool calls run over HTTP against the real Next.js server._

<p>
  <img src="docs/mobile.png" alt="Mobile welcome screen" width="310">
  <img src="docs/mobile-roles.png" alt="Platform Engineer requirements matched locally to Globetrotter" width="310">
</p>

## Project structure

| Location                     | Responsibility                                                                                                                                                |
| ---------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `src/app/`                   | Next.js entry points and the HTTP route. The MCP server stays next to the route that uses it.                                                                 |
| `src/assistant/`             | AI Connect client, wallet state, conversation loop, tool policy, evidence selection and failure messages.                                                     |
| `src/portfolio/`             | Reviewed data, input limits and deterministic queries shared by the browser and server. No React or SDK dependency.                                           |
| `src/components/`            | Assistant, composer, transcript, records and the individual dialogs in `dialogs/`.                                                                            |
| `src/styles/`                | Base and component styles, each with its own responsive rules. [Global CSS](src/app/globals.css) defines the import order, hover behavior and reduced motion. |
| `tests/`, `e2e/`, `scripts/` | Vitest contracts, Playwright scenarios and an independent HTTP smoke check.                                                                                   |

## Follow a request through the code

1. [The page](src/app/page.tsx) passes a client to `AiConnectProvider`. [The client factory](src/assistant/wallet.ts) reuses one instance per browser module so repeated React initialization cannot duplicate SDK listeners. Server renders share no client state.
2. [Wallet controls](src/components/dialogs/WalletDialog.tsx) observe `useAiConnect()` and use `client.walletRoute` for installation and mobile guidance. The SDK handles `client.connect()`, `client.disconnect()`, `client.reloadForWallet()` and Android’s `client.handOverToApp()`.
3. [The assistant hook](src/assistant/useAssistant.ts) accepts only a connected wallet session. The first send loads `McpToolSource` from the SDK’s public `/mcp` entry point. One source per mounted assistant targets `/api/mcp`, keeping protocol validators out of the initial page load.
4. [The conversation loop](src/assistant/conversation.ts) passes the session, messages, tools, abort signal and `createChatGuard` to `runConversation`. Before the model sees any tools, [the tool policy](src/assistant/tool-policy.ts) filters discovery to the three expected names and checks their read-only annotations. Missing, conflicting or unsafe definitions stop the turn before inference.
5. [The HTTP route](src/app/api/mcp/route.ts) uses `createMcpHandler` from `@modelcontextprotocol/server` 2.6.0. [Tool registrations](src/app/api/mcp/server.ts) validate arguments with strict Zod schemas and call [the shared queries](src/portfolio/queries.ts). The server supports the 2026-07-28 protocol and stateless 2025 clients. It returns structured content plus equivalent JSON text.
6. The SDK returns tool results to the model. [The evidence resolver](src/assistant/evidence.ts) resolves complete references from `onText`. The [transcript](src/components/Transcript.tsx) renders each selection as a sourced record. `finalAnswer` reconciles the final set and order, including for single-chunk models.

### Tool contracts

| Name                 | Valid input                                   | Output and limits                                                                 |
| -------------------- | --------------------------------------------- | --------------------------------------------------------------------------------- |
| `search_projects`    | Optional `query` up to 200 characters         | Projects by name, employer, topic or technology. Empty lists all eight.           |
| `get_experience`     | Optional `company` up to 80 characters        | Positions, dates and related skills. Omit the filter for profile and full skills. |
| `recommend_projects` | Required `jobDescription`, 1–4,000 characters | Up to three ranked projects, matched terms and how the match was made.            |

Matching counts each distinct technology twice and each topic once. Ties keep catalog order. The matcher normalizes aliases and word boundaries, so “trust” does not match Rust. It skips contact addresses and links before scoring so a recruiter’s email domain cannot imply .NET experience. This normalization is for relevance. It does not redact the question sent to the visitor’s provider. A bare SDK Engineer or Platform Engineer title uses an explicitly labeled set of related skills. The presets summarize the linked openings. A keyword match provides a discussion starting point. It cannot establish eligibility, seniority, commercial scale or prior employment in the target role.


### Code conventions

- Run `npm run format` to write Prettier formatting and `npm run format:check` to verify it. EditorConfig and Git normalize indentation and line endings. The npm lockfile stays under npm’s control.
- Use `@/` for imports across folders under `src/` and relative paths for nearby files. ESLint checks duplicate imports and group order. Run `npx eslint . --fix` to organize imports.
- TypeScript checks indexed access, optional fields and missing returns. The browser and Vitest resolve the same aliases from [tsconfig.json](tsconfig.json).
- The pinned Next.js lint configuration includes React, accessibility and import plugins whose peer ranges stop at ESLint 9. npm reports an ESLint 9 deprecation warning. Upgrade these together when their supported ranges align.

### Verification coverage

| Test layer                                 | What runs                                                                                        | What is simulated                                                                                                |
| ------------------------------------------ | ------------------------------------------------------------------------------------------------ | ---------------------------------------------------------------------------------------------------------------- |
| [Catalog](tests/portfolio.test.ts)         | Search, ranking, source and employer constraints                                                 | Nothing                                                                                                          |
| [MCP contract](tests/mcp.test.ts)          | AI Connect client, protocol negotiation, Next handler, schema and HTTP failure cases             | A fetch adapter replaces the network hop                                                                         |
| [Tool policy](tests/tool-policy.test.ts)   | Discovery, annotation checks, duplicate names, tool failures and error redaction                 | A [scripted provider](tests/fixtures/provider.ts) and controlled faults                                          |
| [Conversation](tests/conversation.test.ts) | Actual SDK guard and loop, MCP, streamed references, cancellation, unsupported claims and errors | Scripted `ProviderSession`                                                                                       |
| [Chromium](e2e/assistant.spec.ts)          | Production app, real HTTP tools, responsive layouts, focus, keyboard and axe checks              | [Wallet protocol fixture](e2e/wallet.ts) and model. 

- [AI Connect repository](https://github.com/tensorpass/aiconnect) and [Next.js quickstart](https://tensorpass.app/docs/quickstart/nextjs)
- [MCP tool loop](https://tensorpass.app/docs/guides/mcp-tools), [wallet protocol](https://tensorpass.app/docs/protocol/wallet-provider) and [security model](https://tensorpass.app/docs/security)
