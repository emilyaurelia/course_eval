import type {
  CourseSETData,
  LikertItem,
  LikertResponseSet,
  StudentComment,
  TermOffering,
} from "./types";

/**
 * All derived statistics live here, computed from raw counts at render time.
 * Small-sample flagging (P2), uncertainty (P3), and "within normal variation"
 * annotations (P3; Stark & Freishtat 2014) are part of the analytics layer so
 * every view applies them consistently.
 */

/** Caution thresholds per P2: response rate < 50% or n < 10. */
export const RESPONSE_RATE_CAUTION = 0.5;
export const N_CAUTION = 10;

export function responseRate(t: TermOffering): number {
  return t.respondents / t.enrolled;
}

/**
 * Display label for a term. SMU-style names ("Term 1 (2024-25)") already
 * carry their academic year; quarter names get the year appended.
 */
export function termLabel(t: Pick<TermOffering, "term" | "year">): string {
  return t.term.includes("(") ? t.term : `${t.term} ${t.year}`;
}

export function termCaution(t: TermOffering): string | null {
  const rr = responseRate(t);
  if (t.respondents < N_CAUTION)
    return `Only ${t.respondents} students responded — treat these numbers as anecdote, not signal.`;
  if (rr < RESPONSE_RATE_CAUTION)
    return `${Math.round(rr * 100)}% response rate — the ${t.respondents} students who answered may not represent the class. Interpret cautiously.`;
  return null;
}

export interface ItemTermStats {
  termId: string;
  counts: number[];
  n: number;
  mean: number;
  sd: number;
  /** 95% CI half-width of the mean (normal approx.) — expert view only. */
  ciHalf: number;
  /** Top-2 boxes — comparable across 5/6/7-point scales (frequency framing). */
  favorable: number;
  /** Bottom-2 boxes. */
  unfavorable: number;
}

/**
 * Stats on the item's native scale. `scaleValues` gives each point's numeric
 * value (lowest first); defaults to 1..L. UW summative items are 0..5.
 */
export function statsFor(
  rs: LikertResponseSet,
  scaleValues?: number[]
): ItemTermStats {
  const L = rs.counts.length;
  const value = (i: number) => scaleValues?.[i] ?? i + 1;
  const n = rs.counts.reduce((a, b) => a + b, 0);
  const mean =
    rs.counts.reduce((sum, count, i) => sum + count * value(i), 0) /
    Math.max(n, 1);
  const variance =
    rs.counts.reduce((sum, count, i) => sum + count * (value(i) - mean) ** 2, 0) /
    Math.max(n - 1, 1);
  const sd = Math.sqrt(variance);
  return {
    termId: rs.termId,
    counts: rs.counts,
    n,
    mean,
    sd,
    ciHalf: 1.96 * (sd / Math.sqrt(Math.max(n, 1))),
    favorable: (rs.counts[L - 2] ?? 0) + (rs.counts[L - 1] ?? 0),
    unfavorable: (rs.counts[0] ?? 0) + (rs.counts[1] ?? 0),
  };
}

/**
 * Human phrasing for the top-2-box share of an item, built from its own
 * scale labels ("answered Agree or Strongly agree", "rated Very Good or
 * Excellent") so no copy assumes an agree-scale.
 */
export function favorableLabel(item?: Pick<LikertItem, "scaleLabels">): string {
  if (!item || item.scaleLabels.length < 2) return "gave one of the top two ratings";
  const L = item.scaleLabels.length;
  const [hi2, hi1] = [item.scaleLabels[L - 2], item.scaleLabels[L - 1]];
  // Numeric-style labels ("(6)", "Always (7)") read better as plain numbers.
  const d2 = hi2.match(/(\d+)/)?.[1];
  const d1 = hi1.match(/(\d+)/)?.[1];
  if (d2 && d1) {
    const word = hi1.replace(/\s*\(?\d+\)?\s*/, "").trim();
    return `rated it ${d2} or ${d1}${word ? ` (${word})` : ""}`;
  }
  return /agree/i.test(hi1)
    ? `answered ${hi2} or ${hi1}`
    : `rated it ${hi2} or ${hi1}`;
}

export function responsesFor(
  data: CourseSETData,
  itemId: string,
  termIds?: string[]
): LikertResponseSet[] {
  return data.responses.filter(
    (r) => r.itemId === itemId && (!termIds || termIds.includes(r.termId))
  );
}

/** Top-2-box share of an item's stats — the cross-scale comparison unit. */
export function favorableShare(s: ItemTermStats): number {
  return s.favorable / Math.max(s.n, 1);
}

/**
 * The most recent term (among the given ones) that actually asked this
 * question — items can be absent from terms where the evaluation form
 * differed. Used wherever a count is cited "as of" the latest offering.
 */
export function latestResponseFor(
  data: CourseSETData,
  itemId: string,
  terms: TermOffering[]
): { term: TermOffering; stats: ItemTermStats } | null {
  const item = data.items.find((i) => i.id === itemId);
  const ordered = [...terms].sort((a, b) => b.sortKey - a.sortKey);
  for (const t of ordered) {
    const rs = responsesFor(data, itemId, [t.id])[0];
    if (rs) return { term: t, stats: statsFor(rs, item?.scaleValues) };
  }
  return null;
}

/**
 * Pooled distribution across a set of terms (used by the overview).
 * Returns zero-stats for an empty set — items can be absent from some terms
 * when the evaluation form changed between offerings.
 */
export function pooledStats(
  sets: LikertResponseSet[],
  scaleValues?: number[]
): ItemTermStats {
  const L = sets[0]?.counts.length ?? 5;
  const counts = sets.reduce<number[]>(
    (acc, s) => acc.map((v, i) => v + (s.counts[i] ?? 0)),
    new Array(L).fill(0)
  );
  return statsFor({ itemId: "pooled", termId: "pooled", counts }, scaleValues);
}

/**
 * Is the difference between two term means distinguishable from noise?
 * Two-SE rule on the difference. Used to annotate trend charts with
 * "within normal variation" instead of letting point-to-point wiggles read
 * as real change (P3; Hofman et al. 2020).
 */
export function isWithinNoise(a: ItemTermStats, b: ItemTermStats): boolean {
  const se = Math.sqrt(
    (a.sd * a.sd) / Math.max(a.n, 1) + (b.sd * b.sd) / Math.max(b.n, 1)
  );
  return Math.abs(a.mean - b.mean) < 2 * se;
}

/**
 * Multi-term direction for an item, judged on favorable share over the most
 * recent 3 terms vs the earliest 3 — coarse on purpose. Single-term jumps are
 * never reported as trends (P10; base patterns on consistency, not one term).
 */
export type Direction = "improving" | "steady" | "declining";

export function itemDirection(stats: ItemTermStats[]): Direction {
  if (stats.length < 4) return "steady";
  const share = (s: ItemTermStats[]) =>
    s.reduce((a, b) => a + b.favorable, 0) / Math.max(s.reduce((a, b) => a + b.n, 0), 1);
  const half = Math.floor(stats.length / 2);
  const early = share(stats.slice(0, half));
  const late = share(stats.slice(-half));
  if (late - early > 0.08) return "improving";
  if (early - late > 0.08) return "declining";
  return "steady";
}

/** Comments with flagged content excluded — the only feed most views see (P7). */
export function defaultFeed(comments: StudentComment[]): StudentComment[] {
  return comments.filter((c) => !c.flagged);
}

export function flaggedFeed(comments: StudentComment[]): StudentComment[] {
  return comments.filter((c) => c.flagged);
}

export interface ThemeTermStats {
  termId: string;
  positive: number;
  mixed: number;
  negative: number;
  total: number;
}

export function themeStats(
  comments: StudentComment[],
  themeId: string,
  termIds: string[]
): ThemeTermStats[] {
  return termIds.map((termId) => {
    const inTheme = defaultFeed(comments).filter(
      (c) => c.termId === termId && c.themeIds.includes(themeId)
    );
    return {
      termId,
      positive: inTheme.filter((c) => c.sentiment === "positive").length,
      mixed: inTheme.filter((c) => c.sentiment === "mixed").length,
      negative: inTheme.filter((c) => c.sentiment === "negative").length,
      total: inTheme.length,
    };
  });
}

/**
 * Strengths = items with consistently high favorable share across the selected
 * terms; growth areas = consistently low. "Consistently" means the pattern
 * holds in a majority of terms — one bad (or good) term never defines either
 * list (P6, P10; lit-review implication f).
 */
export interface PatternedItem {
  itemId: string;
  favorableShare: number;
  direction: Direction;
  termsHeld: number;
  termsTotal: number;
}

export function consistentPatterns(
  data: CourseSETData,
  termIds: string[]
): { strengths: PatternedItem[]; growth: PatternedItem[] } {
  const strengths: PatternedItem[] = [];
  const growth: PatternedItem[] = [];
  for (const item of data.items) {
    const sets = responsesFor(data, item.id, termIds);
    const perTerm = sets.map((s) => statsFor(s, item.scaleValues));
    const pooled = pooledStats(sets, item.scaleValues);
    const share = pooled.favorable / Math.max(pooled.n, 1);
    const direction = itemDirection(perTerm);
    const highTerms = perTerm.filter((s) => s.favorable / Math.max(s.n, 1) >= 0.66).length;
    const lowTerms = perTerm.filter((s) => s.favorable / Math.max(s.n, 1) < 0.5).length;
    const base = {
      itemId: item.id,
      favorableShare: share,
      direction,
      termsTotal: perTerm.length,
    };
    if (highTerms >= Math.ceil(perTerm.length * 0.6)) {
      strengths.push({ ...base, termsHeld: highTerms });
    } else if (lowTerms >= Math.ceil(perTerm.length * 0.6)) {
      growth.push({ ...base, termsHeld: lowTerms });
    } else if (direction === "improving" && share >= 0.55) {
      // An improving pattern is a strength worth celebrating even if the
      // early terms were weak (P6: enable celebration of progress).
      strengths.push({ ...base, termsHeld: highTerms });
    }
  }
  strengths.sort((a, b) => b.favorableShare - a.favorableShare);
  growth.sort((a, b) => a.favorableShare - b.favorableShare);
  return { strengths, growth };
}
