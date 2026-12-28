import { Search } from "lucide-react";
import { useState } from "react";

import { bio, projectEvidence, stack, workHistory } from "@/assistant/evidence";
import { MAX_QUERY } from "@/portfolio/limits";
import { searchProjects } from "@/portfolio/queries";

import { Dialog } from "./Dialog";
import { Records } from "../Records";

const sections = ["Projects", "Experience", "Profile & skills"] as const;
type Section = (typeof sections)[number];

export function SourcesDialog({ close }: { close: () => void }) {
  const [section, setSection] = useState<Section>("Projects");
  const [query, setQuery] = useState("");
  const results =
    section === "Projects"
      ? searchProjects(query).projects.map((item) => projectEvidence(item))
      : section === "Experience"
        ? workHistory
        : [bio, stack];
  return (
    <Dialog title="Portfolio sources" close={close}>
      <p className="subtext">
        Public records from Antonio’s portfolio and GitHub. Browse without a
        wallet.
      </p>
      <div className="tabs" role="group" aria-label="Source type">
        {sections.map((tab) => (
          <button
            key={tab}
            aria-pressed={tab === section}
            onClick={() => setSection(tab)}
          >
            {tab}
          </button>
        ))}
      </div>
      {section === "Projects" && (
        <label className="search">
          <Search size={17} aria-hidden />
          <input
            aria-label="Search projects"
            type="search"
            maxLength={MAX_QUERY}
            value={query}
            placeholder="Search by project, skill or topic"
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
      )}
      <div
        className="record-scroll"
        tabIndex={0}
        role="region"
        aria-label={section}
        key={section}
      >
        {results.length ? (
          <Records items={results} />
        ) : (
          <p role="status">No projects found. Try “React” or “payments”.</p>
        )}
      </div>
    </Dialog>
  );
}
