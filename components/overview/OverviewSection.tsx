"use client";

/**
 * Section ① — Overview / main takeaway. "Overview first" (P4), tightened to
 * the two answers an instructor comes for: what's working, and the one thing
 * most worth attention — side by side, equal size, strength first in reading
 * order (P6). Both carry their proof inline (requirement 4): the question,
 * the "X of N" count and term, the multi-year direction, and short verbatim
 * phrases. Ideas to try sit directly on the concern card (P9) instead of a
 * separate tab.
 *
 * P2 preserved: the first line is response context, everything is
 * frequency-framed, and no average appears anywhere in this section.
 */
import type { Suggestion, TermOffering } from "@/lib/types";
import type { CourseInsights, Insight } from "@/lib/insights";
import { termCaution, termLabel } from "@/lib/analytics";
import SectionHeader from "../SectionHeader";
import CitationLine from "../CitationLine";
import CautionFlag from "../CautionFlag";
import ExplainThis from "../ExplainThis";

const KIND_LABEL: Record<Insight["kind"], string> = {
  strength: "Strength",
  improving: "Improving",
  concern: "Worth attention",
};

export default function OverviewSection({
  terms,
  insights,
  onOpenItem,
  onOpenTheme,
}: {
  terms: TermOffering[];
  insights: CourseInsights;
  onOpenItem: (itemId: string) => void;
  onOpenTheme: (themeId: string) => void;
}) {
  const totalRespondents = terms.reduce((a, t) => a + t.respondents, 0);
  const totalEnrolled = terms.reduce((a, t) => a + t.enrolled, 0);
  const cautions = terms
    .map((t) => ({ t, msg: termCaution(t) }))
    .filter((x) => x.msg !== null);
  const { takeawayStrength, takeawayConcern, secondary } = insights;

  return (
    <div className="space-y-4">
      <SectionHeader
        number={1}
        title="Overview — the main takeaways"
        source={`Based on ${totalRespondents} students' questionnaire answers and written comments across ${terms.length} ${terms.length === 1 ? "term" : "terms"} — most recent term cited, direction judged across the years.`}
        right={
          <ExplainThis label="How these are chosen">
            These takeaways are <strong>rule-generated from your response
            counts and comment themes</strong> — not AI-authored prose.
            Ranking weighs how far ratings sit from favorable, how
            consistently across terms, which direction they are moving, and
            how often the written comments echo them; small samples lower a
            pattern&apos;s rank, never raise it. Every number links to its
            source question.
          </ExplainThis>
        }
      />

      {/* response context stays first, as one quiet line (P2) */}
      <div>
        <p className="text-sm text-ink-2">
          <span className="font-semibold text-ink">
            {totalRespondents} students
          </span>{" "}
          (of {totalEnrolled} enrolled,{" "}
          {Math.round((totalRespondents / totalEnrolled) * 100)}%) shared their
          experience across {terms.length}{" "}
          {terms.length === 1 ? "term" : "terms"}.
        </p>
        {cautions.length > 0 && (
          <div className="mt-2 flex flex-wrap gap-1.5">
            {cautions.map(({ t, msg }) => (
              <CautionFlag key={t.id} message={`${termLabel(t)}: ${msg}`} />
            ))}
          </div>
        )}
      </div>

      {/* the takeaway pair: strength first in reading order, equal size (P6) */}
      <div className="grid gap-3 md:grid-cols-2">
        {takeawayStrength && (
          <TakeawayCard
            kicker="What's working"
            insight={takeawayStrength}
            onOpenItem={onOpenItem}
            onOpenTheme={onOpenTheme}
          />
        )}
        {takeawayConcern ? (
          <TakeawayCard
            kicker="The one thing most worth your attention"
            insight={takeawayConcern}
            accent
            onOpenItem={onOpenItem}
            onOpenTheme={onOpenTheme}
          />
        ) : (
          <div className="rounded-lg border border-hairline border-l-2 border-l-accent bg-surface p-4">
            <p className="text-[11px] font-medium uppercase tracking-wide text-muted">
              Worth your attention
            </p>
            <p className="mt-1.5 text-sm font-semibold leading-snug text-ink">
              No persistent gap in the selected years
            </p>
            <p className="mt-1.5 text-xs leading-relaxed text-ink-2">
              Nothing was rated consistently low across several terms — a
              single rough term never lands here.
            </p>
          </div>
        )}
      </div>

      {/* next-most-significant insights, ranked (requirement 3) */}
      {secondary.length > 0 && (
        <div className="rounded-lg border border-hairline bg-surface">
          <p className="border-b border-hairline p-3 text-xs font-medium text-muted">
            Also worth knowing — in order of significance
          </p>
          <ul className="divide-y divide-hairline">
            {secondary.map((i) => (
              <li key={i.id} className="flex items-start gap-3 p-3">
                <span
                  className={`mt-0.5 shrink-0 rounded-full border border-hairline px-2 py-0.5 text-[10px] font-medium uppercase tracking-wide ${
                    i.kind === "concern" ? "text-ink" : "text-goodtext"
                  }`}
                >
                  {KIND_LABEL[i.kind]}
                </span>
                <div className="min-w-0">
                  <p className="text-sm text-ink">{i.claim}</p>
                  <div className="mt-1">
                    <CitationLine citation={i.citation} onOpenItem={onOpenItem} />
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </div>
      )}
    </div>
  );
}

/**
 * One takeaway card. Strength and attention cards share the same quiet
 * treatment — the attention card gets a hairline accent border, never alarm
 * color (P6: words carry the message, not warning styling).
 */
function TakeawayCard({
  kicker,
  insight,
  accent = false,
  onOpenItem,
  onOpenTheme,
}: {
  kicker: string;
  insight: Insight;
  accent?: boolean;
  onOpenItem: (itemId: string) => void;
  onOpenTheme: (themeId: string) => void;
}) {
  return (
    <div
      className={`flex flex-col rounded-lg border bg-surface p-4 ${
        accent ? "border-l-2 border-l-accent border-hairline" : "border-hairline"
      }`}
    >
      <p className="text-[11px] font-medium uppercase tracking-wide text-muted">
        {kicker}
      </p>
      <p className="mt-1.5 text-sm font-semibold leading-snug text-ink">
        {insight.claim}
      </p>
      <div className="mt-2">
        <CitationLine
          citation={insight.citation}
          quotes={insight.quotes}
          relatedThemeId={insight.relatedThemeId}
          onOpenItem={onOpenItem}
          onOpenTheme={onOpenTheme}
        />
      </div>
      <div className="mt-auto pt-2">
        {insight.suggestion ? (
          <SuggestionDetails suggestion={insight.suggestion} />
        ) : (
          <button
            onClick={() => onOpenItem(insight.citation.itemId)}
            className="text-xs text-accent underline-offset-2 hover:underline"
          >
            See every response →
          </button>
        )}
      </div>
    </div>
  );
}

/** The top suggestion, inline where the concern is read (P9). */
function SuggestionDetails({ suggestion }: { suggestion: Suggestion }) {
  return (
    <details className="group rounded-md border border-hairline">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-2 p-2.5 text-xs [&::-webkit-details-marker]:hidden">
        <span className="font-medium text-ink">Ideas you could try</span>
        <span className="text-muted">
          {suggestion.options.length} options ·{" "}
          <span className="rounded bg-neutralband px-1 py-0.5 text-[10px]">
            rule-generated
          </span>
        </span>
      </summary>
      <div className="space-y-2 border-t border-hairline p-2.5">
        <p className="text-[11px] leading-relaxed text-muted">
          Options, not prescriptions — pick one that fits how you teach, or
          none.
        </p>
        {suggestion.options.map((o) => (
          <div key={o.title} className="rounded-md bg-page p-2.5">
            <p className="text-xs font-semibold text-ink">{o.title}</p>
            <p className="mt-0.5 text-xs leading-relaxed text-ink-2">
              {o.detail}
            </p>
          </div>
        ))}
      </div>
    </details>
  );
}
