"use client";

/**
 * The separate, clearly labeled home for abusive / identity-focused comments
 * (P7; Heffernan 2022, 2023). They are excluded from every default feed but
 * never deleted — transparency without forced exposure. Opening this section
 * is an explicit choice, behind a description of what's inside, and the
 * framing reminds the reader this content reflects on its author.
 */
import { useState } from "react";
import type { StudentComment, TermOffering } from "@/lib/types";
import { termLabel } from "@/lib/analytics";

export default function FlaggedSection({
  comments,
  terms,
}: {
  comments: StudentComment[];
  terms: TermOffering[];
}) {
  const [open, setOpen] = useState(false);
  if (comments.length === 0) return null;
  const termFor = (id: string) => terms.find((t) => t.id === id);

  return (
    <section className="rounded-lg border border-dashed border-hairline p-4">
      <h3 className="text-sm font-semibold text-ink">
        Set aside: {comments.length}{" "}
        {comments.length === 1 ? "comment" : "comments"} flagged as abusive or
        about you as a person, not your teaching
      </h3>
      <p className="mt-1 text-xs text-muted">
        These are excluded from the themes and feeds above. They say something
        about their writers, not about you. They remain available here so
        nothing is hidden from you — read them only if and when you choose.
      </p>
      {!open ? (
        <button
          onClick={() => setOpen(true)}
          className="mt-2 rounded-md border border-hairline px-3 py-1.5 text-xs text-ink-2 hover:text-ink"
        >
          I want to see them
        </button>
      ) : (
        <div className="mt-3 space-y-2">
          {comments.map((c) => {
            const term = termFor(c.termId);
            return (
              <div key={c.id} className="rounded-md bg-page p-3 text-sm text-ink-2">
                <p>“{c.text}”</p>
                <p className="mt-1 text-[11px] text-muted">
                  {term && `${termLabel(term)} · `}
                  flagged: {c.flagged?.note}
                </p>
              </div>
            );
          })}
          <button
            onClick={() => setOpen(false)}
            className="text-xs text-accent underline-offset-2 hover:underline"
          >
            Put these away again
          </button>
        </div>
      )}
    </section>
  );
}
