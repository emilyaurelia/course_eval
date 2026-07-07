import type { ItemCategory } from "../../lib/types";

/**
 * Canonical item metadata for both institutions.
 *
 * UW items are identified by prompt text (the same prompt on different
 * evaluation forms is the same item, which is what lets trend views chart an
 * item across terms even when the form changed in between). Categories come
 * from ordered keyword rules; the ingest report lists every item → category
 * assignment for human review.
 *
 * SMU FACETS has a fixed bank of 17 numbered questions.
 */

/* ---------------------------------- UW ---------------------------------- */

export const UW_SUMMATIVE_PROMPTS = [
  "The course as a whole was",
  "The course content was",
  "The instructor's contribution to the course was",
  "The instructor's effectiveness in teaching the subject matter was",
];

/**
 * Prompt aliases: form variants of the same underlying item are merged so
 * trend views chart one continuous series (e.g. the COVID-era remote form
 * rephrased the first summative item).
 */
export const UW_PROMPT_ALIASES: Record<string, string> = {
  "The remote learning course as a whole was": "The course as a whole was",
};

/** 6-point Excellent..Very Poor scale printed as (5)..(0). Lowest first. */
export const UW_SIX_POINT_LABELS = [
  "Very Poor",
  "Poor",
  "Fair",
  "Good",
  "Very Good",
  "Excellent",
];
export const UW_SIX_POINT_VALUES = [0, 1, 2, 3, 4, 5];

/** Form K frequency items: 7-point Always..Never printed as (7)..(1). */
export const UW_FREQUENCY_LABELS = [
  "Never (1)",
  "(2)",
  "(3)",
  "About half (4)",
  "(5)",
  "(6)",
  "Always (7)",
];

/** Form K "how well did this course help you" items: 7-point. */
export const UW_HELP_LABELS = [
  "Not at all (1)",
  "(2)",
  "(3)",
  "Moderate (4)",
  "(5)",
  "(6)",
  "Very much (7)",
];

/**
 * Ordered category rules for UW prompts — first match wins. Summative items
 * are categorized as "Overall" by section, before these rules run.
 */
const UW_CATEGORY_RULES: [RegExp, ItemCategory][] = [
  [/reasonableness of assigned work|workload|amount of (work|effort)/i, "Workload"],
  [/feedback|timeliness of instructor response|answers to student questions|evaluative and grading/i, "Feedback"],
  [
    /organiz|integrated with the rest|structured to facilitate|use of class time|responsibilities and requirements|clarity of course objectives|preparation for class|materials online|instructor's preparation/i,
    "Organization",
  ],
  [
    /atmosphere of engagement|interest level|enthusiasm|stimulated|discussion|participat|think independently|creativity|engagement/i,
    "Engagement",
  ],
  [
    /develop your|develop and use|practice design|integrate & apply|apply the principles|work effectively in teams|new skills|self-critique|peer critique/i,
    "Engagement",
  ],
  [
    /openness|encouragement given|express themselves|confidence in instructor|availability of extra help|interest in whether students learned|conduciveness|atmosphere/i,
    "Climate",
  ],
  [
    /clarity|clear|explanation|explain|voice|examples and illustrations|understand|amount you learned|relevance and usefulness|effectiveness of this remote course|remote course|quality of questions/i,
    "Clarity",
  ],
];

export function categorizeUwPrompt(prompt: string): ItemCategory | null {
  for (const [re, cat] of UW_CATEGORY_RULES) {
    if (re.test(prompt)) return cat;
  }
  return null;
}

/** Stable id from a prompt: same prompt text → same item across terms/forms. */
export function slugId(prefix: string, text: string): string {
  return (
    prefix +
    "-" +
    text
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .split("-")
      .slice(0, 8)
      .join("-")
  );
}

/** UW open-ended question → prompt group. */
export function uwPromptGroup(
  question: string
): "strengths" | "improvements" | "other" {
  if (/contributed most to your learning/i.test(question)) return "strengths";
  if (/detracted from your learning/i.test(question)) return "improvements";
  if (/suggestions.*improv/i.test(question)) return "improvements";
  return "other";
}

/* ---------------------------------- SMU --------------------------------- */

export const SMU_SCALE_LABELS = [
  "Extremely poor",
  "Very poor",
  "Poor",
  "Neutral",
  "Good",
  "Very good",
  "Excellent",
];

export const SMU_QUESTIONS: { prompt: string; category: ItemCategory }[] = [
  { prompt: "Instructor's preparation and organisation", category: "Organization" },
  { prompt: "Instructor's clarity and understandability", category: "Clarity" },
  { prompt: "Instructor's stimulation of interest in content", category: "Engagement" },
  { prompt: "Instructor's encouragement and openness", category: "Climate" },
  { prompt: "Instructor's availability and helpfulness", category: "Climate" },
  { prompt: "Instructor's presentation and speaking skills", category: "Clarity" },
  { prompt: "Instructor's enthusiasm for the subject", category: "Engagement" },
  { prompt: "Instructor's fairness", category: "Climate" },
  { prompt: "Instructor's concern for students", category: "Climate" },
  { prompt: "The learning experience in this course", category: "Overall" },
  { prompt: "The clarity of objectives and requirements", category: "Organization" },
  { prompt: "Quality and frequency of feedback", category: "Feedback" },
  { prompt: "Quality and value of the course material", category: "Organization" },
  { prompt: "Quality and usefulness of course assignments/projects", category: "Organization" },
  { prompt: "Degree to which the course was participative and interactive", category: "Engagement" },
  { prompt: "Overall rating of the instructor", category: "Overall" },
  { prompt: "Overall rating of the course", category: "Overall" },
];

export function smuItemId(questionNumber: number): string {
  return `smu-q${String(questionNumber).padStart(2, "0")}`;
}

/** SMU Section III sub-questions → prompt defs. */
export const SMU_COMMENT_PROMPTS: {
  id: string;
  match: RegExp;
  label: string;
  group: "strengths" | "improvements";
}[] = [
  {
    id: "smu-q18a",
    match: /what are the strengths of the instructor/i,
    label: "What are the strengths of the instructor's teaching?",
    group: "strengths",
  },
  {
    id: "smu-q18b",
    match: /suggestions do you have to improve the instructor/i,
    label: "What suggestions do you have to improve the instructor's teaching?",
    group: "improvements",
  },
  {
    id: "smu-q19a",
    match: /elements of the course most contributed/i,
    label: "What elements of the course most contributed to your learning?",
    group: "strengths",
  },
  {
    id: "smu-q19b",
    match: /suggestions do you have to improve the course/i,
    label: "What suggestions do you have to improve the course?",
    group: "improvements",
  },
];
