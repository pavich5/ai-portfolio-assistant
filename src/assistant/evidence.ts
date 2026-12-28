import {
  experience,
  profile,
  projects,
  skills,
  type Project,
} from "@/portfolio/catalog";

export type Evidence = {
  id: string;
  title: string;
  detail?: string;
  summary: string;
  terms: readonly string[];
  source: string;
  matching?: boolean;
};

export function projectEvidence(
  project: Project,
  matched?: readonly string[],
  inferredFromTitle = false,
): Evidence {
  return {
    id: project.id,
    title: project.name,
    detail:
      (project.company ?? "Personal project") +
      (inferredFromTitle && matched?.length
        ? " · Skills inferred from role title"
        : ""),
    summary: project.summary,
    terms: matched?.length ? matched : project.technologies,
    matching: Boolean(matched?.length),
    source: project.source,
  };
}

export const workHistory: Evidence[] = experience.map((job) => ({
  id: job.id,
  title: job.company,
  detail: job.role + " · " + job.period,
  summary: job.summary,
  terms: job.technologies,
  source: job.source,
}));

export const bio: Evidence = { ...profile, title: profile.name, terms: [] };
export const stack: Evidence = {
  id: "skills",
  title: "Technical skills",
  summary: "Antonio lists these skills in his portfolio.",
  terms: skills,
  source: profile.source,
};

function record(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

// Tool output can only unlock known public records for this turn. Neither
// the text nor the URLs displayed in the UI come from the model or network.
export function readEvidence(name: string, result: string): Evidence[] | null {
  let data: unknown;
  try {
    data = JSON.parse(result);
  } catch {
    return null;
  }
  if (!record(data)) return null;

  const found: Evidence[] = [];
  if (name === "get_experience" && Array.isArray(data.experience)) {
    for (const item of data.experience) {
      if (!record(item)) continue;
      const job = workHistory.find((job) => job.id === item.id);
      if (job) found.push(job);
    }
    if (record(data.profile) && data.profile.id === bio.id) {
      found.push(bio);
      if (Array.isArray(data.skills) && data.skills.length) found.push(stack);
    }
  } else if (
    (name === "search_projects" || name === "recommend_projects") &&
    Array.isArray(data.projects)
  ) {
    for (const item of data.projects) {
      if (!record(item)) continue;
      const project = projects.find((project) => project.id === item.id);
      if (!project) continue;
      const matches = item.matchedTerms;
      const terms =
        name === "recommend_projects" && Array.isArray(matches)
          ? [...project.technologies, ...project.topics].filter((term) =>
              matches.includes(term),
            )
          : [];
      found.push(
        projectEvidence(project, terms, data.inferredFromTitle === true),
      );
    }
  } else return null;
  return found;
}

export const MAX_MODEL_TEXT = 6_000;

export function hasUnknownMarker(text: string) {
  return /\[unknown\]/i.test(text);
}

// A reference can straddle arbitrarily many text deltas. Ignore prose,
// unknown IDs and duplicates. Bound the work even with a noisy provider.
export function selectEvidence(
  text: string,
  available: ReadonlyMap<string, Evidence>,
) {
  if (text.length > MAX_MODEL_TEXT || hasUnknownMarker(text)) return [];
  const selected = new Map<string, Evidence>();
  for (const match of text.matchAll(/\[[a-z0-9-]{1,60}\]/gi)) {
    const id = match[0].slice(1, -1).toLowerCase();
    const item = available.get(id);
    if (item) selected.set(id, item);
  }
  return [...selected.values()];
}
