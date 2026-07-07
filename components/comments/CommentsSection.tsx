"use client";

/**
 * Section ④ — Open-ended comments insights: theme → representative quotes →
 * all verbatim comments — summarize thematically but always preserve the
 * original words (P5; Shang et al. 2025; aspect-based summarization
 * tradition).
 *
 * - Themes are ordered by how much they need attention (requirement 3):
 *   critical volume and links to low-rated questions rank a theme up, not
 *   raw comment count.
 * - Collapsed cards carry 1–2 short verbatim phrases (requirement 4) so the
 *   section reads as insights, not counters; expanding drills to every
 *   comment (P4 zoom).
 * - "Show every original comment" is a visible control on the whole view —
 *   raw student voice is never more than one click away (P5, P12).
 * - Positive comments are shown first within a theme (order softens without
 *   hiding — Wu & Bailey 2018), and a soften toggle rewords harsh phrasing
 *   with explicit AI labels (P6, P12).
 * - Flagged abusive/identity comments live only in the segregated section at
 *   the bottom (P7).
 */
import { useEffect, useMemo, useRef, useState } from "react";
import type {
  CourseSETData,
  PromptGroup,
  StudentComment,
  TermOffering,
} from "@/lib/types";
import type { CourseInsights } from "@/lib/insights";
import { defaultFeed, flaggedFeed, termLabel } from "@/lib/analytics";
import CommentCard from "./CommentCard";
import FlaggedSection from "./FlaggedSection";
import SectionHeader from "../SectionHeader";

type PromptFilter = "all" | PromptGroup;

const SENTIMENT_ORDER: Record<StudentComment["sentiment"], number> = {
  positive: 0,
  mixed: 1,
  negative: 2,
};

export default function CommentsSection({
  data,
  terms,
  insights,
  focusThemeId,
  onFocusConsumed,
}: {
  data: CourseSETData;
  terms: TermOffering[];
  insights: CourseInsights;
  focusThemeId: string | null;
  onFocusConsumed: () => void;
}) {
  const termIds = terms.map((t) => t.id);
  const [promptFilter, setPromptFilter] = useState<PromptFilter>("all");
  const [soften, setSoften] = useState(false);
  const [openThemeId, setOpenThemeId] = useState<string | null>(null);
  const [showAllOriginals, setShowAllOriginals] = useState(false);
  const focusRef = useRef<HTMLDivElement>(null);

  // Cross-section link landing (P4d): a theme opened from another section
  // arrives pre-expanded and scrolled into view.
  useEffect(() => {
    if (focusThemeId) {
      setOpenThemeId(focusThemeId);
      onFocusConsumed();
      setTimeout(() => focusRef.current?.scrollIntoView({ behavior: "smooth", block: "start" }), 50);
    }
  }, [focusThemeId, onFocusConsumed]);

  // Prompts are per-institution questions; the filter works on their GROUP
  // (strengths / improvements / other) so it stays meaningful everywhere.
  const groupOf = useMemo(() => {
    const m = new Map(data.commentPrompts.map((p) => [p.id, p.group]));
    return (promptId: string): PromptGroup => m.get(promptId) ?? "other";
  }, [data.commentPrompts]);
  const labelOf = useMemo(() => {
    const m = new Map(data.commentPrompts.map((p) => [p.id, p.label]));
    return (promptId: string) => m.get(promptId) ?? "";
  }, [data.commentPrompts]);
  const hasOther = data.commentPrompts.some((p) => p.group === "other");

  const visible = defaultFeed(data.comments).filter(
    (c) =>
      termIds.includes(c.termId) &&
      (promptFilter === "all" || groupOf(c.promptId) === promptFilter)
  );
  const flagged = flaggedFeed(data.comments).filter((c) =>
    termIds.includes(c.termId)
  );
  const termFor = (id: string) => terms.find((t) => t.id === id);
  const sortKeyFor = (id: string) => termFor(id)?.sortKey ?? 0;

  // Themes in significance order (critical volume + ties to low-rated
  // questions), from the insight layer — not raw comment count.
  const themeCards = insights.rankedThemes
    .map((ranked) => ({
      ranked,
      comments: visible
        .filter((c) => c.themeIds.includes(ranked.theme.id))
        .sort((a, b) => SENTIMENT_ORDER[a.sentiment] - SENTIMENT_ORDER[b.sentiment]),
    }))
    .filter((x) => x.comments.length > 0);

  const allInTerms = defaultFeed(data.comments).filter((c) =>
    termIds.includes(c.termId)
  );

  return (
    <div className="space-y-4">
      <SectionHeader
        number={4}
        title="Open-ended comments insights"
        source={`Based on ${allInTerms.length} written comments across ${terms.length} ${terms.length === 1 ? "term" : "terms"} — themes and sentiment auto-tagged (keyword heuristic); every original comment is below, unedited.`}
      />

      {/* view-scoped controls in one row above the content */}
      <div className="flex flex-wrap items-center gap-2">
        <div className="flex items-center gap-1 rounded-full border border-hairline p-0.5">
          {(
            [
              ["all", "All prompts"],
              ["strengths", "What helped"],
              ["improvements", "What could improve"],
              ...(hasOther ? ([["other", "Other questions"]] as const) : []),
            ] as [PromptFilter, string][]
          ).map(([f, label]) => (
            <button
              key={f}
              onClick={() => setPromptFilter(f)}
              aria-pressed={promptFilter === f}
              className={`rounded-full px-3 py-1 text-xs ${
                promptFilter === f ? "bg-accent font-semibold text-white" : "text-ink-2"
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <label className="ml-auto flex cursor-pointer items-center gap-2 text-xs text-ink-2">
          <input
            type="checkbox"
            checked={soften}
            onChange={(e) => setSoften(e.target.checked)}
            className="h-3.5 w-3.5 accent-[var(--series-1)]"
          />
          Soften harsh phrasing{" "}
          <span className="rounded bg-neutralband px-1.5 py-0.5 text-[10px] font-medium text-ink-2">
            AI · originals stay one click away
          </span>
        </label>
      </div>

      {/* theme cards with drill-through (P5), most-needs-attention first */}
      <div ref={focusRef} className="space-y-2">
        {themeCards.map(({ ranked, comments }) => {
          const { theme, representativeQuotes } = ranked;
          const open = openThemeId === theme.id;
          const positive = comments.filter((c) => c.sentiment === "positive").length;
          const negative = comments.filter((c) => c.sentiment === "negative").length;
          const mixed = comments.length - positive - negative;
          return (
            <section
              key={theme.id}
              className="rounded-lg border border-hairline bg-surface"
            >
              <button
                onClick={() => setOpenThemeId(open ? null : theme.id)}
                aria-expanded={open}
                className="flex w-full items-center gap-3 p-3 text-left"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-ink">{theme.label}</p>
                  <p className="mt-0.5 text-xs text-muted">{theme.description}</p>
                  {!open && representativeQuotes.length > 0 && (
                    <ul className="mt-1.5 space-y-0.5">
                      {representativeQuotes.map((q) => (
                        <li key={q.commentId} className="text-xs italic text-ink-2">
                          “{q.phrase}”{" "}
                          <span className="not-italic text-muted">
                            ({q.termLabel})
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>
                {/* sentiment split as a tiny stacked bar + text counts */}
                <div className="hidden shrink-0 sm:block">
                  <div className="flex h-2 w-28 gap-[2px] overflow-hidden rounded">
                    {positive > 0 && (
                      <div style={{ flex: positive, background: "var(--diverge-pos)" }} />
                    )}
                    {mixed > 0 && (
                      <div style={{ flex: mixed, background: "var(--diverge-mid)" }} />
                    )}
                    {negative > 0 && (
                      <div style={{ flex: negative, background: "var(--diverge-neg)" }} />
                    )}
                  </div>
                  <p className="mt-1 text-right text-[11px] tabular-nums text-muted">
                    {positive} positive · {mixed} mixed · {negative} critical
                  </p>
                </div>
                <span className="shrink-0 text-xs text-accent">
                  {open ? "Collapse" : `${comments.length} comments →`}
                </span>
              </button>
              {open && (
                <div className="space-y-2 border-t border-hairline p-3">
                  {comments.map((c) => (
                    <CommentCard
                      key={c.id}
                      comment={c}
                      term={termFor(c.termId)}
                      soften={soften}
                      promptLabel={labelOf(c.promptId)}
                    />
                  ))}
                </div>
              )}
            </section>
          );
        })}
      </div>

      {/* the always-visible path to raw student voice (P5, P12) */}
      <section className="rounded-lg border border-hairline bg-surface p-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-ink">
              Every comment, exactly as written
            </h3>
            <p className="mt-0.5 text-xs text-muted">
              The themes above are a reading aid, not a replacement. Nothing is
              reworded here.
            </p>
          </div>
          <button
            onClick={() => setShowAllOriginals((v) => !v)}
            className="shrink-0 rounded-md border border-hairline px-3 py-1.5 text-xs text-ink-2 hover:text-ink"
          >
            {showAllOriginals ? "Hide" : `Show all ${visible.length}`}
          </button>
        </div>
        {showAllOriginals && (
          <ul className="mt-3 space-y-2">
            {[...visible]
              .sort((a, b) => sortKeyFor(a.termId) - sortKeyFor(b.termId))
              .map((c) => {
                const term = termFor(c.termId);
                return (
                  <li key={c.id} className="rounded-md bg-page p-3 text-sm text-ink">
                    “{c.text}”
                    <span className="mt-1 block text-[11px] text-muted">
                      {term && `${termLabel(term)} · `}
                      {/* the institution's own question, verbatim (P12) */}
                      {labelOf(c.promptId)}
                    </span>
                  </li>
                );
              })}
          </ul>
        )}
      </section>

      <FlaggedSection comments={flagged} terms={terms} />
    </div>
  );
}
