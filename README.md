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

### Why stream references?

A prompt alone cannot guarantee an accurate employment history. For each question, `onToolResult` creates a fresh set of eligible record IDs. The model selects and orders those IDs. For example, if `[globe` and `trotter]` arrive in two chunks, the UI shows the Globetrotter record as soon as the second chunk completes the reference. The app only displays reviewed text and URLs from its local catalog.

This is a deliberately extractive assistant. It gives up free-form wording to prevent invented biography details and arbitrary links. A model can still choose a less relevant record. Unknown IDs and duplicates disappear. An explicit `[unknown]` overrides other references, even when split across chunks. A response with no valid citations displays no records. If a reply lacks both a tool call and an explicit unknown marker, the UI suggests a tool-capable model. The user can always check Sources independently.

The headless loop lets the app control citation rendering, memory lifetime and cancellation. The React provider still owns subscription and hydration. No second model or mock fallback ships in the app.

### Tool contracts

| Name                 | Valid input                                   | Output and limits                                                                 |
| -------------------- | --------------------------------------------- | --------------------------------------------------------------------------------- |
| `search_projects`    | Optional `query` up to 200 characters         | Projects by name, employer, topic or technology. Empty lists all eight.           |
| `get_experience`     | Optional `company` up to 80 characters        | Positions, dates and related skills. Omit the filter for profile and full skills. |
| `recommend_projects` | Required `jobDescription`, 1–4,000 characters | Up to three ranked projects, matched terms and how the match was made.            |

Matching counts each distinct technology twice and each topic once. Ties keep catalog order. The matcher normalizes aliases and word boundaries, so “trust” does not match Rust. It skips contact addresses and links before scoring so a recruiter’s email domain cannot imply .NET experience. This normalization is for relevance. It does not redact the question sent to the visitor’s provider. A bare SDK Engineer or Platform Engineer title uses an explicitly labeled set of related skills. The presets summarize the linked openings. A keyword match provides a discussion starting point. It cannot establish eligibility, seniority, commercial scale or prior employment in the target role.

## Privacy and failure handling

- The app keeps at most 30 turns in React memory. Only the last three exchanges with evidence supply follow-up context, using questions, record IDs and titles. A reset, reload, wallet disconnect or session change clears the chat. The app does not log prompt bodies or persist conversations.
- The provider receives the question, recent context and tool results. The site receives tool arguments, which may include job text. Use public descriptions only. A configured site key enables SDK discovery beacons to TensorPass. Hosting infrastructure and providers can have their own logging policies.
- Server checks enforce same-origin browser requests, strict fields, a 32 KiB request limit and no-store responses. Non-browser clients can read this public endpoint. The server exposes no write, URL-fetch, shell, file or private-data tools. The app rejects control characters, applies SDK guards and never inserts generated HTML.
- Each turn has one of three states, `pending`, `complete` or `failed`. Only one request can run at a time. A retry replaces the failed turn and preserves any new draft. Each turn has a 90-second UI deadline, up to four model steps and up to three calls per tool-enabled step. The last step offers no tools. Late updates cannot change a newer turn. The client replaces raw tool errors with fixed messages before the SDK passes them to the model. Cancellation cannot refund usage already incurred.
- Production response headers deny framing, restrict connections to the app, TensorPass and the SDK’s documented Android loopback ports, and block camera, microphone and geolocation. Next’s static bootstrap uses inline scripts. A stricter nonce policy would require a different rendering strategy.

## Verify the build

```sh
npx playwright install chromium --only-shell
npm run check
```

The check runs Prettier, ESLint with zero warnings allowed, Next route type generation, strict TypeScript, Vitest, the production build and Playwright against `next start`. The [GitHub workflow](.github/workflows/ci.yml) repeats it on pushes and pull requests. Run `npm run build` before running `npm run test:e2e` on its own.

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
| [Chromium](e2e/assistant.spec.ts)          | Production app, real HTTP tools, responsive layouts, focus, keyboard and axe checks              | [Wallet protocol fixture](e2e/wallet.ts) and model. Failure tests also simulate an outage and advance the clock. |

For a real HTTP check without inference, start the app and run `npm run check:mcp` in a second terminal. The [smoke script](scripts/check-mcp.mjs) confirms the three read-only tools and sample results. It also accepts an HTTPS origin after deployment.

**Verification boundary** · Development checks passed on Node 24 with 73 Vitest cases and 16 Chromium cases. The test machine used a compatible Chromium 158 executable via `PLAYWRIGHT_CHROMIUM_EXECUTABLE_PATH`. The standard Playwright install above is the default on a Mac and CI. Automated axe checks cover selected states and cannot replace testing with assistive technology. A signed-in extension, real provider quality, physical iOS/Android behavior and an actual Vercel deployment remain manual checks.

## Manual verification with a real wallet

- Use a top-level localhost or HTTPS tab. Approve the site in AI Wallet, verify the provider label, and send the three sample questions. In Network, inspect same-origin `POST /api/mcp` calls. Check that the model selects appropriate evidence and that the links substantiate it.
- Ask about an unlisted employer. Expect no invented record. Change the model in the wallet and check that the conversation clears. Stop a long answer, retry, then disconnect and verify the transcript is gone.
- If detection fails, enable extension access for the origin, unlock the wallet and reload. A browser preview inside an iframe will not work. If discovery fails, run the smoke script. If no tools are called, try a tool-capable account in the wallet.
- On mobile, test the keyboard, scrollable evidence, external wallet hand-off and return on a real device. Copy drafts before a full reload or app switch because this app intentionally keeps drafts in memory.

## Deploy on Vercel

Keep `.env.local` untracked. Import this repository into a new Vercel project with the Next.js preset, Node 24, `npm ci` and `npm run build`. Keep the project root at the repository root. The MCP route requires a Node runtime. Static export would remove it. Set the public site key for the chosen hostname before building and rebuild after changes. Shared `vercel.app` hosts are excluded from TensorPass Explore. Custom-domain discovery is a separate opt-in step described in the site key guide.

Before wider public traffic, add an edge rate limit for `POST /api/mcp` and monitor status codes and latency without request bodies. A process-local counter cannot enforce a quota across serverless instances. Check the deployed origin with `npm run check:mcp -- https://your-domain.example`, then repeat the wallet acceptance checks.

## Sources and further reading

The [catalog](src/portfolio/catalog.ts) is a reviewed snapshot dated 28 December 2026. Work history, employment metrics, education and skills come from [Antonio’s portfolio](https://antoniopavic.dev/). Personal projects are cross-checked against [his public GitHub profile](https://github.com/pavich5) and the repositories for [Globetrotter](https://github.com/pavich5/Travel-Agency), [AP Motorworks](https://github.com/pavich5/AP-motorworks), [CreateShorts](https://github.com/pavich5/CreateShorts), [Smart Termin](https://github.com/pavich5/Smart-Termin) and [Moj Prevoz](https://github.com/pavich5/Moj-Prevoz). Recheck sources and update tests when editing the snapshot. A repository technology alone never establishes personal ownership of an entire system.

- [AI Connect repository](https://github.com/tensorpass/aiconnect) and [Next.js quickstart](https://tensorpass.app/docs/quickstart/nextjs)
- [MCP tool loop](https://tensorpass.app/docs/guides/mcp-tools), [wallet protocol](https://tensorpass.app/docs/protocol/wallet-provider) and [security model](https://tensorpass.app/docs/security)
