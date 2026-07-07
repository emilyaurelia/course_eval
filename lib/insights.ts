import type {
  CommentTheme,
  CourseSETData,
  LikertItem,
  Sentiment,
  StudentComment,
  Suggestion,
  TermOffering,
} from "./types";
import {
  consistentPatterns,
  defaultFeed,
  favorableShare,
  itemDirection,
  latestResponseFor,
  N_CAUTION,
  pooledStats,
  responsesFor,
  statsFor,
  termCaution,
  termLabel,
  type Direction,
  type ItemTermStats,
} from "./analytics";

/**
 * The insight layer: turns raw counts + tagged comments into ranked,
 * citation-carrying insight objects that the single-page layout renders.
 *
 * Everything here is RULE-GENERATED at render time (no LM), and every claim
 * carries an InsightCitation naming the exact question, the "X of N" count,
 * and the term it came from — plus short verbatim comment phrases where the
 * students' words corroborate the numbers (P12 transparency; P3 frequency
 * framing; P5 original words preserved).
 *
 * Hierarchy comes from an explicit significance score (see WEIGHTS below),
 * not from raw favorable share alone — so "most crucial first" reflects
 * depth of the gap, consistency across terms, direction, and how loudly the
 * comments echo it, all damped by sample size (small n never boosts rank).
 */

export type InsightKind = "strength" | "concern" | "improving";

export interface InsightCitation {
  itemId: string;
  /** Concise question wording for headers/chips. */
  itemShort: string;
  /** The verbatim prompt — always reachable via hover/drawer (P12). */
  itemFull: string;
  /** Frequency-framed count: `favorable` of `n` — never a mean (P3). */
  favorable: number;
  n: number;
  termId: string;
  termLabel: string;
  /** True when the count spans all selected terms (small-n fallback, P2). */
  pooled: boolean;
  /** How many selected terms asked this question. */
  termsAsked: number;
  direction: Direction;
  /** "trending down since Sp 2021" / "held in 5 of 6 terms" / null. */
  directionNote: string | null;
  /** Small-sample / response-rate caution for the cited term (P2). */
  caution: string | null;
}

export interface InsightQuote {
  commentId: string;
  /** Short excerpt of the student's original words, "…"-clipped. */
  phrase: string;
  termLabel: string;
  sentiment: Sentiment;
  /** Theme/sentiment provenance flag (P12). */
  autoTagged: boolean;
}

export interface Insight {
  id: string;
  kind: InsightKind;
  /** Significance score — the sort key for "most crucial first". */
  score: number;
  /** One concise sentence; numbers live in the citation, not here. */
  claim: string;
  citation: InsightCitation;
  quotes: InsightQuote[];
  /** Cross-link into the comments section, when a theme relates. */
  relatedThemeId?: string;
  /** Attached "ideas you could try" for concerns (P9). */
  suggestion?: Suggestion;
}

/** One row of section ③ — every question asked in the selected terms. */
export interface RankedItem {
  item: LikertItem;
  /** Distribution across all selected terms — what the bar shows. */
  pooled: ItemTermStats;
  /** Latest-term-scoped citation — what the row header cites. */
  citation: InsightCitation;
  kind: InsightKind | "middle";
  score: number;
}

/** One theme of section ④, ordered by how much it needs attention. */
export interface RankedTheme {
  theme: CommentTheme;
  total: number;
  positive: number;
  mixed: number;
  negative: number;
  score: number;
  representativeQuotes: InsightQuote[];
}

export interface CourseInsights {
  takeawayStrength: Insight | null;
  takeawayConcern: Insight | null;
  /** 2–4 further ranked insights, at least one strength when available. */
  secondary: Insight[];
  rankedItems: RankedItem[];
  rankedThemes: RankedTheme[];
  /** Non-steady items for the trends section's default + chips. */
  notableMovers: { itemId: string; itemShort: string; direction: Direction; score: number }[];
}

/* ------------------------------------------------------------------ */
/* Short-form prompts                                                   */
/* ------------------------------------------------------------------ */

/**
 * Curated short forms for high-traffic items whose prompts read awkwardly
 * when truncated. Everything else goes through the rule fallback below.
 */
const ITEM_SHORT_FORMS: Record<string, string> = {
  // UW summative + long Form-K prompts
  "uw-the-course-as-a-whole-was": "Course overall",
  "uw-the-course-content-was": "Course content",
  "uw-the-instructor-s-contribution-to-the-course-was": "Instructor contribution",
  "uw-the-instructor-s-effectiveness-in-teaching-the-subject": "Teaching effectiveness",
  "uw-the-effectiveness-of-this-remote-course-in-facilitating": "Remote-course effectiveness",
  "uw-the-course-was-integrated-with-the-rest-of": "Integration with curriculum",
  "uw-the-course-was-structured-to-facilitate-learning": "Structure for learning",
  "uw-amount-you-learned-in-the-course-was": "Amount learned",
  "uw-feedback-by-instructor-during-design-artistic-process-was": "Feedback during design process",
  "uw-feedback-from-visitors-outside-reviewers-was-valuable": "Feedback from outside reviewers",
  "uw-instructor-s-ability-to-present-alternative-explanations-when": "Alternative explanations",
  "uw-quality-of-questions-or-problems-raised-by-the": "Quality of questions raised",
  "uw-quality-of-questions-or-problems-raised-was": "Quality of questions raised",
  "uw-instructor-s-use-of-examples-and-illustrations-was": "Use of examples & illustrations",
  "uw-relevance-and-usefulness-of-course-content-were": "Relevance of course content",
  "uw-clarity-of-student-responsibilities-and-requirements-was": "Clarity of responsibilities",
  "uw-student-confidence-in-instructor-s-knowledge-was": "Confidence in instructor's knowledge",
  "uw-encouragement-given-students-to-express-themselves-was": "Encouragement to express themselves",
  "uw-availability-of-extra-help-when-needed-was": "Availability of extra help",
  "uw-instructor-s-interest-in-whether-students-learned-was": "Interest in whether students learned",
  "uw-conduciveness-of-class-atmosphere-to-student-learning-was": "Class atmosphere for learning",
  "uw-quality-helpfulness-of-instructor-feedback-was": "Quality of instructor feedback",
  "uw-evaluative-and-grading-techniques-tests-papers-projects-etc": "Grading techniques",
  "uw-the-instructor-created-an-atmosphere-of-engagement": "Atmosphere of engagement",
  "uw-the-instructor-stimulated-me-to-acquire-new-skills": "Stimulated acquiring new skills",
  "uw-the-instructor-encouraged-me-to-think-independently": "Encouraged independent thinking",
  // UW "this course helped you develop…" battery
  "uw-develop-your-oral-communication-presentation-skills": "Oral communication & presentation",
  "uw-develop-your-ability-to-express-your-ideas-in": "Expressing ideas in artistic/graphic form",
  "uw-develop-your-ability-to-work-in-fluid-or": "Working in ambiguous situations",
  "uw-develop-your-ability-to-provide-peer-critique": "Providing peer critique",
  "uw-practice-design-artistic-strategies-and-processes": "Design strategies & processes",
  "uw-integrate-apply-new-skills-and-knowledge-in-your": "Applying new skills in your work",
  "uw-apply-the-principles-of-past-work-of-others": "Applying principles of others' work",
  "uw-work-effectively-in-teams-to-complete-projects": "Working effectively in teams",
  // SMU FACETS items
  "smu-q01": "Preparation & organisation",
  "smu-q02": "Clarity & understandability",
  "smu-q03": "Stimulation of interest",
  "smu-q04": "Encouragement & openness",
  "smu-q05": "Availability & helpfulness",
  "smu-q06": "Presentation & speaking skills",
  "smu-q07": "Enthusiasm for the subject",
  "smu-q08": "Fairness",
  "smu-q09": "Concern for students",
  "smu-q10": "Learning experience",
  "smu-q11": "Clarity of objectives & requirements",
  "smu-q12": "Feedback quality & frequency",
  "smu-q13": "Course material quality",
  "smu-q14": "Assignments & projects",
  "smu-q15": "Participation & interactivity",
  "smu-q16": "Instructor overall",
  "smu-q17": "Course overall",
};

const FILLER_TAILS = [
  " in understanding course content",
  " to the course",
  " in this course",
  " in the course",
  " of the course",
  " by the instructor",
  " to assignments",
];

/** Concise question wording: curated map first, rule fallback second. */
export function shortPrompt(item: Pick<LikertItem, "id" | "prompt">): string {
  const curated = ITEM_SHORT_FORMS[item.id];
  if (curated) return curated;
  let s = item.prompt.trim().replace(/\.$/, "");
  s = s.replace(/\s+(was|were)( valuable)?$/i, "");
  if (/^The\s/i.test(s)) s = s.slice(4);
  for (const tail of FILLER_TAILS) {
    if (s.toLowerCase().endsWith(tail)) s = s.slice(0, -tail.length);
  }
  s = s.charAt(0).toUpperCase() + s.slice(1);
  if (s.length > 48) {
    const cut = s.slice(0, 48);
    s = cut.slice(0, cut.lastIndexOf(" ")) + "…";
  }
  return s;
}

/* ------------------------------------------------------------------ */
/* Significance scoring                                                 */
/* ------------------------------------------------------------------ */

/**
 * Weight rationale ("most crucial first", requirement 3):
 * - the gap itself (how far from favorable) carries the most weight;
 * - consistency across terms next — one bad term is weather, not climate (P10);
 * - direction rewards catching declines early / crediting momentum;
 * - comment corroboration adds the students' own voice as a tiebreaker.
 * All of it is damped by `confidence` so a tiny-n item can lose rank but
 * never gain it (P2/P3: small samples are anecdote, not signal).
 */
const WEIGHTS = {
  concern: { gap: 0.4, consistency: 0.25, direction: 0.2, comments: 0.15 },
  strength: { share: 0.45, consistency: 0.25, direction: 0.15, comments: 0.15 },
};

interface ScoredItem {
  item: LikertItem;
  pooled: ItemTermStats;
  share: number;
  /** Per-term stats, chronological, only terms that asked the item. */
  perTerm: ItemTermStats[];
  askedTerms: TermOffering[];
  lowTerms: number;
  highTerms: number;
  direction: Direction;
  earlyShare: number;
  lateShare: number;
  criticalCount: number;
  positiveCount: number;
  concernScore: number;
  strengthScore: number;
}

function scoreItems(
  data: CourseSETData,
  orderedTerms: TermOffering[],
  comments: StudentComment[]
): ScoredItem[] {
  const termIds = orderedTerms.map((t) => t.id);
  return data.items
    .map((item) => {
      const askedTerms = orderedTerms.filter(
        (t) => responsesFor(data, item.id, [t.id]).length > 0
      );
      if (askedTerms.length === 0) return null;
      const perTerm = askedTerms.map((t) =>
        statsFor(responsesFor(data, item.id, [t.id])[0], item.scaleValues)
      );
      const pooled = pooledStats(
        responsesFor(data, item.id, termIds),
        item.scaleValues
      );
      const share = favorableShare(pooled);
      const direction = itemDirection(perTerm);
      const lowTerms = perTerm.filter((s) => favorableShare(s) < 0.5).length;
      const highTerms = perTerm.filter((s) => favorableShare(s) >= 0.66).length;
      const half = Math.max(Math.floor(perTerm.length / 2), 1);
      const sliceShare = (s: ItemTermStats[]) =>
        s.reduce((a, b) => a + b.favorable, 0) /
        Math.max(s.reduce((a, b) => a + b.n, 0), 1);
      const earlyShare = sliceShare(perTerm.slice(0, half));
      const lateShare = sliceShare(perTerm.slice(-half));

      // Comment corroboration via themes cross-linked to this item.
      const relatedThemeIds = data.themes
        .filter((t) => t.relatedItemIds.includes(item.id))
        .map((t) => t.id);
      const inThemes = comments.filter((c) =>
        c.themeIds.some((tid) => relatedThemeIds.includes(tid))
      );
      const criticalCount = inThemes.filter((c) => c.sentiment === "negative").length;
      const positiveCount = inThemes.filter((c) => c.sentiment === "positive").length;

      const confidence = 0.5 + 0.5 * Math.min(pooled.n / 30, 1);
      const dirDown = direction === "declining" ? 1 : direction === "steady" ? 0.5 : 0;
      const dirUp = direction === "improving" ? 1 : direction === "steady" ? 0.5 : 0;
      const m = perTerm.length;
      const wc = WEIGHTS.concern;
      const ws = WEIGHTS.strength;
      const concernScore =
        confidence *
        (wc.gap * (1 - share) +
          wc.consistency * (lowTerms / m) +
          wc.direction * dirDown +
          wc.comments * Math.min(criticalCount / 5, 1));
      const strengthScore =
        confidence *
        (ws.share * share +
          ws.consistency * (highTerms / m) +
          ws.direction * dirUp +
          ws.comments * Math.min(positiveCount / 5, 1));

      return {
        item,
        pooled,
        share,
        perTerm,
        askedTerms,
        lowTerms,
        highTerms,
        direction,
        earlyShare,
        lateShare,
        criticalCount,
        positiveCount,
        concernScore,
        strengthScore,
      };
    })
    .filter((s): s is ScoredItem => s !== null);
}

/* ------------------------------------------------------------------ */
/* Citations, claims, quotes                                            */
/* ------------------------------------------------------------------ */

function directionNoteFor(
  kind: InsightKind | "middle",
  s: ScoredItem
): string | null {
  const m = s.perTerm.length;
  if (m <= 1) return null;
  if (m >= 4 && s.direction === "declining")
    return `trending down since ${termLabel(s.askedTerms[0])}`;
  if (m >= 4 && s.direction === "improving")
    return `climbing since ${termLabel(s.askedTerms[0])}`;
  if (kind === "concern") return `low in ${s.lowTerms} of ${m} terms`;
  if (kind === "strength" || kind === "improving")
    return `held in ${s.highTerms} of ${m} terms`;
  return null;
}

/**
 * Counts cite the latest selected term that asked the item; direction spans
 * all selected terms. If the latest term is tiny (n < N_CAUTION) the count
 * falls back to the pooled total so a citation never headlines an anecdote.
 */
function buildCitation(
  data: CourseSETData,
  s: ScoredItem,
  kind: InsightKind | "middle"
): InsightCitation {
  const latest = latestResponseFor(data, s.item.id, s.askedTerms);
  const usePooled = !latest || latest.stats.n < N_CAUTION;
  const base = {
    itemId: s.item.id,
    itemShort: shortPrompt(s.item),
    itemFull: s.item.prompt,
    termsAsked: s.perTerm.length,
    direction: s.direction,
    directionNote: directionNoteFor(kind, s),
  };
  if (usePooled) {
    return {
      ...base,
      favorable: s.pooled.favorable,
      n: s.pooled.n,
      termId: latest?.term.id ?? "",
      termLabel: `across ${s.perTerm.length} ${s.perTerm.length === 1 ? "term" : "terms"}`,
      pooled: true,
      caution:
        s.pooled.n < N_CAUTION
          ? `Only ${s.pooled.n} responses in total — treat as anecdote, not signal.`
          : null,
    };
  }
  return {
    ...base,
    favorable: latest.stats.favorable,
    n: latest.stats.n,
    termId: latest.term.id,
    termLabel: termLabel(latest.term),
    pooled: false,
    caution: termCaution(latest.term),
  };
}

/** One concise sentence; the numbers live in the citation line beneath it. */
function buildClaim(kind: InsightKind, s: ScoredItem): string {
  const short = shortPrompt(s.item);
  const m = s.perTerm.length;
  if (kind === "concern") {
    if (m === 1) return `Students rated ${lower(short)} low this term.`;
    if (s.direction === "improving")
      return `${short} is rated low, though it's already improving.`;
    if (s.direction === "declining" && m >= 4)
      return `Students consistently rate ${lower(short)} low — and it's been slipping.`;
    return `Students keep rating ${lower(short)} low across terms.`;
  }
  if (kind === "improving") {
    return `${short} is moving in the right direction — favorable answers rose from ~${Math.round(
      s.earlyShare * 100
    )}% to ~${Math.round(s.lateShare * 100)}% over the selected years.`;
  }
  if (m === 1) return `${short} stands out this term.`;
  return `${short} stands out as a consistent strength.`;
}

/** Lowercase the first word unless the prompt starts with a proper-ish noun. */
function lower(s: string): string {
  return s.charAt(0).toLowerCase() + s.slice(1);
}

const MIN_QUOTE_LENGTH = 20;

function clipPhrase(text: string): string {
  const t = text.trim().replace(/\s+/g, " ");
  const firstSentence = t.split(/(?<=[.!?])\s/)[0];
  if (firstSentence.length <= 90) return firstSentence.replace(/[.]$/, "");
  const cut = t.slice(0, 70);
  return cut.slice(0, Math.max(cut.lastIndexOf(" "), 40)) + "…";
}

function toQuote(c: StudentComment, terms: TermOffering[]): InsightQuote {
  const term = terms.find((t) => t.id === c.termId);
  return {
    commentId: c.id,
    phrase: clipPhrase(c.text),
    termLabel: term ? termLabel(term) : c.termId,
    sentiment: c.sentiment,
    autoTagged: c.autoTagged ?? false,
  };
}

/**
 * Short verbatim phrases corroborating an item, via its related themes.
 * Prefers the requested sentiment (falling back to "mixed"), the most
 * recent term, and shorter comments that quote well.
 */
export function extractQuotes(
  data: CourseSETData,
  itemId: string,
  terms: TermOffering[],
  sentiment: "negative" | "positive",
  max = 2
): InsightQuote[] {
  const termIds = terms.map((t) => t.id);
  const sortKeyOf = (c: StudentComment) =>
    terms.find((t) => t.id === c.termId)?.sortKey ?? 0;
  const relatedThemeIds = data.themes
    .filter((t) => t.relatedItemIds.includes(itemId))
    .map((t) => t.id);
  const pool = defaultFeed(data.comments)
    .filter(
      (c) =>
        termIds.includes(c.termId) &&
        c.text.trim().length >= MIN_QUOTE_LENGTH &&
        c.themeIds.some((tid) => relatedThemeIds.includes(tid))
    )
    .sort(
      (a, b) => sortKeyOf(b) - sortKeyOf(a) || a.text.length - b.text.length
    );
  const primary = pool.filter((c) => c.sentiment === sentiment);
  const fallback = pool.filter((c) => c.sentiment === "mixed");
  return [...primary, ...fallback].slice(0, max).map((c) => toQuote(c, terms));
}

/* ------------------------------------------------------------------ */
/* The derivation entry point                                           */
/* ------------------------------------------------------------------ */

export function deriveInsights(
  data: CourseSETData,
  termIds: string[],
  suggestions: Suggestion[]
): CourseInsights {
  const orderedTerms = data.terms
    .filter((t) => termIds.includes(t.id))
    .sort((a, b) => a.sortKey - b.sortKey);
  if (orderedTerms.length === 0) {
    return {
      takeawayStrength: null,
      takeawayConcern: null,
      secondary: [],
      rankedItems: [],
      rankedThemes: [],
      notableMovers: [],
    };
  }

  const comments = defaultFeed(data.comments).filter((c) =>
    termIds.includes(c.termId)
  );
  const scored = scoreItems(data, orderedTerms, comments);
  const { strengths, growth } = consistentPatterns(data, termIds);
  const strengthIds = new Set(strengths.map((p) => p.itemId));
  const growthIds = new Set(growth.map((p) => p.itemId));

  const kindOf = (s: ScoredItem): InsightKind | "middle" => {
    if (growthIds.has(s.item.id)) return "concern";
    if (strengthIds.has(s.item.id)) {
      // Added to strengths via the improving rule rather than the
      // high-in-most-terms rule → celebrate the momentum, not the level.
      const viaImproving =
        s.direction === "improving" &&
        s.highTerms < Math.ceil(s.perTerm.length * 0.6);
      return viaImproving ? "improving" : "strength";
    }
    return "middle";
  };

  const toInsight = (s: ScoredItem, kind: InsightKind): Insight => {
    const relatedTheme = data.themes.find((t) =>
      t.relatedItemIds.includes(s.item.id)
    );
    const suggestion =
      kind === "concern"
        ? suggestions.find((sg) => sg.relatedItemIds.includes(s.item.id))
        : undefined;
    return {
      id: `insight-${kind}-${s.item.id}`,
      kind,
      score: kind === "concern" ? s.concernScore : s.strengthScore,
      claim: buildClaim(kind, s),
      citation: buildCitation(data, s, kind),
      quotes: extractQuotes(
        data,
        s.item.id,
        orderedTerms,
        kind === "concern" ? "negative" : "positive",
        kind === "concern" ? 2 : 1
      ),
      relatedThemeId: relatedTheme?.id,
      suggestion,
    };
  };

  // --- Takeaway pair -------------------------------------------------
  const concernCandidates = scored
    .filter((s) => growthIds.has(s.item.id))
    .sort((a, b) => b.concernScore - a.concernScore);
  const strengthCandidates = scored
    .filter((s) => strengthIds.has(s.item.id))
    .sort((a, b) => b.strengthScore - a.strengthScore);

  const takeawayConcern = concernCandidates[0]
    ? toInsight(concernCandidates[0], "concern")
    : null;
  // The strength side never vanishes (P6): fall back to the item with the
  // highest favorable share overall when no consistent pattern qualifies.
  const strengthFallback = [...scored].sort((a, b) => b.share - a.share)[0];
  const takeawayStrengthSource = strengthCandidates[0] ?? strengthFallback;
  const takeawayStrength = takeawayStrengthSource
    ? toInsight(
        takeawayStrengthSource,
        kindOf(takeawayStrengthSource) === "improving" ? "improving" : "strength"
      )
    : null;

  // --- Secondary insights (2–4, concerns first, ≥1 strength when available) ---
  // Concern and strength scores come from different formulas, so they don't
  // compare across kinds: take the top of each list instead — remaining
  // concerns first (most crucial), then strengths, filling to 4 when one
  // side runs short.
  const usedIds = new Set(
    [takeawayConcern, takeawayStrength]
      .filter((i): i is Insight => i !== null)
      .map((i) => i.citation.itemId)
  );
  const remainingConcerns = concernCandidates
    .filter((s) => !usedIds.has(s.item.id))
    .map((s) => toInsight(s, "concern"));
  const remainingStrengths = strengthCandidates
    .filter((s) => !usedIds.has(s.item.id))
    .map((s) =>
      toInsight(s, kindOf(s) === "improving" ? "improving" : "strength")
    );
  const secondary = [
    ...remainingConcerns.slice(0, 2),
    ...remainingStrengths.slice(0, 2),
  ];
  if (secondary.length < 4) {
    const extras = [...remainingConcerns.slice(2), ...remainingStrengths.slice(2)];
    secondary.push(...extras.slice(0, 4 - secondary.length));
  }

  // --- Section ③: every asked item, concerns first by severity ---------
  const rankedItems: RankedItem[] = scored.map((s) => {
    const kind = kindOf(s);
    return {
      item: s.item,
      pooled: s.pooled,
      citation: buildCitation(data, s, kind),
      kind,
      score:
        kind === "concern"
          ? s.concernScore
          : kind === "middle"
            ? 0
            : s.strengthScore,
    };
  });
  const kindOrder = { concern: 0, improving: 1, strength: 1, middle: 2 } as const;
  rankedItems.sort((a, b) => {
    const ka = kindOrder[a.kind];
    const kb = kindOrder[b.kind];
    if (ka !== kb) return ka - kb;
    if (a.kind === "middle" && b.kind === "middle") {
      // Middle group: most borderline (lowest favorable share) first.
      return (
        favorableShare(a.pooled) - favorableShare(b.pooled)
      );
    }
    return b.score - a.score;
  });

  // --- Section ④: themes ranked by need for attention -----------------
  const topConcernIds = new Set(
    concernCandidates.slice(0, 3).map((s) => s.item.id)
  );
  const rankedThemes: RankedTheme[] = data.themes
    .map((theme) => {
      const inTheme = comments.filter((c) => c.themeIds.includes(theme.id));
      const positive = inTheme.filter((c) => c.sentiment === "positive").length;
      const mixed = inTheme.filter((c) => c.sentiment === "mixed").length;
      const negative = inTheme.filter((c) => c.sentiment === "negative").length;
      const linksToConcern = theme.relatedItemIds.some((id) =>
        topConcernIds.has(id)
      );
      const sortKeyOf = (c: StudentComment) =>
        orderedTerms.find((t) => t.id === c.termId)?.sortKey ?? 0;
      const quotable = inTheme
        .filter((c) => c.text.trim().length >= MIN_QUOTE_LENGTH)
        .sort(
          (a, b) => sortKeyOf(b) - sortKeyOf(a) || a.text.length - b.text.length
        );
      // One critical + one positive phrase when both exist — the theme in
      // the students' own words, both sides.
      const firstNegative = quotable.find((c) => c.sentiment === "negative");
      const firstPositive = quotable.find((c) => c.sentiment === "positive");
      const picks = [firstNegative, firstPositive].filter(
        (c): c is StudentComment => c !== undefined
      );
      const representativeQuotes = (
        picks.length > 0 ? picks : quotable.slice(0, 2)
      ).map((c) => toQuote(c, orderedTerms));
      return {
        theme,
        total: inTheme.length,
        positive,
        mixed,
        negative,
        score: 2 * negative + 1 * mixed + (linksToConcern ? 3 : 0),
        representativeQuotes,
      };
    })
    .filter((t) => t.total > 0)
    .sort((a, b) => b.score - a.score || b.total - a.total);

  // --- Section ②: notable movers ---------------------------------------
  const notableMovers = scored
    .filter((s) => s.direction !== "steady")
    .sort((a, b) => {
      // Declining first (ranked by concern), then improving (by strength).
      if (a.direction !== b.direction) return a.direction === "declining" ? -1 : 1;
      return a.direction === "declining"
        ? b.concernScore - a.concernScore
        : b.strengthScore - a.strengthScore;
    })
    .slice(0, 3)
    .map((s) => ({
      itemId: s.item.id,
      itemShort: shortPrompt(s.item),
      direction: s.direction,
      score: s.direction === "declining" ? s.concernScore : s.strengthScore,
    }));

  return {
    takeawayStrength,
    takeawayConcern,
    secondary,
    rankedItems,
    rankedThemes,
    notableMovers,
  };
}
