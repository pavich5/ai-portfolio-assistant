import {
  isToolError,
  toolError,
  type ToolDefinition,
  type ToolSource,
} from "@tensorpass/aiconnect";

const labels = {
  search_projects: "Searching projects",
  get_experience: "Reading work history",
  recommend_projects: "Comparing project skills",
};

function isPortfolioTool(name: string): name is keyof typeof labels {
  return Object.hasOwn(labels, name);
}

export function toolActivity(name: string) {
  return isPortfolioTool(name) ? labels[name] : "Checking sources";
}

function readOnly({ annotations }: ToolDefinition) {
  return (
    annotations?.readOnlyHint === true &&
    annotations.destructiveHint === false &&
    annotations.openWorldHint === false
  );
}

// The SDK calls only the tools it was offered. Check the server's catalog
// before giving it to the model, including during a rolling deployment.
export function portfolioTools(source: ToolSource): ToolSource {
  return {
    async listTools(options) {
      const tools = (await source.listTools(options)).filter(({ name }) =>
        isPortfolioTool(name),
      );
      const names = new Set(tools.map((tool) => tool.name));
      if (
        !tools.every(readOnly) ||
        tools.length !== names.size ||
        names.size !== Object.keys(labels).length
      ) {
        throw new Error("Unexpected portfolio tool contract");
      }
      return tools;
    },
    async callTool(name, args, options) {
      if (!isPortfolioTool(name)) return toolError("Unknown portfolio tool");
      // The SDK sends tool failures back to the model. Keep raw transport
      // errors and server diagnostics out of that conversation.
      try {
        const result = await source.callTool(name, args, options);
        if (typeof result === "string" && !isToolError(result)) return result;
        return toolError("Portfolio lookup failed. Check the tool arguments.");
      } catch {
        options?.signal?.throwIfAborted();
        return toolError("Portfolio lookup unavailable.");
      }
    },
  };
}
