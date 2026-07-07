import type { CourseSETData } from "../../lib/types";

/**
 * Invariant checks over a normalized course. Errors fail the run; warnings
 * are printed in the report for human review.
 */
export function validateCourse(data: CourseSETData): {
  errors: string[];
  warnings: string[];
} {
  const errors: string[] = [];
  const warnings: string[] = [];
  const id = data.course.id;

  const termIds = new Set(data.terms.map((t) => t.id));
  const itemById = new Map(data.items.map((i) => [i.id, i]));
  const promptIds = new Set(data.commentPrompts.map((p) => p.id));

  if (data.terms.length === 0) errors.push(`${id}: no terms`);
  const seen = new Set<string>();
  for (const t of data.terms) {
    if (seen.has(t.id)) errors.push(`${id}: duplicate term id ${t.id}`);
    seen.add(t.id);
    if (t.respondents > t.enrolled)
      warnings.push(`${id}/${t.id}: respondents ${t.respondents} > enrolled ${t.enrolled}`);
  }
  const sortKeys = data.terms.map((t) => t.sortKey);
  if ([...sortKeys].sort((a, b) => a - b).join() !== sortKeys.join())
    errors.push(`${id}: terms not in chronological order`);

  for (const r of data.responses) {
    const item = itemById.get(r.itemId);
    if (!item) {
      errors.push(`${id}: response references unknown item ${r.itemId}`);
      continue;
    }
    if (!termIds.has(r.termId))
      errors.push(`${id}: response references unknown term ${r.termId}`);
    if (r.counts.length !== item.scaleLabels.length)
      errors.push(
        `${id}/${r.termId}/${r.itemId}: counts length ${r.counts.length} != scale length ${item.scaleLabels.length}`
      );
    const n = r.counts.reduce((a, b) => a + b, 0);
    const term = data.terms.find((t) => t.id === r.termId);
    if (term && n > term.respondents)
      warnings.push(
        `${id}/${r.termId}/${r.itemId}: item n=${n} exceeds term respondents ${term.respondents}`
      );
    if (n === 0)
      warnings.push(`${id}/${r.termId}/${r.itemId}: zero responses parsed`);
  }

  for (const c of data.comments) {
    if (!termIds.has(c.termId))
      errors.push(`${id}: comment ${c.id} references unknown term ${c.termId}`);
    if (!promptIds.has(c.promptId))
      errors.push(`${id}: comment ${c.id} references unknown prompt ${c.promptId}`);
    if (c.text.length < 2)
      warnings.push(`${id}: comment ${c.id} is suspiciously short`);
  }

  // Belt-and-braces P8 check: no peer-comparison vocabulary anywhere.
  const json = JSON.stringify(data).toLowerCase();
  for (const banned of ["percentile", "schave", "smuave", "%tile"]) {
    if (json.includes(banned))
      errors.push(`${id}: normalized output contains peer-comparison term "${banned}"`);
  }

  return { errors, warnings };
}
