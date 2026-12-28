import { FileSearch } from "lucide-react";
import { useState } from "react";

import { projectEvidence } from "@/assistant/evidence";
import { MAX_INPUT } from "@/portfolio/limits";
import { recommendProjects } from "@/portfolio/queries";

import { Dialog } from "./Dialog";
import { Records } from "../Records";

const presets = [
  {
    name: "SDK Engineer",
    description:
      "SDK Engineer — TypeScript, React, Next.js, public APIs, testing, documentation and MCP.",
  },
  {
    name: "Platform Engineer",
    description:
      "Platform Engineer — APIs, Node.js, Stripe payments, sign-in security, Docker and PostgreSQL performance.",
  },
];

export function RoleMatchDialog({
  close,
  draft,
}: {
  close: () => void;
  draft: (question: string) => void;
}) {
  const [description, setDescription] = useState("");
  const matches = recommendProjects(description);
  const prefix = "Which of Antonio’s projects best fit this role?\n";
  return (
    <Dialog title="Match a role" close={close}>
      <p className="subtext">
        Try a TensorPass role or paste public requirements. This preview matches
        keywords on your device.
      </p>
      <div className="presets">
        {presets.map((role) => (
          <button
            key={role.name}
            aria-pressed={role.description === description}
            onClick={() => setDescription(role.description)}
          >
            {role.name}
          </button>
        ))}
      </div>
      <textarea
        className="job"
        autoComplete="off"
        rows={3}
        aria-label="Job description"
        placeholder="Paste a public job description…"
        value={description}
        maxLength={MAX_INPUT - prefix.length}
        onChange={(e) => setDescription(e.target.value)}
      />
      {description.trim() && (
        <div
          className="record-scroll"
          tabIndex={0}
          role="region"
          aria-label="Matching projects"
        >
          <p className="match-status" role="status">
            {matches.projects.length
              ? matches.matchBasis + " · " + matches.projects.length + " found"
              : "No matching terms. Try a specific technology or project topic."}
          </p>
          <Records
            items={matches.projects.map((project) =>
              projectEvidence(project, project.matchedTerms),
            )}
          />
        </div>
      )}
      <button
        className="primary wide"
        disabled={!description.trim()}
        onClick={() => draft(prefix + description.trim())}
      >
        <FileSearch size={17} aria-hidden />
        Use in question
      </button>
    </Dialog>
  );
}
