import type { ItemCategory, LikertItem } from "../../../lib/types";
import type { Cell, PdfContent, Row } from "../pdf-text";
import type { ParsedFile } from "../parsed";
import {
  UW_FREQUENCY_LABELS,
  UW_HELP_LABELS,
  UW_PROMPT_ALIASES,
  UW_SIX_POINT_LABELS,
  UW_SIX_POINT_VALUES,
  UW_SUMMATIVE_PROMPTS,
  categorizeUwPrompt,
  slugId,
  uwPromptGroup,
} from "../item-registry";

/**
 * Adapter for University of Washington IASystem "COURSE SUMMARY REPORT" PDFs.
 *
 * Numeric pages are parsed from POSITIONED text: the header row of each table
 * prints one "(5)"/"(7)"/… token per scale column, giving exact x anchors, and
 * each percentage cell is assigned to its nearest anchor. That is the only
 * reliable way to know WHICH column a value belongs to when 0% columns are
 * simply blank. Counts are reconstructed as round(pct/100 × N) with a
 * largest-remainder correction and marked `reconstructed`.
 *
 * The norm-referenced "Relative to other college courses" block and the
 * hours/grade/major histograms are intentionally skipped (P8-adjacent framing;
 * logged as informational so nothing is dropped silently).
 */

const QUARTER_START_MONTH: Record<string, number> = {
  Winter: 1,
  Spring: 3,
  Summer: 6,
  Autumn: 9,
};

const QUARTER_ID_PREFIX: Record<string, string> = {
  Winter: "wi",
  Spring: "sp",
  Summer: "su",
  Autumn: "au",
};

interface AnchorContext {
  /** x → scale value, ordered by x (left to right, as printed). */
  anchors: { x: number; value: number }[];
  nX: number;
  scaleLabels: string[];
  scaleValues?: number[];
  category: "summative" | "formative" | "skip";
  labelsBySlot?: undefined;
  sectionLabel: string;
}

const X_TOLERANCE = 10;

function isPercent(s: string): boolean {
  return /^\d+%$/.test(s);
}

/** Reconstruct integer counts from whole percentages so they sum to n. */
function reconstructCounts(
  pcts: (number | null)[],
  n: number
): { counts: number[]; drift: number } {
  const exact = pcts.map((p) => ((p ?? 0) / 100) * n);
  const counts = exact.map((e) => Math.round(e));
  let sum = counts.reduce((a, b) => a + b, 0);
  // Largest-remainder correction, never touching true-zero (null) columns.
  const adjustable = (dir: 1 | -1) =>
    exact
      .map((e, i) => ({ i, frac: (e - Math.floor(e)) * dir }))
      .filter(({ i }) => pcts[i] !== null && (dir === 1 || counts[i] > 0))
      .sort((a, b) => b.frac - a.frac);
  let guard = 10;
  while (sum !== n && guard-- > 0) {
    const dir = sum < n ? 1 : -1;
    const cand = adjustable(dir)[0];
    if (!cand) break;
    counts[cand.i] += dir;
    sum += dir;
  }
  return { counts, drift: Math.abs(sum - n) };
}

export function parseIasystem(
  content: PdfContent,
  sourceFile: string
): ParsedFile {
  const warnings: string[] = [];
  const infos: string[] = [];
  const allLines = content.pageLines.flat();
  const text = allLines.join("\n");

  /* ------------------------------ header ------------------------------ */

  const termMatch = text.match(
    /Term:\s*(Winter|Spring|Summer|Autumn)\s+(\d{4})(\s*\(COVID\))?/
  );
  if (!termMatch) throw new Error(`${sourceFile}: could not find "Term:" header`);
  const quarter = termMatch[1];
  const year = parseInt(termMatch[2], 10);
  const covid = !!termMatch[3];

  const respMatch = text.match(/(\d+)\/(\d+)\s*\(\d+%[^)]*\)/);
  if (!respMatch) throw new Error(`${sourceFile}: could not find responses "n/N (…%)"`);
  const respondents = parseInt(respMatch[1], 10);
  const enrolled = parseInt(respMatch[2], 10);

  // "Taught by:" lists everyone (co-taught offerings list both names);
  // "Instructor Evaluated:" is who THIS report evaluates — e.g.
  // "Gary Hsieh-Assoc Prof" (rank suffix stripped).
  const taughtBy = text.match(/Taught by:\s*(.+)/)?.[1].trim() ?? "";
  const evaluated = text
    .match(/Instructor Evaluated:\s*(.+)/)?.[1]
    .replace(/-.*$/, "")
    .trim();
  const instructor = evaluated || taughtBy;

  const courseLine = text.match(/^(HCDE\s+\d+\s+[A-Z])$/m);
  const titleLine = courseLine
    ? allLines[allLines.indexOf(courseLine[1]) + 1] ?? ""
    : "";

  const courseType = text.match(/Course type:\s*(.+)/);
  const modality: ParsedFile["term"]["modality"] = /online/i.test(
    courseType?.[1] ?? ""
  )
    ? "online"
    : "in-person";

  const contextNotes: string[] = [];
  if (covid) contextNotes.push("COVID-era offering");
  if (modality === "online") contextNotes.push("Taught fully online");
  if (taughtBy.includes(",")) contextNotes.push(`Co-taught (${taughtBy})`);

  const term: ParsedFile["term"] = {
    id: `${QUARTER_ID_PREFIX[quarter]}${year}`,
    year,
    term: quarter,
    sortKey: year * 100 + QUARTER_START_MONTH[quarter],
    modality,
    enrolled,
    respondents,
    contextNotes,
  };

  /* --------------------------- numeric tables -------------------------- */

  const items = new Map<string, LikertItem>();
  const responses: ParsedFile["responses"] = [];

  const summativeSet = new Set(
    UW_SUMMATIVE_PROMPTS.map((p) => p.toLowerCase())
  );

  interface PendingItem {
    promptParts: string[];
    n: number;
    pcts: (number | null)[];
    ctx: AnchorContext;
  }

  for (let p = 0; p < content.pageRows.length; p++) {
    const pageText = content.pageLines[p].join("\n");
    if (/Student Comments/.test(pageText.slice(0, 200))) continue;

    let ctx: AnchorContext | null = null;
    let pending: PendingItem | null = null;
    // Rows preceding the anchor row, used to pick the section's scale.
    const recentText: string[] = [];

    const finishPending = () => {
      if (!pending) return;
      let prompt = pending.promptParts
        .join(" ")
        .replace(/\s+/g, " ")
        .replace(/:\s*$/, "")
        .trim();
      prompt = UW_PROMPT_ALIASES[prompt] ?? prompt;
      const { counts, drift } = reconstructCounts(pending.pcts, pending.n);
      if (drift > 1) {
        warnings.push(
          `${sourceFile}: "${prompt}" reconstructed counts off by ${drift} (n=${pending.n})`
        );
      }
      const isSummative = summativeSet.has(prompt.toLowerCase());
      const category: ItemCategory | null = isSummative
        ? "Overall"
        : categorizeUwPrompt(prompt);
      if (!category) {
        warnings.push(`${sourceFile}: no category rule for "${prompt}" — defaulted to Clarity`);
      }
      const id = slugId("uw", prompt);
      if (!items.has(id)) {
        items.set(id, {
          id,
          prompt,
          category: category ?? "Clarity",
          scaleLabels: pending.ctx.scaleLabels,
          ...(pending.ctx.scaleValues
            ? { scaleValues: pending.ctx.scaleValues }
            : {}),
        });
      }
      responses.push({ itemId: id, counts, reconstructed: true });
      pending = null;
    };

    for (const row of content.pageRows[p]) {
      const anchorCells = row.cells.filter((c) => /^\(\d\)$/.test(c.str));
      if (anchorCells.length >= 4) {
        finishPending();
        // New table context. Which section is this?
        const around = [...recentText.slice(-6), row.text].join(" ");
        const anchors = anchorCells
          .map((c) => ({ x: c.x, value: parseInt(c.str.slice(1, -1), 10) }))
          .sort((a, b) => a.x - b.x);
        const nCell = row.cells.find((c) => c.str === "N");
        const nX = nCell ? nCell.x : anchors[0].x - 25;
        let sectionLabel = "";
        let category: AnchorContext["category"] = "skip";
        let scaleLabels: string[] = [];
        let scaleValues: number[] | undefined;
        if (/Relative to other college courses/i.test(around)) {
          sectionLabel = "Relative to other college courses";
          category = "skip";
          infos.push(
            `${sourceFile}: skipped norm-referenced "Relative to other college courses" block`
          );
        } else if (/How frequently was each of the following/i.test(around)) {
          sectionLabel = "How frequently was each of the following true of this course?";
          category = "formative";
          scaleLabels = UW_FREQUENCY_LABELS;
        } else if (/How well did this course help you/i.test(around)) {
          sectionLabel = "How well did this course help you to:";
          category = "formative";
          scaleLabels = UW_HELP_LABELS;
        } else if (anchors.some((a) => a.value === 0)) {
          // Excellent(5)..Very Poor(0): summative or 6-pt formative section.
          const isSummativeSection = /SUMMATIVE ITEMS/.test(
            recentText.slice(-8).join(" ")
          );
          sectionLabel = isSummativeSection
            ? "Summative items"
            : "Standard formative items";
          category = isSummativeSection ? "summative" : "formative";
          scaleLabels = UW_SIX_POINT_LABELS;
          scaleValues = UW_SIX_POINT_VALUES;
        } else {
          warnings.push(
            `${sourceFile}: unrecognized table header near "${around.slice(0, 80)}" — section skipped`
          );
        }
        ctx = { anchors, nX, scaleLabels, scaleValues, category, sectionLabel } as AnchorContext;
        recentText.push(row.text);
        continue;
      }

      const pctCells = row.cells.filter((c) => isPercent(c.str));
      if (ctx && pctCells.length > 0) {
        // Rows belonging to skipped sections (incl. hours/grade histograms
        // that follow a skipped context) are ignored.
        if (ctx.category === "skip") {
          recentText.push(row.text);
          continue;
        }
        // Histogram rows (hours per week etc.) have no prompt cell left of N
        // and no N integer; they also only appear after non-anchor headers —
        // guard by requiring an integer N cell near the N column.
        const nCell = row.cells.find(
          (c) => /^\d+$/.test(c.str) && Math.abs(c.x - ctx!.nX) <= X_TOLERANCE
        );
        if (!nCell) {
          recentText.push(row.text);
          continue;
        }
        finishPending();
        const n = parseInt(nCell.str, 10);
        const L = ctx.anchors.length;
        // slot index = position in scaleLabels (lowest first). Anchors are
        // printed highest value leftmost; map by value.
        const minValue = Math.min(...ctx.anchors.map((a) => a.value));
        const pcts: (number | null)[] = new Array(L).fill(null);
        for (const cell of pctCells) {
          let best: { slot: number; d: number } | null = null;
          for (const a of ctx.anchors) {
            const d = Math.abs(cell.x - a.x);
            const slot = a.value - minValue;
            if (!best || d < best.d) best = { slot, d };
          }
          if (best && best.d <= X_TOLERANCE) {
            pcts[best.slot] = parseInt(cell.str, 10);
          } else {
            warnings.push(
              `${sourceFile}: percent cell "${cell.str}" at x=${Math.round(cell.x)} did not align with any column (row "${row.text.slice(0, 60)}")`
            );
          }
        }
        const promptParts = row.cells
          .filter((c) => c.x < ctx!.nX - 8 && !isPercent(c.str))
          .map((c) => c.str);
        pending = { promptParts, n, pcts, ctx };
        recentText.push(row.text);
        continue;
      }

      // Text-only row: either a prompt continuation or narrative text.
      const nX = ctx?.nX ?? Infinity;
      if (
        pending &&
        ctx &&
        row.cells.every((c) => c.x < nX - 8) &&
        !/^(Printed:|Page \d|©|Survey no:|STUDENT ENGAGEMENT|STANDARD)/.test(row.text)
      ) {
        pending.promptParts.push(row.text);
      } else {
        finishPending();
      }
      recentText.push(row.text);
    }
    finishPending();
  }

  /* ------------------------------ comments ----------------------------- */

  const prompts: ParsedFile["prompts"] = [];
  const comments: ParsedFile["comments"] = [];

  const FOOTER =
    /^(Printed:\s|Page \d+ of \d+|© \d{4}.*IASystem|Survey no:)/;
  const stripGluedFooter = (line: string) =>
    line.replace(/Printed:\s*\d+\/\d+\/\d+.*$/, "").trimEnd();

  let currentPromptId: string | null = null;
  let currentNum = 0;
  let currentText: string[] = [];
  let inComments = false;

  const flushComment = () => {
    if (currentPromptId && currentText.length > 0) {
      comments.push({
        promptId: currentPromptId,
        text: currentText.join(" ").replace(/\s+/g, " ").trim(),
      });
    }
    currentText = [];
  };

  for (let p = 0; p < content.pageLines.length; p++) {
    const lines = content.pageLines[p];
    const isCommentsPage = /Student Comments/.test(lines.slice(0, 3).join(" "));
    if (!inComments && !isCommentsPage) continue;
    let pastHeader = inComments; // continuation pages start mid-comment
    let firstContentLine = !inComments ? false : true;

    for (const raw of lines) {
      if (!pastHeader) {
        if (/^STANDARD OPEN-ENDED QUESTIONS|OPEN-ENDED QUESTIONS/.test(raw)) {
          pastHeader = true;
          inComments = true;
        }
        continue;
      }
      if (FOOTER.test(raw)) continue;
      const line = stripGluedFooter(raw);
      if (line === "") continue;

      const numbered = line.match(/^(\d+)\.\s+(.*)$/);
      if (numbered) {
        const num = parseInt(numbered[1], 10);
        if (num === currentNum && currentText.length > 0) {
          // Page-boundary re-render of the interrupted entry: the new page
          // repeats the entry's opening line. Drop the duplicated prefix.
          const repeated = numbered[2];
          const existing = currentText.join(" ");
          if (
            existing.startsWith(repeated.slice(0, 40)) ||
            repeated.startsWith(existing.slice(0, 40))
          ) {
            if (repeated.length > existing.length) currentText = [repeated];
            firstContentLine = false;
            continue;
          }
        }
        if (num > currentNum) {
          flushComment();
          currentNum = num;
          currentText = [numbered[2]];
          firstContentLine = false;
          continue;
        }
      }

      // A question header line (unnumbered, ends with '?' or ':').
      if (!numbered && /[?]$/.test(line) && line.length > 20) {
        flushComment();
        const group = uwPromptGroup(line);
        const id = slugId("uw-q", line);
        if (!prompts.some((pr) => pr.id === id)) {
          prompts.push({ id, label: line, group });
        }
        currentPromptId = id;
        currentNum = 0;
        firstContentLine = false;
        continue;
      }

      // Continuation of the current comment.
      if (currentPromptId && currentText.length > 0) {
        // Page-start repeated partial line (without number) — skip if it's
        // a duplicate of how the current text already ends.
        if (firstContentLine) {
          const joined = currentText.join(" ");
          if (joined.endsWith(line) || joined.includes(line.slice(0, 60))) {
            firstContentLine = false;
            continue;
          }
        }
        currentText.push(line);
      }
      firstContentLine = false;
    }
  }
  flushComment();

  if (items.size === 0) warnings.push(`${sourceFile}: no Likert items parsed`);
  if (comments.length === 0)
    warnings.push(`${sourceFile}: no student comments parsed`);

  return {
    sourceFile,
    courseTitle: titleLine,
    instructor,
    term,
    items: [...items.values()],
    responses,
    prompts,
    comments,
    warnings,
    infos,
  };
}
