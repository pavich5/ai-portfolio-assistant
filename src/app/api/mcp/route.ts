import { createMcpHandler } from "@modelcontextprotocol/server";

import { createPortfolioServer } from "./server";

export const runtime = "nodejs";

// Next may expose an internal URL behind TLS termination. Match the browser's
// full origin against the request authority, including the development port.
function allowedOrigin(request: Request) {
  const site = request.headers.get("sec-fetch-site");
  if (site && site !== "same-origin" && site !== "none") return false;
  const origin = request.headers.get("origin");
  if (origin === null) return true; // Public tools also work with non-browser MCP clients.
  const host = request.headers.get("host") ?? new URL(request.url).host;
  if (origin === `https://${host}`) return true;
  const loopback = /^(localhost|127\.0\.0\.1|\[::1\])(:\d{1,5})?$/.test(host);
  return loopback && origin === `http://${host}`;
}

function forbidden() {
  return Response.json({ error: "Origin not allowed" }, { status: 403 });
}

// Stateless tools have neither a long-lived event stream nor a session to delete.
export function GET(request: Request) {
  if (!allowedOrigin(request)) return forbidden();
  return new Response(null, { status: 405, headers: { Allow: "POST" } });
}

export const DELETE = GET;

// A fresh server for each exchange, including clients on the 2025 protocol.
// These tools return immediately and there are no change feeds to subscribe to.
const handler = createMcpHandler(createPortfolioServer, {
  legacy: "stateless",
  maxRequestBodySize: 32 * 1024,
  maxSubscriptions: 0,
});

export async function POST(request: Request) {
  if (!allowedOrigin(request)) return forbidden();
  const response = await handler.fetch(request);
  response.headers.set("Cache-Control", "no-store");
  return response;
}
