"use client";

/**
 * The provenance line under every insight (requirement: each insight names
 * its source): the concise question wording (full prompt on hover, drawer on
 * click — P12), the frequency-framed "X of N" count with the term it comes
 * from (P3), the multi-term direction, a caution flag when the cited term is
 * small (P2), and short verbatim comment phrases when the students' words
 * corroborate the number (P5).
 */
import type { InsightCitation, InsightQuote } from "@/lib/insights";
import CautionFlag from "./CautionFlag";

export default function CitationLine({
  citation,
  quotes = [],
  relatedThemeId,
  onOpenItem,
  onOpenTheme,
}: {
  citation: InsightCitation;
  quotes?: InsightQuote[];
  relatedThemeId?: string;
  onOpenItem?: (itemId: string) => void;
  onOpenTheme?: (themeId: string) => void;
}) {
  const c = citation;
  const count = (
    <span className="tabular-nums">
      {c.favorable} of {c.n} favorable{" "}
      {c.pooled ? c.termLabel : `(${c.termLabel})`}
    </span>
  );
  return (
    <div className="text-xs leading-relaxed text-ink-2">
      <p>
        <span className="text-muted">From </span>
        {onOpenItem ? (
          <button
            onClick={() => onOpenItem(c.itemId)}
            title={c.itemFull}
            className="font-medium text-ink underline decoration-hairline underline-offset-2 hover:decoration-accent"
          >
            “{c.itemShort}”
          </button>
        ) : (
          <span title={c.itemFull} className="font-medium text-ink">
            “{c.itemShort}”
          </span>
        )}
        <span className="text-muted"> — </span>
        {count}
        {c.directionNote && (
          <span className="text-muted"> · {c.directionNote}</span>
        )}
      </p>
      {c.caution && (
        <div className="mt-1">
          <CautionFlag message={c.caution} />
        </div>
      )}
      {quotes.length > 0 && (
        <ul className="mt-1.5 space-y-1">
          {quotes.map((q) => (
            <li key={q.commentId} className="italic text-ink-2">
              “{q.phrase}”{" "}
              <span className="not-italic text-muted">({q.termLabel})</span>
            </li>
          ))}
        </ul>
      )}
      {quotes.length > 0 && relatedThemeId && onOpenTheme && (
        <button
          onClick={() => onOpenTheme(relatedThemeId)}
          className="mt-1 text-accent underline-offset-2 hover:underline"
        >
          Read the related comments →
        </button>
      )}
    </div>
  );
}
