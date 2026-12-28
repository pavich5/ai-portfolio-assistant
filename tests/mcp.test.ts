import { describe, expect, it } from "vitest";

import { DELETE, GET, POST } from "@/app/api/mcp/route";

import { createClient, endpoint } from "./fixtures/mcp-client";

const headers = {
  "content-type": "application/json",
  accept: "application/json, text/event-stream",
  origin: new URL(endpoint).origin,
};
const list = JSON.stringify({ jsonrpc: "2.0", method: "tools/list", id: 1 });

function post(
  body = list,
  overrides: Record<string, string> = {},
  url = endpoint,
) {
  return POST(
    new Request(url, {
      method: "POST",
      headers: { ...headers, ...overrides },
      body,
    }),
  );
}

describe("AI Connect → MCP route (in-process, no wallet or model)", () => {
  it("discovers only the three closed, read-only tools", async () => {
    const exchanges: string[] = [];
    const tools = await createClient(exchanges).listTools();
    expect(exchanges).toEqual(["server/discover 200", "tools/list 200"]);
    expect(tools.map(({ name }) => name).sort()).toEqual([
      "get_experience",
      "recommend_projects",
      "search_projects",
    ]);
    for (const tool of tools) {
      expect(tool.annotations).toMatchObject({
        readOnlyHint: true,
        openWorldHint: false,
        destructiveHint: false,
        idempotentHint: true,
      });
      expect(tool.inputSchema).toMatchObject({
        type: "object",
        additionalProperties: false,
      });
    }
  });

  it("round-trips all three tools with evidence the model can use", async () => {
    const exchanges: string[] = [];
    const client = createClient(exchanges);
    await client.listTools();
    const call = async (name: string, args: Record<string, string>) => {
      const answer = await client.callTool(name, args);
      if (typeof answer !== "string") throw new Error("Expected a text result");
      return JSON.parse(answer);
    };
    const { projects } = await call("search_projects", { query: "stripe" });
    expect(projects).toContainEqual(
      expect.objectContaining({
        name: "Globetrotter",
        source: "https://github.com/pavich5/Travel-Agency",
      }),
    );
    const { experience } = await call("get_experience", {
      company: "Ludotech",
    });
    expect(experience).toMatchObject([
      { company: "Ludotech", source: "https://antoniopavic.dev/" },
    ]);
    const result = await call("recommend_projects", {
      jobDescription: "Stripe webhooks. Private draft ABC-900.",
    });
    expect(result.projects[0].matchedTerms).toEqual(
      expect.arrayContaining(["Stripe", "Webhooks"]),
    );
    expect(JSON.stringify(result)).not.toContain("ABC-900");
    expect(exchanges).toEqual([
      "server/discover 200",
      "tools/list 200",
      "tools/call 200",
      "tools/call 200",
      "tools/call 200",
    ]);
  });

  it("rejects unregistered tools at the protocol boundary", async () => {
    await expect(
      createClient().callTool("delete_project", {}),
    ).rejects.toMatchObject({ code: -32602 });
  });

  it.each([
    ["search_projects", { query: "x".repeat(201) }],
    ["get_experience", { company: ["Pabau"] }],
    ["get_experience", { company: "x".repeat(81) }],
    ["get_experience", { company: "Pabau", includePrivate: true }],
    ["recommend_projects", { jobDescription: "  \n " }],
    ["recommend_projects", { jobDescription: "x".repeat(4001) }],
  ] as const)(
    "returns a tool error for invalid %s input, case %#",
    async (name, args) => {
      const answer = await createClient().callTool(name, args);
      expect(answer).toMatch(/^Tool error:/);
    },
  );
});

describe("MCP HTTP boundary", () => {
  it("serves 2025 clients over stateless SSE without requiring a prior session", async () => {
    const response = await post();
    expect(response.status).toBe(200);
    expect(response.headers.has("mcp-session-id")).toBe(false);
    expect(response.headers.get("cache-control")).toBe("no-store");
    expect(response.headers.get("content-type")).toContain("text/event-stream");
    const message = (await response.text()).match(/^data: (.+)$/m)?.[1];
    expect(JSON.parse(message ?? "null")).toMatchObject({
      jsonrpc: "2.0",
      id: 1,
      result: { tools: expect.any(Array) },
    });
    for (const handler of [GET, DELETE]) {
      const unsupported = handler(new Request(endpoint));
      expect(unsupported.status).toBe(405);
      expect(unsupported.headers.get("allow")).toBe("POST");
    }
  });

  it("accepts the original host behind TLS termination and both local development addresses", async () => {
    const preview = "portfolio-preview.vercel.app";
    expect(
      (await post(list, { origin: `https://${preview}`, host: preview }))
        .status,
    ).toBe(200);
    const local = "http://127.0.0.1:3010";
    expect(
      (await post(list, { origin: local }, local + "/api/mcp")).status,
    ).toBe(200);
  });

  it.each<Record<string, string>>([
    { origin: "null" },
    { origin: "https://unrelated.example" },
    { origin: "http://localhost:3001" },
    { origin: "http://unrelated.example", host: "unrelated.example" },
    { "sec-fetch-site": "cross-site" },
  ])("rejects cross-origin requests %o", async (extra) => {
    expect((await post(list, extra)).status).toBe(403);
  });

  it("rejects malformed, unsupported and oversized requests, even without a declared length", async () => {
    expect((await post("{bad")).status).toBe(400);
    expect((await post(list, { "content-type": "text/plain" })).status).toBe(
      415,
    );
    expect((await post(list, { accept: "application/json" })).status).toBe(406);
    expect((await post(list, { "content-length": "40000" })).status).toBe(413);
    expect((await post(" ".repeat(32768) + list)).status).toBe(413);
  });
});
