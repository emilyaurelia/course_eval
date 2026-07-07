"use client";

/**
 * One student comment. When softening is on and an AI paraphrase exists, the
 * paraphrase is shown with an explicit "AI-reworded" label and a one-click
 * toggle back to the original — softening is adjustable, labeled, and never
 * hides the student's words (P6 + P12; Shang et al. 2025's transparency
 * requirement, and the lit review's "softening vs. distorting" tension).
 *
 * Sentiment is marked by a colored dot from the diverging pair PLUS a text
 * label — never color alone (dataviz accessibility rule).
 */
import { useState } from "react";
import type { StudentComment, TermOffering } from "@/lib/types";
import { termLabel } from "@/lib/analytics";

const SENTIMENT: Record<
  StudentComment["sentiment"],
  { color: string; label: string }
> = {
  positive: { color: "var(--diverge-pos)", label: "positive" },
  mixed: { color: "var(--baseline)", label: "mixed" },
  negative: { color: "var(--diverge-neg)", label: "critical" },
};

export default function CommentCard({
  comment,
  term,
  soften,
  promptLabel,
}: {
  comment: StudentComment;
  term: TermOffering | undefined;
  soften: boolean;
  /** The original question this comment answered, verbatim. */
  promptLabel?: string;
}) {
  const [showOriginal, setShowOriginal] = useState(false);
  const softened = soften && comment.softened && !showOriginal;
  const s = SENTIMENT[comment.sentiment];

  return (
    <figure className="rounded-lg border border-hairline bg-surface p-3">
      <blockquote className="text-sm leading-relaxed text-ink">
        “{softened ? comment.softened : comment.text}”
      </blockquote>
      <figcaption className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-muted">
        <span className="inline-flex items-center gap-1">
          <span
            aria-hidden
            className="h-2 w-2 rounded-full"
            style={{ background: s.color }}
          />
          {s.label}
        </span>
        {term && <span>{termLabel(term)}</span>}
        {promptLabel && <span>asked: {promptLabel}</span>}
        {comment.autoTagged && (
          <span
            title="Theme and sentiment labels were assigned automatically — review before relying on them."
            className="rounded bg-neutralband px-1.5 py-0.5 text-[10px] font-medium text-ink-2"
          >
            auto-tagged
          </span>
        )}
        {soften && comment.softened && (
          <button
            onClick={() => setShowOriginal((v) => !v)}
            className="text-accent underline-offset-2 hover:underline"
          >
            {showOriginal ? "Show AI-reworded version" : "AI-reworded — view original"}
          </button>
        )}
      </figcaption>
    </figure>
  );
}
