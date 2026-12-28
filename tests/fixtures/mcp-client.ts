import { McpToolSource } from "@tensorpass/aiconnect";

import { DELETE, GET, POST } from "@/app/api/mcp/route";

export const endpoint = "http://localhost:3000/api/mcp";

// Only the network hop is replaced. Both the AI Connect client and the
// official MCP server run their real negotiation, schema and wire formats.
export function createClient(exchanges: string[] = []) {
  return new McpToolSource(endpoint, "portfolio-tests", {
    announce: false,
    fetch: async (url, init) => {
      const request = new Request(url, init);
      request.headers.set("origin", new URL(endpoint).origin);
      switch (request.method) {
        case "GET":
          return GET(request);
        case "DELETE":
          return DELETE(request);
        case "POST": {
          const response = await POST(request);
          exchanges.push(
            `${request.headers.get("mcp-method")} ${response.status}`,
          );
          return response;
        }
        default:
          throw new Error("Unexpected transport method");
      }
    },
  });
}
