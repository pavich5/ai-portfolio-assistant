// Run against a running development server or a deployed HTTPS origin.
// Exercises the same SDK transport as the browser without contacting a model.
import assert from "node:assert/strict";

import { McpToolSource } from "@tensorpass/aiconnect/mcp";

const site = new URL(process.argv[2] || "http://localhost:3000");
assert.ok(
  site.protocol === "https:" ||
    (site.protocol === "http:" &&
      ["localhost", "127.0.0.1", "[::1]"].includes(site.hostname)),
  "Use HTTPS or localhost",
);
const tools = new McpToolSource(
  new URL("/api/mcp", site.origin),
  "Portfolio check",
  { announce: false },
);
const signal = AbortSignal.timeout(15000);
const checks = [
  ["search_projects", { query: "Stripe" }, "projects", "globetrotter"],
  ["get_experience", { company: "Ludotech" }, "experience", "ludotech"],
  [
    "recommend_projects",
    { jobDescription: "PostgreSQL performance" },
    "projects",
    "pabau",
  ],
];
const listed = await tools.listTools({ signal });
assert.deepEqual(
  listed.map((tool) => tool.name).sort(),
  checks.map(([name]) => name).sort(),
);
assert.ok(listed.every((tool) => tool.annotations?.readOnlyHint === true));
for (const [name, args, collection, expected] of checks) {
  const text = await tools.callTool(name, args, { signal });
  assert.equal(typeof text, "string");
  const first = JSON.parse(text)[collection][0];
  assert.equal(first.id, expected);
  console.log(name, "→", first.id);
}
