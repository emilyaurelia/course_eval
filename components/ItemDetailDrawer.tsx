"use client";

/**
 * The zoom-in layer for one Likert item (P4: score → distribution →
 * individual responses; every summary traceable to its basis).
 *
 * Default content is frequency-framed: a one-dot-per-student plot for the
 * most recent term plus small diverging bars per term (P3). Means, CIs and
 * SDs appear only in detailed mode (P11). Related comment themes cross-link
 * into the comments view — brushing-and-linking-lite (P4d).
 */
import { useEffect } from "react";
import type { CourseSETData, TermOffering } from "@/lib/types";
import { responsesFor, statsFor, termCaution, termLabel } from "@/lib/analytics";
import DivergingLikertBar, { LikertLegend } from "./charts/DivergingLikertBar";
import FrequencyDotPlot from "./charts/FrequencyDotPlot";
import CautionFlag from "./CautionFlag";
import ExplainThis from "./ExplainThis";

export default function ItemDetailDrawer({
  data,
  terms,
  itemId,
  detailLevel,
  onClose,
  onOpenTheme,
}: {
  data: CourseSETData;
  terms: TermOffering[];
  itemId: string;
  detailLevel: "simple" | "detailed";
  onClose: () => void;
  onOpenTheme: (themeId: string) => void;
}) {
  const item = data.items.find((i) => i.id === itemId);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  if (!item) return null;

  const ordered = [...terms].sort((a, b) => a.sortKey - b.sortKey);
  // The most recent term that actually asked this question — items can be
  // absent from terms where the evaluation form differed.
  const latest = [...ordered]
    .reverse()
    .find((t) => responsesFor(data, itemId, [t.id]).length > 0);
  const latestStats = latest
    ? statsFor(responsesFor(data, itemId, [latest.id])[0], item.scaleValues)
    : null;
  const latestCaution = latest ? termCaution(latest) : null;
  const relatedThemes = data.themes.filter((t) =>
    t.relatedItemIds.includes(itemId)
  );

  return (
    <div className="fixed inset-0 z-40" role="dialog" aria-modal="true" aria-label={item.prompt}>
      <button
        aria-label="Close details"
        onClick={onClose}
        className="absolute inset-0 bg-black/30"
      />
      <div className="absolute inset-y-0 right-0 w-full max-w-lg overflow-y-auto border-l border-hairline bg-page p-5 shadow-xl">
        <div className="flex items-start justify-between gap-3">
          <h2 className="text-base font-semibold text-ink">{item.prompt}</h2>
          <button
            onClick={onClose}
            className="rounded-md border border-hairline px-2 py-1 text-xs text-ink-2 hover:text-ink"
          >
            Close
          </button>
        </div>

        {latest && latestStats && (
          <section className="mt-4 rounded-lg border border-hairline bg-surface p-4">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-semibold text-ink">
                {termLabel(latest)} — every response
              </h3>
              <ExplainThis>
                Each dot is one student&apos;s answer — this is the entire
                dataset for this question, nothing summarized away. A handful of
                dots moving would visibly change the picture; that&apos;s the
                point: with classes this size, small shifts are ordinary.
              </ExplainThis>
            </div>
            {latestCaution && (
              <div className="mt-2">
                <CautionFlag message={latestCaution} />
              </div>
            )}
            <div className="mt-3 overflow-x-auto">
              <FrequencyDotPlot item={item} stats={latestStats} />
            </div>
            {detailLevel === "detailed" && (
              <p className="mt-2 text-[11px] tabular-nums text-muted">
                mean {latestStats.mean.toFixed(2)} ± {latestStats.ciHalf.toFixed(2)}{" "}
                (95% CI) · sd {latestStats.sd.toFixed(2)} · n {latestStats.n}
              </p>
            )}
          </section>
        )}

        <section className="mt-4 rounded-lg border border-hairline bg-surface p-4">
          <h3 className="text-sm font-semibold text-ink">Term by term</h3>
          <div className="mt-2 mb-3">
            <LikertLegend />
          </div>
          <ul className="space-y-3">
            {ordered.map((t) => {
              const rs = responsesFor(data, itemId, [t.id])[0];
              const caution = termCaution(t);
              const termChip = (
                <span className="font-medium text-ink">
                  {termLabel(t)}
                  {caution && (
                    <span
                      title={caution}
                      aria-label={caution}
                      className="ml-1"
                      style={{ color: "var(--flag-serious)" }}
                    >
                      △
                    </span>
                  )}
                </span>
              );
              if (!rs) {
                return (
                  <li key={t.id}>
                    <div className="flex items-baseline justify-between gap-2 text-xs">
                      {termChip}
                      <span className="text-muted">
                        not asked this term (different evaluation form)
                      </span>
                    </div>
                  </li>
                );
              }
              const stats = statsFor(rs, item.scaleValues);
              return (
                <li key={t.id}>
                  <div className="flex items-baseline justify-between gap-2 text-xs">
                    {termChip}
                    <span className="tabular-nums text-ink-2">
                      {stats.favorable} of {stats.n} favorable
                    </span>
                  </div>
                  <div className="mt-1">
                    <DivergingLikertBar
                      item={item}
                      stats={stats}
                      showCounts={detailLevel === "detailed"}
                    />
                  </div>
                </li>
              );
            })}
          </ul>
        </section>

        {relatedThemes.length > 0 && (
          <section className="mt-4 rounded-lg border border-hairline bg-surface p-4">
            <h3 className="text-sm font-semibold text-ink">
              What students said about this
            </h3>
            <p className="mt-0.5 text-xs text-muted">
              Comment themes related to this question — the numbers above in
              the students&apos; own words.
            </p>
            <div className="mt-2 flex flex-wrap gap-1.5">
              {relatedThemes.map((t) => (
                <button
                  key={t.id}
                  onClick={() => onOpenTheme(t.id)}
                  className="rounded-full border border-hairline px-3 py-1 text-xs text-ink-2 transition-colors hover:border-accent hover:text-ink"
                >
                  {t.label} →
                </button>
              ))}
            </div>
          </section>
        )}
      </div>
    </div>
  );
}
