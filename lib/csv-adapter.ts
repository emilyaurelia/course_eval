import type {
  CommentPromptDef,
  CourseSETData,
  LikertItem,
  LikertResponseSet,
  Modality,
  StudentComment,
  TermOffering,
} from "./types";
import { tagComment } from "./comment-tagging";

/**
 * CSV upload adapter — a demo "bring your own data" path alongside the main
 * offline PDF ingest pipeline (scripts/ingest/).
 *
 * Expected format (see public/sample-upload.csv for a working template):
 * one row per student response, shared term metadata repeated per row:
 *
 *   term,year,modality,enrolled,org,clarity,feedback,workload,engage,
 *   approach,inclusive,learning,comment_strengths,comment_improvements
 *
 * Item columns are matched by item id; ratings are 1..L for an L-point item,
 * blank = skipped. Everything aggregates to the same raw-counts schema the
 * rest of the app consumes (P2/P3: statistics stay derivable, never
 * pre-averaged). Theme/sentiment tagging uses the shared keyword heuristic in
 * lib/comment-tagging.ts and comments are labeled auto-tagged (P12).
 */

export interface ParsedUpload {
  offering: TermOffering;
  responses: LikertResponseSet[];
  prompts: CommentPromptDef[];
  comments: StudentComment[];
}

export type ParseResult =
  | { ok: true; upload: ParsedUpload }
  | { ok: false; error: string };

/** Minimal RFC-4180-ish parser: quoted fields, escaped quotes, CR/LF. */
export function parseCsv(text: string): string[][] {
  const rows: string[][] = [];
  let row: string[] = [];
  let field = "";
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
    } else if (ch === '"') {
      inQuotes = true;
    } else if (ch === ",") {
      row.push(field);
      field = "";
    } else if (ch === "\n" || ch === "\r") {
      if (ch === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      field = "";
      if (row.some((f) => f.trim() !== "")) rows.push(row);
      row = [];
    } else {
      field += ch;
    }
  }
  row.push(field);
  if (row.some((f) => f.trim() !== "")) rows.push(row);
  return rows;
}

const MODALITIES: Modality[] = ["in-person", "online", "hybrid"];

const TERM_START_MONTH: Record<string, number> = {
  winter: 1,
  spring: 3,
  summer: 6,
  fall: 9,
  autumn: 9,
};

const UPLOAD_PROMPTS: CommentPromptDef[] = [
  {
    id: "csv-strengths",
    label: "What aspects of this course helped your learning the most?",
    group: "strengths",
  },
  {
    id: "csv-improvements",
    label: "What could be improved about this course?",
    group: "improvements",
  },
];

export function parseSetCsv(
  text: string,
  items: LikertItem[],
  existingTermIds: string[]
): ParseResult {
  const rows = parseCsv(text);
  if (rows.length < 2)
    return { ok: false, error: "The file needs a header row and at least one response row." };

  const header = rows[0].map((h) => h.trim().toLowerCase());
  const col = (name: string) => header.indexOf(name);
  for (const required of ["term", "year", "modality", "enrolled"]) {
    if (col(required) === -1)
      return { ok: false, error: `Missing required column "${required}".` };
  }
  const itemCols = items
    .map((item) => ({ item, idx: col(item.id) }))
    .filter((x) => x.idx !== -1);
  if (itemCols.length === 0)
    return {
      ok: false,
      error: `No rating columns found. Expected columns named: ${items.map((i) => i.id).join(", ")}.`,
    };

  const body = rows.slice(1);
  const first = body[0];
  const termName = first[col("term")]?.trim() || "Fall";
  const year = parseInt(first[col("year")], 10);
  if (!Number.isFinite(year))
    return { ok: false, error: `Could not read a year from "${first[col("year")]}".` };
  const modalityRaw = first[col("modality")]?.trim().toLowerCase() as Modality;
  const modality = MODALITIES.includes(modalityRaw) ? modalityRaw : "in-person";
  const enrolled = parseInt(first[col("enrolled")], 10) || body.length;

  const termId = `${termName[0].toLowerCase()}${year}`;
  if (existingTermIds.includes(termId))
    return {
      ok: false,
      error: `${termName} ${year} is already in this report. Remove it from the file or contact support to replace a term.`,
    };

  const countsByItem = new Map<string, number[]>(
    itemCols.map(({ item }) => [item.id, item.scaleLabels.map(() => 0)])
  );
  const comments: StudentComment[] = [];
  const strengthsCol = col("comment_strengths");
  const improveCol = col("comment_improvements");

  body.forEach((r, rowIdx) => {
    for (const { item, idx } of itemCols) {
      const v = parseInt(r[idx], 10);
      if (v >= 1 && v <= item.scaleLabels.length)
        countsByItem.get(item.id)![v - 1]++;
    }
    for (const prompt of UPLOAD_PROMPTS) {
      const colIdx = prompt.group === "strengths" ? strengthsCol : improveCol;
      const commentText = colIdx !== -1 ? r[colIdx]?.trim() : "";
      if (commentText) {
        comments.push({
          id: `up-${termId}-${rowIdx}-${prompt.id}`,
          termId,
          promptId: prompt.id,
          text: commentText,
          ...tagComment(commentText, prompt.group),
        });
      }
    }
  });

  const startMonth = TERM_START_MONTH[termName.toLowerCase()] ?? 6;

  return {
    ok: true,
    upload: {
      offering: {
        id: termId,
        year,
        term: termName,
        sortKey: year * 100 + startMonth,
        modality,
        enrolled,
        respondents: body.length,
        instructor: "",
        contextNotes: ["Uploaded by you — themes auto-tagged, review suggested"],
      },
      responses: itemCols.map(({ item }) => ({
        itemId: item.id,
        termId,
        counts: countsByItem.get(item.id)!,
      })),
      prompts: UPLOAD_PROMPTS,
      comments,
    },
  };
}

/** Immutable merge of an upload into the working dataset. */
export function mergeUpload(
  data: CourseSETData,
  upload: ParsedUpload
): CourseSETData {
  const offering: TermOffering = {
    ...upload.offering,
    instructor: upload.offering.instructor || data.course.instructor,
  };
  const newPrompts = upload.prompts.filter(
    (p) => !data.commentPrompts.some((existing) => existing.id === p.id)
  );
  return {
    ...data,
    terms: [...data.terms, offering].sort((a, b) => a.sortKey - b.sortKey),
    responses: [...data.responses, ...upload.responses],
    commentPrompts: [...data.commentPrompts, ...newPrompts],
    comments: [...data.comments, ...upload.comments],
  };
}
