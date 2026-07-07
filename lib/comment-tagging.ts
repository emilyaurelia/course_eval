import type {
  CommentTheme,
  ItemCategory,
  LikertItem,
  PromptGroup,
  StudentComment,
} from "./types";

/**
 * Placeholder comment tagging shared by the CSV upload path and the offline
 * PDF ingest pipeline — a deliberately simple KEYWORD HEURISTIC standing where
 * the production NLP/LM pass goes (see README "Plugging in open-text
 * analysis"). Comments processed here are labeled `autoTagged` in the UI data
 * (P12: transparency about machine processing).
 */

/**
 * Shared theme registry. `relatedCategories` is resolved to concrete
 * `relatedItemIds` per course at ingest time (different institutions have
 * different item sets, but categories are stable).
 */
export const SHARED_THEMES: (Omit<CommentTheme, "relatedItemIds"> & {
  relatedCategories: ItemCategory[];
})[] = [
  {
    id: "t-clarity",
    label: "Lecture clarity & examples",
    description: "How understandable lectures were; requests for worked examples.",
    relatedCategories: ["Clarity"],
  },
  {
    id: "t-feedback",
    label: "Grading & feedback turnaround",
    description: "Speed and usefulness of feedback on assignments and exams.",
    relatedCategories: ["Feedback"],
  },
  {
    id: "t-workload",
    label: "Workload & pacing",
    description: "Amount and pacing of assigned work.",
    relatedCategories: ["Workload"],
  },
  {
    id: "t-materials",
    label: "Course materials & resources",
    description: "Slides, recordings, readings, practice problems.",
    relatedCategories: ["Organization", "Clarity"],
  },
  {
    id: "t-support",
    label: "Approachability & support",
    description: "Office hours, responsiveness, feeling supported and welcome.",
    relatedCategories: ["Climate"],
  },
  {
    id: "t-assess",
    label: "Exams & assessments",
    description: "Fairness, format, and alignment of exams, quizzes, and projects.",
    relatedCategories: ["Organization", "Workload"],
  },
  {
    id: "t-engagement",
    label: "In-class engagement",
    description: "Discussions, polls, debates — how alive class sessions felt.",
    relatedCategories: ["Engagement"],
  },
];

/** Materialize the shared themes for a course's concrete item set. */
export function themesForItems(items: LikertItem[]): CommentTheme[] {
  return SHARED_THEMES.map(({ relatedCategories, ...theme }) => ({
    ...theme,
    relatedItemIds: items
      .filter((it) => relatedCategories.includes(it.category))
      .map((it) => it.id),
  }));
}

const THEME_KEYWORDS: [string, RegExp][] = [
  ["t-feedback", /feedback|grading|graded|rubric|return(ed)? (our|the|my)|turnaround/i],
  ["t-clarity", /lecture|clear|clarity|explain|example|understand|confus/i],
  ["t-workload", /workload|too much work|pacing|pace|time-consuming|hours|crunch|fast pace|heavy/i],
  ["t-materials", /slide|material|recording|textbook|reading|practice problem|packet|resource/i],
  ["t-support", /office hour|approachable|supportive|support|welcom|email|respond|care|helpful|available/i],
  ["t-assess", /exam|quiz|midterm|final|test|assessment|project|assignment/i],
  ["t-engagement", /discussion|engag|poll|debate|participat|interactive|stimulating/i],
];

const POSITIVE_WORDS =
  /great|love|excellent|amazing|best|helpful|clear|supportive|fun|engaging|fair|gold|fantastic|appreciat|enjoy|valuable|interesting|stimulating/i;
const NEGATIVE_WORDS =
  /slow|late|too much|hard to|confusing|unclear|frustrat|boring|unfair|stress|waste|worst|disorganized|difficult to|unengaging|embarrass/i;

/** Crude abuse/identity screen — production must use a real classifier with
 *  human review (P7); this only exists so ingested data flows through the
 *  same segregation path. */
const FLAG_PATTERN =
  /ugly|clothes|dress|cardigan|accent|go back to|hate (her|him|them)|bitch|idiot|stupid (woman|man|cow)/i;

export function tagComment(
  text: string,
  group: PromptGroup
): Pick<StudentComment, "themeIds" | "sentiment" | "flagged" | "autoTagged"> {
  const themeIds = THEME_KEYWORDS.filter(([, re]) => re.test(text)).map(
    ([id]) => id
  );
  const pos = POSITIVE_WORDS.test(text);
  const neg = NEGATIVE_WORDS.test(text);
  const sentiment =
    pos && !neg
      ? "positive"
      : neg && !pos
        ? "negative"
        : pos && neg
          ? "mixed"
          : group === "strengths"
            ? "positive"
            : "mixed";
  const flagged = FLAG_PATTERN.test(text)
    ? {
        reason: "identity-focused" as const,
        note: "Auto-flagged by a heuristic screen — review before unflagging.",
      }
    : undefined;
  return { themeIds, sentiment, flagged, autoTagged: true };
}
