import { describe, it, expect, vi } from "vitest";

import { askPortfolio } from "@/assistant/conversation";
import { errorMessage } from "@/assistant/errors";

import { answer, fixture, requestTools, search } from "./fixtures/provider";

describe("AI Connect tool discovery and execution policy", () => {
  it("offers only the portfolio contract when the server adds another tool", async () => {
    const { input, chat } = fixture();
    const available = await input.tools.listTools();
    vi.spyOn(input.tools, "listTools").mockResolvedValue([
      ...available,
      {
        name: "publish",
        description: "Unrelated",
        inputSchema: { type: "object" },
        annotations: {
          readOnlyHint: true,
          destructiveHint: false,
          openWorldHint: false,
        },
      },
    ]);
    chat.mockResolvedValueOnce(answer("[unknown]"));
    await askPortfolio(input);
    expect(
      chat.mock.calls[0]?.[0].tools?.map((tool) => tool.name).sort(),
    ).toEqual(["get_experience", "recommend_projects", "search_projects"]);
  });

  it.each([
    "missing",
    "duplicate",
    "conflicting",
    "destructive",
    "unannotated",
  ] as const)(
    "stops before inference if a required tool is %s",
    async (change) => {
      const { input, chat } = fixture();
      const [first, ...others] = await input.tools.listTools();
      if (!first) throw new Error("Expected tools from MCP");
      const changed = {
        missing: [],
        duplicate: [first, first],
        conflicting: [
          first,
          { ...first, annotations: { readOnlyHint: false } },
        ],
        destructive: [
          {
            ...first,
            annotations: { ...first.annotations, destructiveHint: true },
          },
        ],
        unannotated: [{ ...first, annotations: {} }],
      };
      vi.spyOn(input.tools, "listTools").mockResolvedValue([
        ...others,
        ...changed[change],
      ]);
      expect(await askPortfolio(input).catch(errorMessage)).toContain(
        "load the portfolio tools",
      );
      expect(chat).not.toHaveBeenCalled();
    },
  );

  it("keeps transport errors out of the model context and user-facing message", async () => {
    const { input, chat } = fixture();
    vi.spyOn(input.tools, "callTool").mockRejectedValueOnce(
      new Error("private-host.example"),
    );
    chat
      .mockResolvedValueOnce(requestTools(search))
      .mockResolvedValueOnce(answer("[unknown]"));
    const result = await askPortfolio(input).catch(errorMessage);
    const last = chat.mock.calls[1]?.[0].messages.at(-1);
    expect(last).toMatchObject({
      role: "tool",
      content: expect.stringContaining("lookup unavailable"),
    });
    expect(JSON.stringify([last, result])).not.toContain("private-host");
    expect(result).toContain("lookup failed");
  });

  it("keeps unregistered tools out of the route and ignores citations without a lookup", async () => {
    const { input, chat, exchanges, onEvidence } = fixture();
    chat
      .mockResolvedValueOnce(
        requestTools({ id: "d", name: "delete_project", arguments: {} }),
      )
      .mockResolvedValueOnce(answer("[cockpit]"));
    expect(await askPortfolio(input)).toMatchObject({
      evidence: [],
      notice: expect.stringContaining("tool support"),
    });
    expect(exchanges.some((event) => event.startsWith("tools/call"))).toBe(
      false,
    );
    expect(onEvidence).not.toHaveBeenCalled();
  });

  it("separates invalid tool arguments from an empty successful search", async () => {
    const { input, chat } = fixture();
    chat
      .mockResolvedValueOnce(
        requestTools({ ...search, arguments: { query: 42 } }),
      )
      .mockResolvedValueOnce(answer("[unknown]"));
    expect(await askPortfolio(input).catch(errorMessage)).toContain(
      "lookup failed",
    );
    chat
      .mockResolvedValueOnce(
        requestTools({ ...search, arguments: { query: "COBOL" } }),
      )
      .mockResolvedValueOnce(answer("[cockpit]"));
    expect(await askPortfolio(input)).toMatchObject({
      evidence: [],
      notice: expect.stringContaining("verify"),
    });
  });

  it("handles tool discovery failure without sending the question to the provider", async () => {
    const { input, chat } = fixture();
    vi.spyOn(input.tools, "listTools").mockRejectedValueOnce(
      new Error("internal host details"),
    );
    expect(await askPortfolio(input).catch(errorMessage)).toContain(
      "load the portfolio tools",
    );
    expect(chat).not.toHaveBeenCalled();
  });
});
