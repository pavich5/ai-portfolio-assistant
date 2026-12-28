import { ArrowUpRight, CircleCheck } from "lucide-react";

import type { Evidence } from "@/assistant/evidence";

export function Records({ items }: { items: Evidence[] }) {
  return (
    <div className="records">
      {items.map((item) => (
        <article className="record" key={item.id}>
          <div className="record-head">
            <h3>{item.title}</h3>
            <a href={item.source} target="_blank" rel="noopener noreferrer">
              {item.source.startsWith("https://github.com/")
                ? "GitHub"
                : "Portfolio"}
              <span className="sr-only">
                {" "}
                source for {item.title} (opens in a new tab)
              </span>{" "}
              <ArrowUpRight size={14} />
            </a>
          </div>
          {item.detail && <div className="detail">{item.detail}</div>}
          <p>{item.summary}</p>
          {!!item.terms.length && (
            <ul
              className="terms"
              aria-label={item.matching ? "Relevant terms" : "Technologies"}
            >
              {item.terms.map((term) => (
                <li className={item.matching ? "matched" : ""} key={term}>
                  {item.matching && <CircleCheck size={13} aria-hidden />}
                  {term}
                </li>
              ))}
            </ul>
          )}
        </article>
      ))}
    </div>
  );
}
