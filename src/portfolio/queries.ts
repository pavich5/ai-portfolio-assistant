import { experience, profile, projects, skills } from "./catalog";

export function getExperience(company = "") {
  const filter = company.trim().toLowerCase();
  if (!filter) {
    return {
      profile,
      experience,
      skills,
      source: profile.source,
    };
  }
  const positions = experience.filter(
    (job) => job.company.toLowerCase() === filter,
  );
  return {
    experience: positions,
    skills: [...new Set(positions.flatMap((job) => job.technologies))],
    source: profile.source,
  };
}

// Only canonical terms from the catalog can reach the response. No dynamic
// regular expressions or free-form excerpts from the job description.
const aliases: Readonly<Record<string, readonly string[]>> = {
  React: ["reactjs", "react.js"],
  TypeScript: ["ts"],
  "Next.js": ["nextjs"],
  "React Native": ["reactnative"],
  "ASP.NET Core": ["asp.net", "aspnet", ".net", "dotnet"],
  PostgreSQL: ["postgres"],
  "Amazon S3": ["s3"],
  AI: ["artificial intelligence", "llm", "llms"],
  API: ["apis"],
  "Real-time": ["realtime", "live updates"],
  Authentication: ["sign in", "sign ins", "auth"],
  Databases: ["database"],
  Payments: ["payment"],
  Performance: ["optimization", "optimisation", "indexing", "query tuning"],
  Testing: ["test", "tests", "e2e"],
  Integration: ["integrations"],
  Webhooks: ["webhook"],
  Frontend: ["front end"],
  CreateShorts: ["create shorts"],
  "Smart Termin": ["smarttermin"],
  "Moj Prevoz": ["mojprevoz"],
  Globetrotter: ["travel agency"],
  "Quarzo Life": ["quarzo"],
};

// A job listing often includes a URL or recruiting address. A .net or
// .ai domain and terms in its path are not requirements. Retain names
// such as Next.js and ASP.NET which also look like domain names.
const dottedTechnologies = new Set([
  "asp.net",
  "next.js",
  "node.js",
  "react.js",
  "stripe.js",
]);

function omitAddress(token: string) {
  if (token.includes("@") || token.includes("://")) return " ";
  const domain = token.match(/\b[\w.-]+\.[a-z]{2,}\b/)?.[0];
  return domain && !dottedTechnologies.has(domain) ? " " : token;
}

function normalize(value: string) {
  return value
    .normalize("NFKC")
    .toLowerCase()
    .replace(/[^\s,;()<>|]+/gu, omitAddress)
    .replace(/\basp\.net\b/g, "aspnet")
    .replace(/(?<![\p{L}\p{N}])\.net\b/gu, " dotnet")
    .replace(/[^\p{L}\p{N}#+]+/gu, " ")
    .trim()
    .replace(/\breact native\b/g, "reactnative");
}

// Build once. Spaces on both sides enforce whole terms and keep "AI"
// from matching the middle of words. Each canonical term scores once.
function termIndex(terms: readonly string[], weight: number) {
  return terms.map((term) => ({
    term,
    weight,
    phrases: [term, ...(aliases[term] ?? [])].map(
      (word) => ` ${normalize(word)} `,
    ),
  }));
}

const projectIndex = projects.map((project) => ({
  project,
  names: termIndex(
    project.company ? [project.name, project.company] : [project.name],
    10,
  ),
  requirements: [
    ...termIndex(project.technologies, 2),
    ...termIndex(project.topics, 1),
  ],
}));

function rank(normalizedQuery: string, mode: "search" | "recommend") {
  const input = ` ${normalizedQuery} `;
  return projectIndex
    .map(({ project, names, requirements }) => {
      const terms =
        mode === "search" ? [...names, ...requirements] : requirements;
      const hits = terms.filter(({ phrases }) =>
        phrases.some((word) => input.includes(word)),
      );
      return {
        project,
        matchedTerms: hits.map((hit) => hit.term),
        score: hits.reduce((sum, hit) => sum + hit.weight, 0),
      };
    })
    .filter((item) => item.score > 0)
    .sort((a, b) => b.score - a.score);
}

export function searchProjects(query: string) {
  const normalized = normalize(query);
  const kind = /^(work|personal)( projects?)?$/.exec(normalized)?.[1];
  if (kind)
    return {
      projects: projects.filter((p) => p.kind === kind),
      source: profile.source,
    };
  return {
    projects: query.trim()
      ? rank(normalized, "search").map((item) => item.project)
      : projects,
    source: profile.source,
  };
}

// A title alone has no skill keywords. For the two demo prompts, make the
// analogy explicit. Never attribute an SDK or platform job title to Antonio.
const roleTopics = new Map([
  ["sdk engineer", "TypeScript React Next.js testing validation"],
  [
    "platform engineer",
    "Stripe payments security authentication PostgreSQL performance",
  ],
]);

export function recommendProjects(jobDescription: string) {
  const normalized = normalize(jobDescription);
  const related = roleTopics.get(normalized.replace(/^tensorpass /, ""));
  return {
    projects: rank(related ? normalize(related) : normalized, "recommend")
      .slice(0, 3)
      .map(({ project, matchedTerms }) => ({ ...project, matchedTerms })),
    inferredFromTitle: Boolean(related),
    matchBasis: related
      ? "Related skills inferred from the role title"
      : "Terms in the job description",
    source: profile.source,
  };
}
