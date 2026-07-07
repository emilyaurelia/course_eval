"use client";

/**
 * The page's closing block, absorbing what the old Reflect tab carried:
 * celebration as a first-class act (P6) with the copy-to-share artifact,
 * the remaining divergent suggestions (P9 — the top one lives inline on the
 * Overview concern card), and the formative-only guardrail as the last
 * thing on the page (P1; Esarey & Valdes 2020).
 */
import { useState } from "react";
import type { CourseSETData, Suggestion, TermOffering } from "@/lib/types";
import type { CourseInsights } from "@/lib/insights";
import { favorableShare, defaultFeed } from "@/lib/analytics";

export default function ReflectFooter({
  data,
  terms,
  insights,
  suggestions,
  onOpenItem,
  onOpenTheme,
}: {
  data: CourseSETData;
  terms: TermOffering[];
  insights: CourseInsights;
  /** All course suggestions except the one already on the Overview card. */
  suggestions: Suggestion[];
  onOpenItem: (itemId: string) => void;
  onOpenTheme: (themeId: string) => void;
}) {
  const termIds = terms.map((t) => t.id);
  const [copied, setCopied] = useState(false);

  const strengths = insights.rankedItems.filter(
    (r) => r.kind === "strength" || r.kind === "improving"
  );
  const themeLabel = (id: string) =>
    data.themes.find((t) => t.id === id)?.label ?? id;

  // A couple of standout positive quotes for the celebration card (P6).
  const strengthsPromptIds = new Set(
    data.commentPrompts.filter((p) => p.group === "strengths").map((p) => p.id)
  );
  const highlightQuotes = defaultFeed(data.comments)
    .filter(
      (c) =>
        termIds.includes(c.termId) &&
        c.sentiment === "positive" &&
        strengthsPromptIds.has(c.promptId)
    )
    .slice(-2);

  const copyHighlights = async () => {
    // P6: save/share positive highlights — celebration as a first-class act.
    const lines = [
      `Teaching highlights — ${data.course.code} ${data.course.title}`,
      "",
      ...strengths.map(
        (r) =>
          `• ${r.citation.itemShort} — ${Math.round(
            favorableShare(r.pooled) * 100
          )}% of students rated this favorably across ${r.citation.termsAsked} terms${
            r.citation.direction === "improving" ? " (and improving)" : ""
          }`
      ),
      "",
      ...highlightQuotes.map((q) => `“${q.text}”`),
    ];
    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard unavailable (permissions/http) — leave the button as-is.
    }
  };

  return (
    <div className="space-y-4 border-t border-hairline pt-6">
      {/* celebration first (P6) */}
      {strengths.length > 0 && (
        <section className="rounded-lg border border-hairline bg-surface p-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <h2 className="text-sm font-semibold text-ink">
                Worth celebrating
              </h2>
              <p className="mt-0.5 text-xs text-muted">
                Consistent across the years you selected — these are yours,
                keep them.
              </p>
            </div>
            <button
              onClick={copyHighlights}
              className="shrink-0 rounded-md border border-hairline px-3 py-1.5 text-xs text-ink-2 hover:text-ink"
            >
              {copied ? "Copied ✓" : "Copy highlights to share"}
            </button>
          </div>
          <ul className="mt-3 space-y-1.5">
            {strengths.map((r) => (
              <li key={r.item.id} className="text-sm text-ink">
                <button
                  onClick={() => onOpenItem(r.item.id)}
                  title={r.item.prompt}
                  className="text-left underline-offset-2 hover:underline"
                >
                  {r.citation.itemShort}
                </button>{" "}
                <span className="text-xs text-muted">
                  — {Math.round(favorableShare(r.pooled) * 100)}% favorable
                  across {r.citation.termsAsked}{" "}
                  {r.citation.termsAsked === 1 ? "term" : "terms"}
                </span>
                {r.citation.direction === "improving" && (
                  <span className="ml-1 text-xs font-medium text-goodtext">
                    ↑ and improving
                  </span>
                )}
              </li>
            ))}
          </ul>
          {highlightQuotes.length > 0 && (
            <div className="mt-3 space-y-2 border-t border-hairline pt-3">
              {highlightQuotes.map((q) => (
                <blockquote key={q.id} className="text-sm italic text-ink-2">
                  “{q.text}”
                </blockquote>
              ))}
            </div>
          )}
        </section>
      )}

      {/* the remaining divergent suggestions (P9) */}
      {suggestions.length > 0 && (
        <section>
          <h2 className="mb-1 text-sm font-semibold text-ink">
            More ideas you could try
          </h2>
          <p className="mb-2 text-xs text-muted">
            Options, not prescriptions — pick one that fits how you teach, or
            none. Each traces back to the evidence it came from; the top idea
            sits on the Overview card above.
          </p>
          <div className="space-y-2">
            {suggestions.map((s) => (
              <details
                key={s.id}
                className="group rounded-lg border border-hairline bg-surface"
              >
                <summary className="flex cursor-pointer list-none items-center justify-between gap-2 p-3 [&::-webkit-details-marker]:hidden">
                  <span className="text-sm font-medium text-ink">{s.area}</span>
                  <span className="shrink-0 text-xs text-accent group-open:hidden">
                    {s.options.length} options →
                  </span>
                  <span className="hidden shrink-0 text-xs text-accent group-open:inline">
                    Hide
                  </span>
                </summary>
                <div className="border-t border-hairline p-3">
                  <p className="text-xs leading-relaxed text-ink-2">
                    {s.evidence}
                  </p>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {s.relatedThemeIds.map((tid) => (
                      <button
                        key={tid}
                        onClick={() => onOpenTheme(tid)}
                        className="rounded-full border border-hairline px-2.5 py-0.5 text-[11px] text-ink-2 hover:border-accent hover:text-ink"
                      >
                        {themeLabel(tid)} →
                      </button>
                    ))}
                    {s.relatedItemIds.map((iid) => (
                      <button
                        key={iid}
                        onClick={() => onOpenItem(iid)}
                        className="rounded-full border border-hairline px-2.5 py-0.5 text-[11px] text-ink-2 hover:border-accent hover:text-ink"
                      >
                        see the ratings →
                      </button>
                    ))}
                  </div>
                  <ul className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                    {s.options.map((o) => (
                      <li
                        key={o.title}
                        className="rounded-md border border-hairline p-3"
                      >
                        <p className="text-xs font-semibold text-ink">
                          {o.title}
                        </p>
                        <p className="mt-1 text-xs leading-relaxed text-ink-2">
                          {o.detail}
                        </p>
                      </li>
                    ))}
                  </ul>
                </div>
              </details>
            ))}
          </div>
        </section>
      )}

      {/* guardrail (P1): formative-only, the last thing on the page */}
      <p className="rounded-lg bg-neutralband p-3 text-xs leading-relaxed text-ink-2">
        This report is built for your own reflection. Student evaluations are
        not valid measures of teaching effectiveness and are not suitable
        evidence for personnel decisions or comparisons between instructors —
        if you share anything from here, share it on your terms.
      </p>
    </div>
  );
}
