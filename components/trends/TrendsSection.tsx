"use client";

/**
 * Section ② — Trends over the years (P10): the multi-year story as a
 * first-class reflective object, self-referenced only — no peer series
 * exists anywhere (P8).
 *
 * - Opens on the most significant mover (declining first) instead of an
 *   arbitrary first item; "notable changes" chips surface the questions
 *   whose direction actually changed, and the full question list sits
 *   behind a disclosure so 30+-item forms don't wall the page.
 * - Default metric: favorable share (top-2 boxes), frequency-framed (P3).
 * - Detailed mode unlocks the mean±CI metric and the numbers table (P11).
 * - Every chart has a table-view twin (dataviz accessibility rule).
 * - Items missing from some terms (the evaluation form changed between
 *   offerings) are charted only where they exist, with a footnote naming the
 *   gap — never a crash, never an interpolated fake point.
 * - Per-term context annotations (modality, changes, response rate) are
 *   rendered as a timeline under the chart so score movement is always read
 *   against what else changed that term (P10; brief implication e).
 */
import { useMemo, useState } from "react";
import type { CourseSETData, TermOffering } from "@/lib/types";
import type { CourseInsights } from "@/lib/insights";
import { shortPrompt } from "@/lib/insights";
import {
  favorableLabel,
  isWithinNoise,
  responseRate,
  responsesFor,
  statsFor,
  termCaution,
  termLabel,
} from "@/lib/analytics";
import TrendChart, { type TrendPoint } from "../charts/TrendChart";
import SectionHeader from "../SectionHeader";
import ExplainThis from "../ExplainThis";

/** Wilson 95% interval for a proportion — the band under the trend line. */
function wilson(favorable: number, n: number): [number, number] {
  if (n === 0) return [0, 0];
  const z = 1.96;
  const p = favorable / n;
  const denom = 1 + (z * z) / n;
  const center = (p + (z * z) / (2 * n)) / denom;
  const half =
    (z * Math.sqrt((p * (1 - p)) / n + (z * z) / (4 * n * n))) / denom;
  return [Math.max(0, center - half) * 100, Math.min(1, center + half) * 100];
}

export default function TrendsSection({
  data,
  terms,
  insights,
  detailLevel,
}: {
  data: CourseSETData;
  terms: TermOffering[];
  insights: CourseInsights;
  detailLevel: "simple" | "detailed";
}) {
  const { notableMovers } = insights;
  const [itemId, setItemId] = useState(
    notableMovers[0]?.itemId ?? data.items[0].id
  );
  const [metric, setMetric] = useState<"share" | "mean">("share");
  const [showTable, setShowTable] = useState(false);

  const item = data.items.find((i) => i.id === itemId) ?? data.items[0];
  const effectiveMetric = detailLevel === "detailed" ? metric : "share";
  const scaleMin = item.scaleValues?.[0] ?? 1;
  const scaleMax =
    item.scaleValues?.[item.scaleValues.length - 1] ?? item.scaleLabels.length;

  const ordered = useMemo(
    () => [...terms].sort((a, b) => a.sortKey - b.sortKey),
    [terms]
  );

  const { points, missingTerms } = useMemo(() => {
    const withData: { term: TermOffering; stats: ReturnType<typeof statsFor> }[] = [];
    const missing: TermOffering[] = [];
    for (const t of ordered) {
      const rs = responsesFor(data, item.id, [t.id])[0];
      if (rs) withData.push({ term: t, stats: statsFor(rs, item.scaleValues) });
      else missing.push(t);
    }
    const pts: TrendPoint[] = withData.map(({ term, stats }, i) => {
      const prev = i > 0 ? withData[i - 1].stats : null;
      const shareBand = wilson(stats.favorable, stats.n);
      const meanBand: [number, number] = [
        Math.max(scaleMin, stats.mean - stats.ciHalf),
        Math.min(scaleMax, stats.mean + stats.ciHalf),
      ];
      return {
        termId: term.id,
        label: termLabel(term),
        short: `’${String(term.year).slice(2)}`,
        value:
          effectiveMetric === "share"
            ? (stats.favorable / Math.max(stats.n, 1)) * 100
            : stats.mean,
        band: effectiveMetric === "share" ? shareBand : meanBand,
        n: stats.n,
        responseRatePct: Math.round(responseRate(term) * 100),
        caution: termCaution(term),
        notes: term.contextNotes,
        favorable: stats.favorable,
        withinNoiseFromPrev: prev ? isWithinNoise(prev, stats) : null,
      };
    });
    return { points: pts, missingTerms: missing };
  }, [data, item, ordered, effectiveMetric, scaleMin, scaleMax]);

  const favPhrase = favorableLabel(item);

  return (
    <div className="space-y-4">
      <SectionHeader
        number={2}
        title="Trends over the years"
        source={`Based on the Likert questionnaire, term by term across ${ordered.length} ${ordered.length === 1 ? "offering" : "offerings"} — every question charted against your own history only, never against other instructors.`}
      />

      {/* the questions whose direction actually changed, most crucial first */}
      {notableMovers.length > 0 && (
        <div>
          <p className="mb-1.5 text-xs font-medium text-muted">
            Notable changes across the selected years
          </p>
          <div className="flex flex-wrap gap-1.5">
            {notableMovers.map((m) => (
              <button
                key={m.itemId}
                onClick={() => setItemId(m.itemId)}
                aria-pressed={m.itemId === item.id}
                className={`rounded-full border px-3 py-1 text-xs transition-colors ${
                  m.itemId === item.id
                    ? "border-accent bg-surface font-semibold text-ink"
                    : "border-hairline text-ink-2 hover:text-ink"
                }`}
              >
                {m.direction === "declining" ? "↓" : "↑"} {m.itemShort}
              </button>
            ))}
          </div>
        </div>
      )}

      {/* full item selector behind a disclosure — zoom target chooser (P4) */}
      <details className="group">
        <summary className="cursor-pointer list-none text-xs text-accent underline-offset-2 hover:underline [&::-webkit-details-marker]:hidden">
          <span className="group-open:hidden">
            Chart any of the {data.items.length} questions →
          </span>
          <span className="hidden group-open:inline">
            Hide the question list
          </span>
        </summary>
        <div className="mt-2 flex flex-wrap gap-1.5">
          {data.items.map((i) => (
            <button
              key={i.id}
              onClick={() => setItemId(i.id)}
              aria-pressed={i.id === item.id}
              title={i.prompt}
              className={`rounded-full border px-3 py-1 text-xs transition-colors ${
                i.id === item.id
                  ? "border-accent bg-surface font-semibold text-ink"
                  : "border-hairline text-ink-2 hover:text-ink"
              }`}
            >
              {i.category}: {shortPrompt(i)}
            </button>
          ))}
        </div>
      </details>

      <section className="rounded-lg border border-hairline bg-surface p-4">
        <div className="flex flex-wrap items-start justify-between gap-2">
          <div>
            <h3 className="text-sm font-semibold text-ink">{item.prompt}</h3>
            <p className="mt-0.5 text-xs text-muted">
              {effectiveMetric === "share"
                ? `Share of students who ${favPhrase}, year over year. The shaded band is the range the true share could plausibly be in.`
                : `Average rating (${scaleMin}–${scaleMax}) with a 95% confidence band — detailed view.`}
            </p>
          </div>
          <div className="flex items-center gap-2">
            {detailLevel === "detailed" && (
              <div className="flex items-center gap-1 rounded-full border border-hairline p-0.5">
                {(
                  [
                    ["share", "% favorable"],
                    ["mean", "average"],
                  ] as const
                ).map(([m, label]) => (
                  <button
                    key={m}
                    onClick={() => setMetric(m)}
                    aria-pressed={effectiveMetric === m}
                    className={`rounded-full px-2.5 py-0.5 text-xs ${
                      effectiveMetric === m
                        ? "bg-accent font-semibold text-white"
                        : "text-ink-2"
                    }`}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}
            <ExplainThis>
              The line is <strong>your own history</strong> — there is no
              comparison to other instructors here, on purpose. The shaded band
              shows how much the number could move just from who happened to
              fill in the survey. If the line wiggles inside the band, treat it
              as flat. Hover a dot to see what else changed that term (class
              size, format, response rate) before crediting the teaching.
            </ExplainThis>
          </div>
        </div>

        <div className="mt-3">
          <TrendChart
            points={points}
            metric={effectiveMetric}
            scaleMin={scaleMin}
            scaleMax={scaleMax}
            favorablePhrase={favPhrase}
          />
        </div>

        {missingTerms.length > 0 && (
          <p className="mt-1 text-[11px] text-muted">
            Not asked in {missingTerms.map((t) => termLabel(t)).join(", ")} —
            the evaluation form was different that term.
          </p>
        )}

        <button
          onClick={() => setShowTable((s) => !s)}
          className="mt-2 text-xs text-accent underline-offset-2 hover:underline"
        >
          {showTable ? "Hide the numbers" : "See the numbers as a table"}
        </button>
        {showTable && (
          <div className="mt-2 overflow-x-auto">
            <table className="w-full text-left text-xs tabular-nums">
              <thead>
                <tr className="border-b border-hairline text-muted">
                  <th className="py-1.5 pr-3 font-medium">Term</th>
                  <th className="py-1.5 pr-3 font-medium">Favorable</th>
                  <th className="py-1.5 pr-3 font-medium">Answered</th>
                  <th className="py-1.5 pr-3 font-medium">Response rate</th>
                  <th className="py-1.5 font-medium">Plausible range (% favorable)</th>
                </tr>
              </thead>
              <tbody>
                {points.map((p) => {
                  const [lo, hi] = wilson(p.favorable, p.n);
                  return (
                    <tr key={p.termId} className="border-b border-hairline text-ink-2">
                      <td className="py-1.5 pr-3">{p.label}</td>
                      <td className="py-1.5 pr-3">{p.favorable}</td>
                      <td className="py-1.5 pr-3">{p.n}</td>
                      <td className="py-1.5 pr-3">{p.responseRatePct}%</td>
                      <td className="py-1.5">
                        {Math.round(lo)}–{Math.round(hi)}%
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* context timeline: what changed each term (P10) */}
      <section className="rounded-lg border border-hairline bg-surface p-4">
        <h3 className="text-sm font-semibold text-ink">
          What changed each term
        </h3>
        <p className="mt-0.5 text-xs text-muted">
          Read the line above against these — format, class size, and response
          rate move ratings for reasons that have nothing to do with teaching.
        </p>
        <ol className="mt-3 space-y-2">
          {ordered.map((t) => (
            <li key={t.id} className="flex gap-3 text-xs">
              <span className="w-28 shrink-0 font-medium text-ink">
                {termLabel(t)}
              </span>
              <span className="text-ink-2">
                {t.modality} · {t.enrolled} enrolled ·{" "}
                {Math.round(responseRate(t) * 100)}% responded
                {t.contextNotes.length > 0 && (
                  <> · {t.contextNotes.join(" · ")}</>
                )}
              </span>
            </li>
          ))}
        </ol>
      </section>
    </div>
  );
}
