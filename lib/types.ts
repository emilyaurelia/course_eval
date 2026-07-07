/**
 * Data model for multi-year SET data.
 *
 * Ground truth is always RAW RESPONSE COUNTS and VERBATIM COMMENTS — never
 * pre-computed averages. Every statistic in the UI is derived at render time,
 * which keeps uncertainty (n, response rate, spread) computable everywhere
 * (P2 "never lead with a headline average", P3 "show uncertainty",
 * P12 "transparency: disclose how numbers are computed").
 *
 * Scales are variable-length: institutions use 5-, 6-, or 7-point items.
 * Cross-item logic always uses top-2-box favorable / bottom-2-box unfavorable
 * shares, which are comparable across scale lengths; means are only ever shown
 * per-item on that item's native scale.
 */

export type Modality = "in-person" | "online" | "hybrid";

export interface TermOffering {
  id: string; // e.g. "sp2024", "ay2425t1" — unique within a course
  year: number; // display year
  term: string; // "Spring", "Autumn", "Term 1 (2024-25)", ...
  /**
   * YYYYMM of the term's start month — one number that orders quarters and
   * academic-year terms across institutions (WI21 → 202101, AU23 → 202309,
   * SMU 2024-25 Term 1 → 202408).
   */
  sortKey: number;
  modality: Modality;
  enrolled: number;
  respondents: number;
  /** Who taught this offering — may differ from the course's primary instructor. */
  instructor: string;
  /**
   * Confound annotations shown on the longitudinal view (P10): course/context
   * changes that should be read alongside any score movement.
   */
  contextNotes: string[];
  /** Provenance: the source report this offering was parsed from. */
  sourceFile?: string;
}

export type ItemCategory =
  | "Organization"
  | "Clarity"
  | "Feedback"
  | "Workload"
  | "Engagement"
  | "Climate"
  | "Overall";

export interface LikertItem {
  id: string;
  prompt: string;
  category: ItemCategory;
  /** Labels for each scale point, index 0 = LOWEST point. Length 5, 6, or 7. */
  scaleLabels: string[];
  /**
   * Native numeric value of each scale point (same order as scaleLabels).
   * Defaults to 1..L when absent; UW summative items are 0..5.
   */
  scaleValues?: number[];
}

export interface LikertResponseSet {
  itemId: string;
  termId: string;
  /** counts[k] = number of students choosing scale point k (lowest first). */
  counts: number[];
  /**
   * True when counts were reconstructed from published percentages × N
   * (UW reports print percentages, not raw counts) — exact to rounding.
   */
  reconstructed?: boolean;
}

/** UI grouping for open-ended questions across institutions. */
export type PromptGroup = "strengths" | "improvements" | "other";

export interface CommentPromptDef {
  id: string; // e.g. "uw-q-contributed", "smu-q18"
  /** The original question text, verbatim (P12). */
  label: string;
  group: PromptGroup;
}

export type Sentiment = "positive" | "mixed" | "negative";

export interface StudentComment {
  id: string;
  termId: string;
  /** References a CommentPromptDef on the course. */
  promptId: string;
  /** The student's original words — always preserved and reachable (P5, P12). */
  text: string;
  themeIds: string[];
  sentiment: Sentiment;
  /** True when themes/sentiment/flags came from the auto-tagging heuristic (P12). */
  autoTagged?: boolean;
  /**
   * Optional AI-reworded phrasing for harsh-but-substantive criticism.
   * Shown only when the instructor opts in, always labeled as AI-reworded,
   * and always one click from the original (P6 + P12; Shang et al. 2025).
   * In this prototype the paraphrases are mock; in production they come from
   * an LM pass (see README).
   */
  softened?: string;
  /**
   * Abusive / identity-focused comments are excluded from all default feeds
   * and held in a separately accessed, clearly labeled place (P7;
   * Heffernan 2023). They are never deleted — transparency without forced
   * exposure.
   */
  flagged?: { reason: "abusive" | "identity-focused"; note: string };
}

export interface CommentTheme {
  id: string;
  label: string;
  description: string;
  /** Likert items this theme most relates to — powers cross-linking (P4). */
  relatedItemIds: string[];
}

export interface CourseInfo {
  id: string; // e.g. "hcde313"
  code: string; // "HCDE 313"
  title: string;
  institution: string;
  /** Primary instructor shown in the header; individual terms may differ. */
  instructor: string;
}

/**
 * Everything the UI needs for one course across years. Deliberately
 * single-course: the only reference frame is this course's own history —
 * no peer averages, percentiles, or cross-course comparison (P8).
 */
export interface CourseSETData {
  course: CourseInfo;
  terms: TermOffering[]; // chronological by sortKey
  items: LikertItem[];
  responses: LikertResponseSet[];
  commentPrompts: CommentPromptDef[];
  comments: StudentComment[];
  themes: CommentTheme[];
}

/**
 * A "divergent" improvement suggestion (P9): one evidence-linked growth area,
 * several possible responses — options, never a single directive
 * (Shang et al. 2025 "divergent thinking"; Demszky et al. 2024 non-evaluative
 * specificity). Rule-generated from consistent patterns; in production,
 * derived from themes + item trends by an LM with the evidence links intact.
 */
export interface Suggestion {
  id: string;
  area: string;
  evidence: string;
  relatedItemIds: string[];
  relatedThemeIds: string[];
  options: { title: string; detail: string }[];
}
