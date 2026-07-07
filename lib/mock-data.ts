import type {
  CommentPromptDef,
  CourseSETData,
  LikertItem,
  LikertResponseSet,
  StudentComment,
  CommentTheme,
  Suggestion,
  TermOffering,
} from "./types";

/**
 * Realistic mock SET data: one course, six Fall offerings (2020–2025), eight
 * Likert items, ~45 open-text comments. The narrative built into the numbers:
 *
 *  - Approachability & engagement: consistently high (strengths, P6).
 *  - Clarity: weak in the online years, clearly improving after worked-example
 *    sessions were introduced in 2024 (a celebratable trend, P6/P10).
 *  - Feedback timeliness: the persistent multi-term gap (P9 evidence).
 *  - Workload: a 2022 dip when the team project was added (confound, P10).
 *  - Fall 2023: a low response rate term (28%) that must carry caution flags
 *    everywhere (P2/P3; He & Freeman 2021).
 *  - Two flagged comments (identity-focused / abusive) segregated from the
 *    default feeds (P7; Heffernan 2023).
 */

const INSTRUCTOR = "Dr. J. Morgan";

const terms: TermOffering[] = [
  {
    id: "f2020",
    year: 2020,
    term: "Fall",
    sortKey: 202009,
    modality: "online",
    enrolled: 92,
    respondents: 41,
    instructor: INSTRUCTOR,
    contextNotes: ["Moved fully online (pandemic)", "Synchronous Zoom lectures"],
  },
  {
    id: "f2021",
    year: 2021,
    term: "Fall",
    sortKey: 202109,
    modality: "hybrid",
    enrolled: 88,
    respondents: 47,
    instructor: INSTRUCTOR,
    contextNotes: ["Hybrid delivery", "Recorded lectures added"],
  },
  {
    id: "f2022",
    year: 2022,
    term: "Fall",
    sortKey: 202209,
    modality: "in-person",
    enrolled: 95,
    respondents: 52,
    instructor: INSTRUCTOR,
    contextNotes: ["Back in person", "Semester-long team project added"],
  },
  {
    id: "f2023",
    year: 2023,
    term: "Fall",
    sortKey: 202309,
    modality: "in-person",
    enrolled: 110,
    respondents: 31,
    instructor: INSTRUCTOR,
    contextNotes: [
      "Largest enrollment to date",
      "Evaluation window shortened by registrar",
    ],
  },
  {
    id: "f2024",
    year: 2024,
    term: "Fall",
    sortKey: 202409,
    modality: "in-person",
    enrolled: 104,
    respondents: 58,
    instructor: INSTRUCTOR,
    contextNotes: ["Weekly worked-example sessions introduced"],
  },
  {
    id: "f2025",
    year: 2025,
    term: "Fall",
    sortKey: 202509,
    modality: "in-person",
    enrolled: 98,
    respondents: 54,
    instructor: INSTRUCTOR,
    contextNotes: ["New TA team (3 TAs)", "Rubric-based grading piloted"],
  },
];

const scale: LikertItem["scaleLabels"] = [
  "Strongly disagree",
  "Disagree",
  "Neutral",
  "Agree",
  "Strongly agree",
];

const items: LikertItem[] = [
  { id: "org", prompt: "The course was well organized.", category: "Organization", scaleLabels: scale },
  { id: "clarity", prompt: "The instructor explained concepts clearly.", category: "Clarity", scaleLabels: scale },
  { id: "feedback", prompt: "I received timely, useful feedback on my work.", category: "Feedback", scaleLabels: scale },
  { id: "workload", prompt: "The workload was manageable for the credit hours.", category: "Workload", scaleLabels: scale },
  { id: "engage", prompt: "Class sessions kept me engaged.", category: "Engagement", scaleLabels: scale },
  { id: "approach", prompt: "The instructor was approachable and supportive.", category: "Climate", scaleLabels: scale },
  { id: "inclusive", prompt: "I felt comfortable asking questions in this course.", category: "Climate", scaleLabels: scale },
  { id: "learning", prompt: "I understand the material better because of this course.", category: "Clarity", scaleLabels: scale },
];

// counts[k] = students choosing scale point k+1 (1=strongly disagree … 5=strongly agree)
const countsByItem: Record<string, Record<string, [number, number, number, number, number]>> = {
  org: {
    f2020: [1, 2, 6, 17, 15],
    f2021: [1, 2, 7, 19, 18],
    f2022: [1, 3, 8, 21, 19],
    f2023: [0, 2, 5, 13, 11],
    f2024: [1, 2, 7, 24, 24],
    f2025: [0, 2, 7, 22, 23],
  },
  clarity: {
    f2020: [4, 8, 12, 11, 6],
    f2021: [3, 8, 14, 14, 8],
    f2022: [3, 7, 13, 18, 11],
    f2023: [1, 4, 8, 11, 7],
    f2024: [1, 4, 10, 23, 20],
    f2025: [1, 3, 9, 21, 20],
  },
  feedback: {
    f2020: [6, 10, 13, 8, 4],
    f2021: [6, 11, 15, 10, 5],
    f2022: [7, 12, 16, 11, 6],
    f2023: [4, 7, 9, 7, 4],
    f2024: [6, 12, 17, 14, 9],
    f2025: [4, 10, 15, 15, 10],
  },
  workload: {
    f2020: [3, 6, 12, 13, 7],
    f2021: [3, 7, 13, 15, 9],
    f2022: [8, 13, 14, 11, 6],
    f2023: [4, 7, 9, 8, 3],
    f2024: [5, 10, 16, 17, 10],
    f2025: [4, 9, 14, 17, 10],
  },
  engage: {
    f2020: [2, 4, 9, 14, 12],
    f2021: [1, 4, 9, 17, 16],
    f2022: [1, 4, 10, 19, 18],
    f2023: [1, 2, 6, 12, 10],
    f2024: [1, 3, 9, 22, 23],
    f2025: [1, 3, 8, 20, 22],
  },
  approach: {
    f2020: [0, 2, 5, 14, 20],
    f2021: [0, 1, 5, 16, 25],
    f2022: [1, 1, 6, 17, 27],
    f2023: [0, 1, 3, 10, 17],
    f2024: [0, 1, 5, 19, 33],
    f2025: [0, 1, 4, 17, 32],
  },
  inclusive: {
    f2020: [2, 4, 10, 14, 11],
    f2021: [1, 4, 10, 17, 15],
    f2022: [1, 4, 11, 19, 17],
    f2023: [1, 2, 6, 12, 10],
    f2024: [0, 3, 8, 22, 25],
    f2025: [0, 2, 7, 21, 24],
  },
  learning: {
    f2020: [3, 7, 13, 12, 6],
    f2021: [3, 7, 14, 15, 8],
    f2022: [2, 7, 14, 18, 11],
    f2023: [1, 4, 9, 11, 6],
    f2024: [1, 4, 12, 23, 18],
    f2025: [1, 4, 10, 21, 18],
  },
};

const responses: LikertResponseSet[] = Object.entries(countsByItem).flatMap(
  ([itemId, byTerm]) =>
    Object.entries(byTerm).map(([termId, counts]) => ({ itemId, termId, counts }))
);

const themes: CommentTheme[] = [
  {
    id: "t-clarity",
    label: "Lecture clarity & examples",
    description: "How understandable lectures were; requests for worked examples.",
    relatedItemIds: ["clarity", "learning"],
  },
  {
    id: "t-feedback",
    label: "Grading & feedback turnaround",
    description: "Speed and usefulness of feedback on assignments and exams.",
    relatedItemIds: ["feedback"],
  },
  {
    id: "t-workload",
    label: "Workload & pacing",
    description: "Amount and pacing of assigned work, especially the team project.",
    relatedItemIds: ["workload"],
  },
  {
    id: "t-materials",
    label: "Course materials & resources",
    description: "Slides, recordings, readings, practice problems.",
    relatedItemIds: ["org", "clarity"],
  },
  {
    id: "t-support",
    label: "Approachability & support",
    description: "Office hours, responsiveness, feeling supported and welcome.",
    relatedItemIds: ["approach", "inclusive"],
  },
  {
    id: "t-assess",
    label: "Exams & assessments",
    description: "Fairness, format, and alignment of exams and quizzes.",
    relatedItemIds: ["org", "workload"],
  },
];

const commentPrompts: CommentPromptDef[] = [
  {
    id: "strengths",
    label: "What aspects of this course helped your learning the most?",
    group: "strengths",
  },
  {
    id: "improvements",
    label: "What could be improved about this course?",
    group: "improvements",
  },
];

let cid = 0;
const c = (
  termId: string,
  promptId: string,
  sentiment: StudentComment["sentiment"],
  themeIds: string[],
  text: string,
  extra?: Partial<StudentComment>
): StudentComment => ({
  id: `c${++cid}`,
  termId,
  promptId,
  sentiment,
  themeIds,
  text,
  ...extra,
});

const comments: StudentComment[] = [
  // ---- Fall 2020 (online) ----
  c("f2020", "strengths", "positive", ["t-support"],
    "Even over Zoom, Dr. Morgan made time for everyone. Office hours were the most useful part of my week."),
  c("f2020", "strengths", "positive", ["t-materials"],
    "The weekly outlines kept me on track when everything else that semester was chaos."),
  c("f2020", "improvements", "negative", ["t-clarity"],
    "Honestly the lectures were hard to follow online. I often had no idea what the point of the derivation was until the homework.",
    { softened: "Online lectures were difficult to follow; the purpose of derivations often only became clear later, during homework." }),
  c("f2020", "improvements", "negative", ["t-feedback"],
    "We got homework back three weeks late, after the next assignment was already due. What's the point?",
    { softened: "Homework was returned about three weeks late — after the next assignment was due — which made the feedback hard to use." }),
  c("f2020", "improvements", "mixed", ["t-clarity", "t-materials"],
    "The content is interesting but the slides alone weren't enough to study from. More examples would help."),
  c("f2020", "strengths", "positive", ["t-engagement" as string, "t-support"],
    "Breakout discussions actually worked in this class, unlike my other courses."),
  c("f2020", "improvements", "mixed", ["t-assess"],
    "The online midterm format was stressful — a bit more practice material would have helped."),

  // ---- Fall 2021 (hybrid) ----
  c("f2021", "strengths", "positive", ["t-materials"],
    "Recorded lectures were a lifesaver. I rewatched the ANOVA week three times."),
  c("f2021", "strengths", "positive", ["t-support"],
    "You can tell the instructor genuinely cares whether we learn. Replies to email within a day, every time."),
  c("f2021", "improvements", "negative", ["t-feedback"],
    "Feedback on the research proposal was two sentences. I put weeks into that.",
    { softened: "Feedback on the research proposal felt thin (about two sentences) relative to the weeks of work it took." }),
  c("f2021", "improvements", "mixed", ["t-clarity"],
    "Lectures got better when we were in person, but the online ones still felt like reading the textbook aloud."),
  c("f2021", "improvements", "mixed", ["t-workload"],
    "The reading load some weeks was a lot on top of problem sets."),
  c("f2021", "strengths", "positive", ["t-engagement" as string],
    "The in-class polls kept me honest about whether I actually understood."),
  c("f2021", "improvements", "negative", [],
    "She should smile more, and those cardigans are not doing her any favors.",
    { flagged: { reason: "identity-focused", note: "Comments on appearance, not teaching. Excluded from default feeds." } }),

  // ---- Fall 2022 (project added) ----
  c("f2022", "strengths", "positive", ["t-support"],
    "Best instructor I've had at this university for actually being available. Extra review session before every exam."),
  c("f2022", "strengths", "mixed", ["t-workload", "t-materials"],
    "The team project taught me more than the exams, but it landed all at once at the end."),
  c("f2022", "improvements", "negative", ["t-workload"],
    "This course was WAY too much work for 3 credits. Project + weekly problem sets + readings. Pick two.",
    { softened: "The combined load — project, weekly problem sets, and readings — felt like more than a 3-credit course." }),
  c("f2022", "improvements", "negative", ["t-workload", "t-assess"],
    "The project deadlines stacked right on top of the second midterm. Brutal week.",
    { softened: "Project deadlines coincided with the second midterm, making that week extremely heavy." }),
  c("f2022", "improvements", "negative", ["t-feedback"],
    "We never got real feedback on the project milestones, just a checkmark. Then the final grade felt arbitrary.",
    { softened: "Milestone feedback was only a checkmark, so the final project grade was hard to anticipate." }),
  c("f2022", "strengths", "positive", ["t-clarity"],
    "The stats review in week 3 finally made regression click for me."),
  c("f2022", "improvements", "mixed", ["t-materials"],
    "Please post practice problems with solutions, not just problems."),
  c("f2022", "strengths", "positive", ["t-support", "t-engagement" as string],
    "Discussion sections were welcoming even when I was totally lost."),

  // ---- Fall 2023 (low response rate) ----
  c("f2023", "strengths", "positive", ["t-support"],
    "Dr. Morgan learned all 100+ names by week four. That set the tone."),
  c("f2023", "strengths", "positive", ["t-engagement" as string],
    "Lectures were genuinely fun. The replication-crisis debate was a highlight of my semester."),
  c("f2023", "improvements", "negative", ["t-feedback"],
    "Still waiting on comments for the draft we submitted in October. It's December.",
    { softened: "Draft feedback promised for October had not arrived by the end of the semester." }),
  c("f2023", "improvements", "mixed", ["t-workload"],
    "Workload is better than what my friends described from last year, but the project is still a lot."),
  c("f2023", "improvements", "negative", [],
    "Absolute garbage human being, go back to where you came from.",
    { flagged: { reason: "abusive", note: "Abusive, targets identity. Excluded from default feeds." } }),
  c("f2023", "improvements", "mixed", ["t-assess"],
    "Exam questions were fair but the time limit was tight for the essay part."),

  // ---- Fall 2024 (worked examples added) ----
  c("f2024", "strengths", "positive", ["t-clarity", "t-materials"],
    "The worked-example sessions on Fridays are the single best thing about this course. Keep them forever."),
  c("f2024", "strengths", "positive", ["t-clarity"],
    "For the first time a stats-heavy course actually made sense to me. The step-by-step examples in lecture are why."),
  c("f2024", "strengths", "positive", ["t-support"],
    "Approachable, patient, and never made me feel dumb for asking basic questions."),
  c("f2024", "improvements", "negative", ["t-feedback"],
    "Grading is still so slow. Four weeks for the methods draft. The feedback was good when it came, but too late to use.",
    { softened: "Grading remained slow (about four weeks for the methods draft); the feedback was useful but arrived too late to apply." }),
  c("f2024", "improvements", "mixed", ["t-workload"],
    "Splitting the project into milestones helped, though November is still crunch time."),
  c("f2024", "strengths", "positive", ["t-engagement" as string],
    "I looked forward to this class. That has never happened with a methods requirement."),
  c("f2024", "improvements", "mixed", ["t-materials"],
    "Would love the worked examples posted as PDFs too, not just done live."),
  c("f2024", "improvements", "mixed", ["t-assess"],
    "Quizzes sometimes tested details the lectures didn't emphasize."),

  // ---- Fall 2025 (TA team + rubric pilot) ----
  c("f2025", "strengths", "positive", ["t-clarity"],
    "Explanations are crystal clear. The example-first structure works."),
  c("f2025", "strengths", "positive", ["t-feedback"],
    "The new rubrics meant I finally understood WHY I lost points, and the TAs turned things around faster than any of my other classes."),
  c("f2025", "strengths", "positive", ["t-support"],
    "Every question in lecture got a real answer, never brushed off. It made a 90-person class feel small."),
  c("f2025", "improvements", "negative", ["t-feedback"],
    "Rubric scores came back fast but written comments were still slim. I want to know what to do differently, not just the number.",
    { softened: "Rubric scores were returned quickly, but written comments stayed brief — more guidance on what to change would help." }),
  c("f2025", "improvements", "mixed", ["t-workload"],
    "Workload felt fair this year, though weeks 10–12 still pile up."),
  c("f2025", "improvements", "mixed", ["t-assess", "t-materials"],
    "More past exams to practice with, please."),
  c("f2025", "strengths", "positive", ["t-materials"],
    "The posted worked-example packets are gold. I used them for the final more than the textbook."),
  c("f2025", "improvements", "mixed", ["t-clarity"],
    "The Bayesian week went too fast compared to everything else."),
];

// A few comments above reference an engagement theme; register it so the
// theme cards stay honest (every themeId resolves).
themes.push({
  id: "t-engagement",
  label: "In-class engagement",
  description: "Discussions, polls, debates — how alive class sessions felt.",
  relatedItemIds: ["engage"],
});

/**
 * Divergent, evidence-linked suggestions (P9). Mock-authored; production
 * would generate these from theme/item patterns (see README) but must keep
 * the same shape: multi-term evidence + several options, never one directive.
 */
export const suggestions: Suggestion[] = [
  {
    id: "s-feedback",
    area: "Speed up the feedback loop",
    evidence:
      "“Timely, useful feedback” has been your lowest-rated item in all six offerings, and “Grading & feedback turnaround” appears in the improvement comments every year. The 2025 rubric pilot moved scores back faster — students noticed — but written comments are still described as thin.",
    relatedItemIds: ["feedback"],
    relatedThemeIds: ["t-feedback"],
    options: [
      {
        title: "Comment banks on top of the rubrics",
        detail:
          "Keep the fast rubric scores and add reusable, personalizable comment snippets for the most common issues — speed without losing substance.",
      },
      {
        title: "Feedback windows in the syllabus",
        detail:
          "Publish a return-by date for each assignment. Students in 2020–2024 objected most to not knowing when feedback would arrive.",
      },
      {
        title: "Triage depth, not everything deeply",
        detail:
          "Full comments on milestone drafts (where students can still act), score-only on final submissions.",
      },
    ],
  },
  {
    id: "s-workload",
    area: "Smooth the November crunch",
    evidence:
      "Workload ratings dipped sharply when the team project was added in 2022 and recovered after milestones were introduced, but comments in 2024 and 2025 still name weeks 10–12 as the pile-up point (project + second midterm).",
    relatedItemIds: ["workload"],
    relatedThemeIds: ["t-workload", "t-assess"],
    options: [
      {
        title: "Move one project milestone earlier",
        detail: "Shift the analysis milestone before the second midterm so the two peaks don't coincide.",
      },
      {
        title: "Publish weekly time estimates",
        detail: "A per-week expected-hours line in the syllabus lets students plan and gives you a check on total load.",
      },
      {
        title: "Drop-lowest policy for problem sets",
        detail: "One free drop absorbs the crunch weeks without changing total practice.",
      },
    ],
  },
  {
    id: "s-clarity",
    area: "Protect what fixed clarity",
    evidence:
      "Clarity ratings climbed steadily after the Friday worked-example sessions began in 2024, and those sessions are now the most-praised feature in the comments. Students ask for the examples as take-home material, and flagged the Bayesian week as the one remaining fast patch.",
    relatedItemIds: ["clarity", "learning"],
    relatedThemeIds: ["t-clarity", "t-materials"],
    options: [
      {
        title: "Post the worked examples as packets",
        detail: "Requested directly in 2024 and praised in 2025 once piloted — make it standard for every unit.",
      },
      {
        title: "Give the Bayesian unit a second session",
        detail: "The one topic still described as rushed; a second worked-example day would match the pace students praise elsewhere.",
      },
    ],
  },
];

export const mockCourseData: CourseSETData = {
  course: {
    id: "psyc2200",
    code: "PSYC 2200",
    title: "Research Methods in Psychology",
    institution: "Demo data",
    instructor: INSTRUCTOR,
  },
  terms,
  items,
  responses,
  commentPrompts,
  comments,
  themes,
};
