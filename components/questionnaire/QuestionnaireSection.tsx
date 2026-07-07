"use client";

/**
 * Section ③ — Questionnaire insights. Every Likert question asked in the
 * selected terms, ordered hierarchically (requirement 3): consistent gaps
 * first (most crucial by significance score), then consistent strengths,
 * with everything in between collapsed so 30+-item forms stay scannable.
 *
 * Each row is citation-style (requirement 4): concise question wording
 * (verbatim prompt on hover), the latest-term "X of N" count, and the
 * multi-term pattern — above the full distribution across all selected
 * terms. Frequency framing throughout; means only in detailed mode (P2/P3).
 */
import type { TermOffering } from "@/lib/types";
import type { CourseInsights, RankedItem } from "@/lib/insights";
import DivergingLikertBar, { LikertLegend } from "../charts/DivergingLikertBar";
import SectionHeader from "../SectionHeader";
import ExplainThis from "../ExplainThis";

export default function QuestionnaireSection({
  insights,
  terms,
  detailLevel,
  onOpenItem,
}: {
  insights: CourseInsights;
  terms: TermOffering[];
  detailLevel: "simple" | "detailed";
  onOpenItem: (itemId: string) => void;
}) {
  const { rankedItems } = insights;
  const concerns = rankedItems.filter((r) => r.kind === "concern");
  const strengths = rankedItems.filter(
    (r) => r.kind === "strength" || r.kind === "improving"
  );
  const middle = rankedItems.filter((r) => r.kind === "middle");
  const totalRespondents = terms.reduce((a, t) => a + t.respondents, 0);

  const row = (r: RankedItem) => (
    <li key={r.item.id}>
      <ItemRow ranked={r} detailLevel={detailLevel} onOpenItem={onOpenItem} />
    </li>
  );

  return (
    <div className="space-y-4">
      <SectionHeader
        number={3}
        title="Questionnaire insights"
        source={`Based on the Likert questionnaire — ${totalRespondents} students' answers to ${rankedItems.length} questions across ${terms.length} ${terms.length === 1 ? "term" : "terms"}.`}
        right={
          <ExplainThis>
            Each bar shows <strong>every response</strong>, not an average.
            Blue segments (right of the line) are favorable answers; red
            segments (left) unfavorable; gray is the middle. The count next to
            each question is from the most recent term that asked it; the bar
            pools all selected terms. Questions are ordered by how much they
            deserve attention — how low the ratings are, how consistently, in
            which direction, and how loudly the comments echo them. Click a
            row for the individual responses behind it.
          </ExplainThis>
        }
      />

      <LikertLegend />

      {concerns.length > 0 && (
        <section className="rounded-lg border border-hairline bg-surface p-4">
          <h3 className="text-sm font-semibold text-ink">
            Where students keep asking for more
          </h3>
          <p className="mt-0.5 text-xs text-muted">
            Rated low in most of the selected terms — most crucial first. A
            single rough term never lands a question here.
          </p>
          <ul className="mt-2 divide-y divide-hairline">{concerns.map(row)}</ul>
        </section>
      )}

      {strengths.length > 0 && (
        <section className="rounded-lg border border-hairline bg-surface p-4">
          <h3 className="text-sm font-semibold text-ink">
            What students rate highly
          </h3>
          <p className="mt-0.5 text-xs text-muted">
            Consistently favorable across the selected terms — these are
            yours, keep them.
          </p>
          <ul className="mt-2 divide-y divide-hairline">{strengths.map(row)}</ul>
        </section>
      )}

      {middle.length > 0 && (
        <details className="group rounded-lg border border-hairline bg-surface">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-2 p-4 [&::-webkit-details-marker]:hidden">
            <div>
              <h3 className="text-sm font-semibold text-ink">
                Everything in between
              </h3>
              <p className="mt-0.5 text-xs text-muted">
                {middle.length} more{" "}
                {middle.length === 1 ? "question" : "questions"} without a
                consistent high or low pattern.
              </p>
            </div>
            <span className="shrink-0 text-xs text-accent group-open:hidden">
              Show →
            </span>
            <span className="hidden shrink-0 text-xs text-accent group-open:inline">
              Hide
            </span>
          </summary>
          <ul className="divide-y divide-hairline border-t border-hairline px-4 pb-2">
            {middle.map(row)}
          </ul>
        </details>
      )}
    </div>
  );
}

/**
 * One question row: citation-style header over the pooled distribution.
 * The header count and the bar have different scopes on purpose — both are
 * labeled so neither reads as the other.
 */
function ItemRow({
  ranked,
  detailLevel,
  onOpenItem,
}: {
  ranked: RankedItem;
  detailLevel: "simple" | "detailed";
  onOpenItem: (itemId: string) => void;
}) {
  const { item, pooled, citation: c } = ranked;
  return (
    <button
      onClick={() => onOpenItem(item.id)}
      className="block w-full py-3 text-left transition-colors hover:bg-page"
    >
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-sm font-medium text-ink" title={item.prompt}>
          {c.itemShort}
          {c.caution && (
            <span
              title={c.caution}
              aria-label={c.caution}
              className="ml-1 text-xs"
              style={{ color: "var(--flag-serious)" }}
            >
              △
            </span>
          )}
        </p>
        {/* frequency framing, latest term (P3) */}
        <p className="shrink-0 text-xs tabular-nums text-ink-2">
          {c.favorable} of {c.n} favorable{" "}
          {c.pooled ? c.termLabel : `(${c.termLabel})`}
        </p>
      </div>
      {c.directionNote && (
        <p className="mt-0.5 text-[11px] text-muted">{c.directionNote}</p>
      )}
      <div className="mt-2">
        <DivergingLikertBar
          item={item}
          stats={pooled}
          showCounts={detailLevel === "detailed"}
        />
      </div>
      <p className="mt-1 text-[10px] text-muted">
        bar: all responses across the selected terms
      </p>
      {detailLevel === "detailed" && (
        // expert-only statistics, opt-in via detail toggle (P11)
        <p className="mt-1 text-[11px] tabular-nums text-muted">
          mean {pooled.mean.toFixed(2)} ± {pooled.ciHalf.toFixed(2)} (95% CI) ·
          sd {pooled.sd.toFixed(2)} · n {pooled.n}
        </p>
      )}
    </button>
  );
}
