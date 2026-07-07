import type { PdfContent } from "../pdf-text";
import type { ParsedFile } from "../parsed";
import {
  SMU_COMMENT_PROMPTS,
  SMU_QUESTIONS,
  SMU_SCALE_LABELS,
  smuItemId,
} from "../item-registry";

/**
 * Adapter for SMU "Faculty FACETS Report" PDFs.
 *
 * Only the Score Breakdown section (exact frequency counts, NA excluded) and
 * Section III (verbatim comments) are ingested. Section I's School/SMU
 * averages and percentiles are peer-comparison data and are NEVER parsed —
 * design guardrail P8: the only reference frame is the course's own history.
 */

/** "TANG, TONY" / "TONY TANG" → "Tony Tang". */
function normalizeName(raw: string): string {
  let name = raw.trim();
  if (name.includes(",")) {
    const [last, first] = name.split(",").map((s) => s.trim());
    name = `${first} ${last}`;
  }
  return name
    .toLowerCase()
    .split(/\s+/)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(" ");
}

function titleCase(raw: string): string {
  const SMALL = new Set(["and", "or", "of", "the", "in", "to", "for", "a", "an"]);
  return raw
    .toLowerCase()
    .split(/\s+/)
    .map((w, i) =>
      SMALL.has(w) && i > 0 ? w : w.charAt(0).toUpperCase() + w.slice(1)
    )
    .join(" ");
}

const FOOTER_RE =
  /^(\d+\/\d+\/\d+, \d+:\d+\s*[AP]M|https?:\/\/|Student Feedback \(End-Term\)$)/;

export function parseFacets(
  content: PdfContent,
  sourceFile: string
): ParsedFile {
  const warnings: string[] = [];
  const infos: string[] = [];
  const allLines = content.pageLines
    .flat()
    .filter((l) => !FOOTER_RE.test(l));
  const text = allLines.join("\n");

  /* ------------------------------ header ------------------------------ */

  const facultyMatch = text.match(/Faculty\s+([A-Z ,.'-]+?)\s+School\b/);
  const instructor = facultyMatch ? normalizeName(facultyMatch[1]) : "";
  if (!instructor)
    warnings.push(`${sourceFile}: could not parse faculty name from header`);

  const courseMatch = text.match(/Course\s+([\s\S]+?)\s*Code\s+([A-Z0-9-]+)/);
  const courseTitle = courseMatch
    ? titleCase(courseMatch[1].replace(/\s+/g, " "))
    : "";

  const termMatch = text.match(/Academic Term\s+(\d{4})-(\d{2})\s+Term\s+([12])/);
  if (!termMatch)
    throw new Error(`${sourceFile}: could not parse "Academic Term" header`);
  const startYear = parseInt(termMatch[1], 10);
  const termNo = parseInt(termMatch[3], 10);
  // Term 1 runs Aug–Dec of the start year; Term 2 runs Jan–Apr of the next.
  const year = termNo === 1 ? startYear : startYear + 1;
  const sortKey = termNo === 1 ? startYear * 100 + 8 : (startYear + 1) * 100 + 1;
  const ay = `${termMatch[1]}-${termMatch[2]}`;

  // Respondents: header first (two layout variants), Section II as fallback.
  let respondents = NaN;
  let enrolled = NaN;
  const headerResp = text.match(/No\.\s*of\s*\n?Respondents\s*\n?(\d+)/);
  const headerStud = text.match(/No\.\s*of\s*\n?Students\s*\n?(\d+)/);
  if (headerResp && headerStud) {
    respondents = parseInt(headerResp[1], 10);
    enrolled = parseInt(headerStud[1], 10);
  } else {
    const s2Resp = text.match(/Number of respondents:\s*(\d+)/);
    const s2Stud = text.match(/Number of students:\s*(\d+)/);
    if (s2Resp && s2Stud) {
      respondents = parseInt(s2Resp[1], 10);
      enrolled = parseInt(s2Stud[1], 10);
      infos.push(`${sourceFile}: respondents taken from Section II profile`);
    }
  }
  if (!Number.isFinite(respondents))
    throw new Error(`${sourceFile}: could not find respondent counts in header or Section II`);

  const term: ParsedFile["term"] = {
    id: `ay${termMatch[1].slice(2)}${termMatch[2]}t${termNo}`,
    year,
    term: `Term ${termNo} (${ay})`,
    sortKey,
    modality: "in-person",
    enrolled,
    respondents,
    contextNotes: [],
  };

  /* -------------------------- score breakdown -------------------------- */
  // Section I (Summary, with School/SMU averages + percentiles) is skipped
  // entirely: jump straight to the "Score Breakdown" anchor.

  const items: ParsedFile["items"] = [];
  const responses: ParsedFile["responses"] = [];

  const bdStart = allLines.findIndex((l) => /^Score Breakdown/.test(l));
  if (bdStart === -1) throw new Error(`${sourceFile}: no "Score Breakdown" section`);
  const bdEnd = allLines.findIndex(
    (l, i) => i > bdStart && /^Total Count/.test(l)
  );
  const bdLines = allLines.slice(bdStart + 1, bdEnd === -1 ? undefined : bdEnd);

  // Question rows: "<idx> <text> <score> <sd> <NA> <c1..c7>", possibly
  // wrapped across lines. Accumulate lines until the numeric tail is present.
  let expected = 1;
  let buffer = "";
  for (const line of bdLines) {
    const startsNext = new RegExp(`^${expected}\\s+[A-Z]`).test(line);
    if (buffer === "" && !startsNext) continue; // header/legend lines
    buffer = buffer === "" ? line : `${buffer} ${line}`;
    const m = buffer.match(
      /^(\d{1,2})\s+(.+?)\s+(\d\.\d{3})\s+(\d\.\d{3})\s+(\d+)\s+(\d+)\s+(\d+)\s+(\d+)\s+(\d+)\s+(\d+)\s+(\d+)\s+(\d+)\s*$/
    );
    if (!m) continue;
    const idx = parseInt(m[1], 10);
    if (idx !== expected) {
      warnings.push(
        `${sourceFile}: expected question ${expected} in Score Breakdown, matched ${idx}`
      );
    }
    const q = SMU_QUESTIONS[idx - 1];
    if (!q) {
      warnings.push(`${sourceFile}: Score Breakdown question ${idx} outside the known bank of 17`);
    } else {
      const counts = [m[6], m[7], m[8], m[9], m[10], m[11], m[12]].map((v) =>
        parseInt(v, 10)
      );
      const na = parseInt(m[5], 10);
      if (na > 0)
        infos.push(
          `${sourceFile}: Q${idx} had ${na} NA response(s), excluded from counts`
        );
      const id = smuItemId(idx);
      items.push({
        id,
        prompt: q.prompt,
        category: q.category,
        scaleLabels: SMU_SCALE_LABELS,
      });
      responses.push({ itemId: id, counts });
    }
    buffer = "";
    expected = idx + 1;
  }
  if (expected <= 17)
    warnings.push(
      `${sourceFile}: only parsed ${expected - 1} of 17 Score Breakdown questions`
    );

  /* ------------------------------ comments ----------------------------- */

  const prompts: ParsedFile["prompts"] = [];
  const comments: ParsedFile["comments"] = [];

  const s3Start = allLines.findIndex((l) => /^SECTION III/.test(l));
  const s4Start = allLines.findIndex(
    (l, i) => i > s3Start && /^SECTION IV/.test(l)
  );
  if (s3Start === -1) {
    warnings.push(`${sourceFile}: no SECTION III (student comments) found`);
  } else {
    const s3Lines = allLines.slice(
      s3Start + 1,
      s4Start === -1 ? undefined : s4Start
    );
    let currentPromptId: string | null = null;
    let currentNum = 0;
    let currentText: string[] = [];
    const flush = () => {
      if (currentPromptId && currentText.length > 0) {
        comments.push({
          promptId: currentPromptId,
          text: currentText.join(" ").replace(/\s+/g, " ").trim(),
        });
      }
      currentText = [];
    };
    for (const line of s3Lines) {
      if (/^Question 1[89]\./.test(line) || /^Student Comments$/.test(line))
        continue;
      if (/^CLASS G\d+/i.test(line)) continue;
      const promptDef = SMU_COMMENT_PROMPTS.find((p) => p.match.test(line));
      if (promptDef) {
        flush();
        if (!prompts.some((p) => p.id === promptDef.id)) {
          prompts.push({
            id: promptDef.id,
            label: promptDef.label,
            group: promptDef.group,
          });
        }
        currentPromptId = promptDef.id;
        currentNum = 0;
        continue;
      }
      const numbered = line.match(/^(\d+)\.\s+(.*)$/);
      if (numbered && parseInt(numbered[1], 10) > currentNum) {
        flush();
        currentNum = parseInt(numbered[1], 10);
        currentText = [numbered[2]];
        continue;
      }
      if (currentPromptId && currentText.length > 0) currentText.push(line);
    }
    flush();
  }

  if (comments.length === 0)
    warnings.push(`${sourceFile}: no student comments parsed`);

  return {
    sourceFile,
    courseTitle,
    instructor,
    term,
    items,
    responses,
    prompts,
    comments,
    warnings,
    infos,
  };
}
