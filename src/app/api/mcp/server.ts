import { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";

import { MAX_INPUT, MAX_QUERY, MAX_COMPANY } from "@/portfolio/limits";
import {
  getExperience,
  recommendProjects,
  searchProjects,
} from "@/portfolio/queries";

const annotations = {
  readOnlyHint: true,
  destructiveHint: false,
  idempotentHint: true,
  openWorldHint: false,
};

// Mirror the structured result for text-only clients. AI Connect recognizes
// the match and forwards only one copy to the visitor's model.
function result(data: Record<string, unknown>) {
  return {
    structuredContent: data,
    content: [{ type: "text" as const, text: JSON.stringify(data) }],
  };
}

export function createPortfolioServer() {
  const server = new McpServer(
    { name: "ai-portfolio-assistant", version: "1.0.0" },
    { maxToolInputElements: 8 },
  );

  server.registerTool(
    "search_projects",
    {
      title: "Search projects",
      description:
        "Find Antonio's work and personal projects by project name, technology or topic. Omit the query to list all. Results include public sources. An empty list means no matches.",
      annotations,
      inputSchema: z.strictObject({
        query: z.string().max(MAX_QUERY).trim().optional(),
      }),
    },
    ({ query }) => result(searchProjects(query ?? "")),
  );

  server.registerTool(
    "get_experience",
    {
      title: "Get experience",
      description:
        "Look up Antonio's verified roles, dates, responsibilities and skills. Omit company for his full history and skill set. An empty history means no matching employer.",
      annotations,
      inputSchema: z.strictObject({
        company: z.string().max(MAX_COMPANY).trim().optional(),
      }),
    },
    ({ company }) => result(getExperience(company)),
  );

  server.registerTool(
    "recommend_projects",
    {
      title: "Match projects to a role",
      description:
        "Compare a job description with Antonio's projects. Pass only the public role requirements, without contact information. The result includes the matched terms for each project. Do not infer titles or hiring eligibility.",
      annotations,
      inputSchema: z.strictObject({
        jobDescription: z.string().max(MAX_INPUT).trim().min(1),
      }),
    },
    ({ jobDescription }) => result(recommendProjects(jobDescription)),
  );

  return server;
}
