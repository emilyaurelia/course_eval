import type {
  CourseSETData,
  ItemCategory,
  LikertItem,
  StudentComment,
  TermOffering,
} from "../../lib/types";
import { tagComment, themesForItems } from "../../lib/comment-tagging";
import type { CourseConfig } from "./manifest";
import { FILE_OVERRIDES } from "./manifest";
import type { ParsedFile } from "./parsed";

/**
 * Merge per-file parses (one per term offering) into one CourseSETData.
 * Items are deduped by canonical id; a prompt that appears on several
 * evaluation forms is one item, charted across all terms that asked it.
 */

const CATEGORY_ORDER: ItemCategory[] = [
  "Overall",
  "Organization",
  "Clarity",
  "Feedback",
  "Workload",
  "Engagement",
  "Climate",
];

export function normalizeCourse(
  config: CourseConfig,
  files: ParsedFile[],
  warnings: string[]
): CourseSETData {
  const sorted = [...files].sort((a, b) => a.term.sortKey - b.term.sortKey);

  const terms: TermOffering[] = [];
  const itemsById = new Map<string, LikertItem>();
  const responses: CourseSETData["responses"] = [];
  const promptsById = new Map<string, CourseSETData["commentPrompts"][number]>();
  const comments: StudentComment[] = [];

  for (const f of sorted) {
    const override = FILE_OVERRIDES[f.sourceFile] ?? {};
    terms.push({
      ...f.term,
      instructor: override.instructor || f.instructor || config.instructor,
      contextNotes: [...f.term.contextNotes, ...(override.contextNotes ?? [])],
      sourceFile: `data/${f.sourceFile}`,
    });

    for (const item of f.items) {
      const existing = itemsById.get(item.id);
      if (!existing) {
        itemsById.set(item.id, item);
      } else if (
        existing.scaleLabels.join("|") !== item.scaleLabels.join("|")
      ) {
        warnings.push(
          `${config.id}: item "${item.prompt}" has conflicting scales across terms — keeping the first`
        );
      }
    }

    for (const r of f.responses) {
      responses.push({ ...r, termId: f.term.id });
    }

    for (const p of f.prompts) {
      if (!promptsById.has(p.id)) promptsById.set(p.id, p);
    }

    const counters = new Map<string, number>();
    for (const c of f.comments) {
      // Non-answers ("NIL", "N/A", "-", "none") carry no signal and would
      // pollute theme/sentiment counts — drop them.
      if (/^(n\/?\.?a\.?|nil\.?|none\.?|nothing( much)?\.?|no comments?\.?|nope\.?|[-.]+)$/i.test(c.text.trim()))
        continue;
      const def = promptsById.get(c.promptId);
      const k = (counters.get(c.promptId) ?? 0) + 1;
      counters.set(c.promptId, k);
      comments.push({
        id: `${config.id}-${f.term.id}-${c.promptId}-${k}`,
        termId: f.term.id,
        promptId: c.promptId,
        text: c.text,
        ...tagComment(c.text, def?.group ?? "other"),
      });
    }
  }

  const items = [...itemsById.values()].sort(
    (a, b) =>
      CATEGORY_ORDER.indexOf(a.category) - CATEGORY_ORDER.indexOf(b.category)
  );

  // Course title: prefer the most recent offering's parsed title (titles can
  // change over the years — e.g. CS106 was renamed).
  const latestTitle =
    [...sorted].reverse().find((f) => f.courseTitle)?.courseTitle ?? config.code;

  return {
    course: {
      id: config.id,
      code: config.code,
      title: latestTitle,
      institution: config.institution,
      instructor: config.instructor,
    },
    terms,
    items,
    responses,
    commentPrompts: [...promptsById.values()],
    comments,
    themes: themesForItems(items),
  };
}
