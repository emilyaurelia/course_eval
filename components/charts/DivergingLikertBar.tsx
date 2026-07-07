"use client";

/**
 * Diverging stacked bar for one Likert item, centered between the favorable
 * and unfavorable halves — the recommended form for ordered share (dataviz
 * choosing-a-form; brief implication c: full distributions, never bare
 * means). Poles are the validated diverging pair (blue = favorable, red =
 * unfavorable); intermediate steps come from each pole's own ramp.
 *
 * Works for any scale length: odd scales straddle the neutral middle across
 * the center line; even scales (e.g. UW's 6-point Excellent…Very Poor) split
 * cleanly with no neutral band.
 *
 * Mark specs per the dataviz method: 16px-thick bar, 2px surface gaps
 * between segments (never borders), recessive center hairline.
 */
import type { LikertItem } from "@/lib/types";
import type { ItemTermStats } from "@/lib/analytics";
import { divergingColors } from "@/lib/palette";

export default function DivergingLikertBar({
  item,
  stats,
  showCounts = false,
}: {
  item: LikertItem;
  stats: ItemTermStats;
  /** Detailed mode: annotate segment counts in the tooltip line below. */
  showCounts?: boolean;
}) {
  const { counts, n } = stats;
  if (n === 0) return <p className="text-xs text-muted">No responses.</p>;

  const L = counts.length;
  const half = Math.floor(L / 2);
  const colors = divergingColors(L);

  // Width unit: share of all respondents, as % of one half-container — a
  // side holding 100% of responses spans its full half of the bar.
  const pct = (c: number) => (c / n) * 100;

  const leftSegs = counts
    .slice(0, half)
    .map((c, i) => ({ c, color: colors[i], label: item.scaleLabels[i] }));
  const rightSegs = counts
    .slice(L - half)
    .map((c, i) => ({
      c,
      color: colors[L - half + i],
      label: item.scaleLabels[L - half + i],
    }));
  if (L % 2 === 1) {
    // Neutral middle straddles the center line, half on each side.
    leftSegs.push({
      c: counts[half] / 2,
      color: colors[half],
      label: item.scaleLabels[half],
    });
    rightSegs.unshift({
      c: counts[half] / 2,
      color: colors[half],
      label: item.scaleLabels[half],
    });
  }

  const title = counts
    .map((c, i) => `${item.scaleLabels[i]}: ${c}`)
    .join(" · ");

  return (
    <div>
      <div className="relative h-4 w-full" title={title} role="img" aria-label={`${item.prompt} — ${title}`}>
        {/* center line = the favorable/unfavorable boundary reference */}
        <div className="absolute inset-y-0 left-1/2 w-px bg-hairline" aria-hidden />
        <div className="absolute inset-y-0 left-0 flex w-1/2 justify-end gap-[2px]" aria-hidden>
          {leftSegs.map(
            (s, i) =>
              s.c > 0 && (
                <div
                  key={i}
                  style={{ width: `${pct(s.c)}%`, background: s.color }}
                  className={i === 0 ? "rounded-l" : ""}
                />
              )
          )}
        </div>
        <div className="absolute inset-y-0 left-1/2 flex w-1/2 gap-[2px]" aria-hidden>
          {rightSegs.map(
            (s, i) =>
              s.c > 0 && (
                <div
                  key={i}
                  style={{ width: `${pct(s.c)}%`, background: s.color }}
                  className={i === rightSegs.length - 1 ? "rounded-r" : ""}
                />
              )
          )}
        </div>
      </div>
      {showCounts && (
        <p className="mt-1 text-[11px] tabular-nums text-muted">{title}</p>
      )}
    </div>
  );
}

/**
 * Shared legend for the diverging encoding — rendered once per view.
 * Directional rather than per-point: one view can mix 5/6/7-point items,
 * so exact point labels live on each bar's hover title / counts line.
 */
export function LikertLegend() {
  const key = (color: string, label: string) => (
    <span className="inline-flex items-center gap-1">
      <span className="h-2.5 w-2.5 rounded-sm" style={{ background: color }} aria-hidden />
      {label}
    </span>
  );
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] text-ink-2">
      {key("var(--diverge-neg)", "Least favorable")}
      {key("var(--diverge-neg-soft)", "")}
      {key("var(--diverge-mid)", "Neutral / middle")}
      {key("var(--diverge-pos-soft)", "")}
      {key("var(--diverge-pos)", "Most favorable")}
      <span className="text-muted">— hover a bar for each answer's exact label and count</span>
    </div>
  );
}
