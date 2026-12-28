import { LoaderCircle, RotateCcw } from "lucide-react";
import { useLayoutEffect, useRef } from "react";

import type { Turn } from "@/assistant/useAssistant";

import { Logo } from "./Logo";
import { Records } from "./Records";

const NEAR_BOTTOM = 80;

export function Transcript({
  turns,
  retry,
}: {
  turns: Turn[];
  retry: () => void;
}) {
  const transcript = useRef<HTMLDivElement>(null);
  const follow = useRef(true);
  const last = turns.at(-1);

  // Follow a new question even when the transcript has reached its cap.
  // During a stream, let the reader scroll back without pulling them down.
  useLayoutEffect(() => {
    follow.current = true;
  }, [last?.id]);
  useLayoutEffect(() => {
    const viewer = transcript.current;
    if (viewer && follow.current) viewer.scrollTop = viewer.scrollHeight;
  }, [last]);
  return (
    <div
      className="transcript"
      ref={transcript}
      role="region"
      aria-label="Conversation"
      tabIndex={0}
      onScroll={(e) => {
        const el = e.currentTarget;
        follow.current =
          el.scrollHeight - el.clientHeight - el.scrollTop < NEAR_BOTTOM;
      }}
    >
      <h1 className="sr-only">Conversation about Antonio Pavic</h1>
      {turns.map((turn, i) => (
        <section
          key={turn.id}
          aria-label={"Question " + (i + 1)}
          className="turn"
        >
          <p className="question" dir="auto">
            {turn.question}
          </p>
          <h2 className="speaker">
            <Logo />
            Portfolio Assistant
          </h2>
          {turn.status === "complete" && turn.notice && (
            <p className="notice">{turn.notice}</p>
          )}
          <Records items={turn.evidence} />
          {turn.status === "pending" && (
            <div className="working" role="status">
              <LoaderCircle className="spin" size={16} aria-hidden />
              {turn.activity}…
            </div>
          )}
          {turn.status === "failed" && (
            <div className="problem">
              <p role="alert">{turn.problem}</p>
              {turn.id === last?.id && (
                <button type="button" className="link" onClick={retry}>
                  <RotateCcw size={15} />
                  Retry
                </button>
              )}
            </div>
          )}
        </section>
      ))}
      <div className="sr-only" role="status">
        {last?.status === "complete" &&
          (last.notice || last.evidence.map((item) => item.title).join(", "))}
      </div>
    </div>
  );
}
