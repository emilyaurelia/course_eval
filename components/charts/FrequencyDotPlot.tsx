"use client";

/**
 * Frequency-framed distribution: one dot per student, grouped by scale point.
 * Chosen over error bars / CIs because frequency encodings are read far more
 * accurately by non-experts (P3; Kay et al. 2016 quantile dotplots;
 * Correll & Gleicher 2014 "error bars considered harmful"). "14 people chose
 * Agree" is the whole encoding — nothing to misread as a hard bound.
 *
 * Marks: ≥8px dots with a 2px surface ring (dataviz mark spec); counts are
 * direct-labeled at the row end (selective labeling — one number per row).
 */
import type { LikertItem } from "@/lib/types";
import type { ItemTermStats } from "@/lib/analytics";
import { divergingColors } from "@/lib/palette";

const DOT = 9; // px diameter (≥ 8px per mark spec)
const GAP = 3;
const PER_ROW = 15;

export default function FrequencyDotPlot({
  item,
  stats,
}: {
  item: LikertItem;
  stats: ItemTermStats;
}) {
  // Neutral dots need to be visible on the surface, unlike the bar's wash.
  const colors = divergingColors(
    item.scaleLabels.length,
    "var(--diverge-mid-strong, var(--baseline))"
  );

  return (
    <div className="space-y-1.5" role="img" aria-label={`${item.prompt}: ${stats.counts.map((c, i) => `${c} chose ${item.scaleLabels[i]}`).join(", ")}`}>
      {item.scaleLabels.map((label, i) => {
        const count = stats.counts[i];
        const rows = Math.max(1, Math.ceil(count / PER_ROW));
        return (
          <div key={label} className="flex items-center gap-2 text-xs">
            <span className="w-32 shrink-0 text-right text-ink-2">{label}</span>
            <svg
              width={PER_ROW * (DOT + GAP)}
              height={rows * (DOT + GAP)}
              className="shrink-0"
              aria-hidden
            >
              {Array.from({ length: count }).map((_, d) => (
                <circle
                  key={d}
                  cx={(d % PER_ROW) * (DOT + GAP) + DOT / 2 + 1}
                  cy={Math.floor(d / PER_ROW) * (DOT + GAP) + DOT / 2 + 1}
                  r={DOT / 2}
                  fill={colors[i]}
                  stroke="var(--surface-1)"
                  strokeWidth={2}
                />
              ))}
            </svg>
            {/* direct label: the count, in text ink (text never wears the data color) */}
            <span className="tabular-nums text-ink-2">{count}</span>
          </div>
        );
      })}
      <p className="pl-32 text-[11px] text-muted">
        Each dot is one student ({stats.n} answered this question).
      </p>
    </div>
  );
}
