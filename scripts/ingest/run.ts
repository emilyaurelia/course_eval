import { mkdir, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { COURSES } from "./manifest";
import { readPdf } from "./pdf-text";
import { parseIasystem } from "./adapters/iasystem";
import { parseFacets } from "./adapters/facets";
import { normalizeCourse } from "./normalize";
import { validateCourse } from "./validate";
import type { ParsedFile } from "./parsed";

/**
 * Offline ingest: data/<course dir>/*.pdf → data/processed/<courseId>.json
 *
 * Usage:  npm run ingest [-- --only <courseId>] [--debug]
 *
 * Idempotent: always rewrites data/processed/ from the PDFs. --debug also
 * writes raw per-page text dumps to data/processed/debug/ (gitignored).
 */

const ROOT = path.resolve(__dirname, "../..");
const DATA = path.join(ROOT, "data");
const OUT = path.join(DATA, "processed");

async function main() {
  const args = process.argv.slice(2);
  const only = args.includes("--only")
    ? args[args.indexOf("--only") + 1]
    : null;
  const debug = args.includes("--debug");

  await mkdir(OUT, { recursive: true });
  if (debug) await mkdir(path.join(OUT, "debug"), { recursive: true });

  const report: Record<string, unknown>[] = [];
  let errorCount = 0;
  const index: {
    id: string;
    code: string;
    title: string;
    institution: string;
    instructor: string;
    termCount: number;
  }[] = [];

  for (const course of COURSES) {
    if (only && course.id !== only) continue;
    const dir = path.join(DATA, course.dir);
    const pdfs = (await readdir(dir)).filter((f) => f.endsWith(".pdf")).sort();
    const parsedFiles: ParsedFile[] = [];

    for (const pdf of pdfs) {
      const rel = `${course.dir}/${pdf}`;
      const content = await readPdf(path.join(dir, pdf));
      if (debug) {
        await writeFile(
          path.join(OUT, "debug", `${course.dir}__${pdf}.txt`),
          content.pageLines
            .map((lines, i) => `===== PAGE ${i + 1} =====\n${lines.join("\n")}`)
            .join("\n\n")
        );
      }
      const firstPage = content.pageLines[0]?.join(" ") ?? "";
      let parsed: ParsedFile;
      try {
        if (/COURSE SUMMARY REPORT/.test(firstPage)) {
          parsed = parseIasystem(content, rel);
        } else if (/FACETS/.test(firstPage)) {
          parsed = parseFacets(content, rel);
        } else {
          throw new Error(`${rel}: unrecognized report format`);
        }
      } catch (e) {
        errorCount++;
        report.push({ file: rel, error: String(e) });
        console.error(`ERROR  ${rel}: ${e}`);
        continue;
      }
      parsedFiles.push(parsed);
      report.push({
        file: rel,
        course: course.id,
        term: `${parsed.term.term} ${parsed.term.year}`,
        instructor: parsed.instructor,
        respondents: `${parsed.term.respondents}/${parsed.term.enrolled}`,
        items: parsed.items.length,
        comments: parsed.comments.length,
        prompts: parsed.prompts.map((p) => p.id),
        warnings: parsed.warnings,
        infos: parsed.infos,
      });
      const w = parsed.warnings.length ? `  ⚠ ${parsed.warnings.length} warning(s)` : "";
      console.log(
        `OK     ${rel}: ${parsed.term.term} ${parsed.term.year}, ` +
          `${parsed.term.respondents}/${parsed.term.enrolled} resp, ` +
          `${parsed.items.length} items, ${parsed.comments.length} comments${w}`
      );
      for (const warning of parsed.warnings) console.warn(`  ⚠ ${warning}`);
    }

    if (parsedFiles.length === 0) {
      console.error(`ERROR  ${course.id}: no files parsed`);
      errorCount++;
      continue;
    }

    const mergeWarnings: string[] = [];
    const data = normalizeCourse(course, parsedFiles, mergeWarnings);
    const { errors, warnings } = validateCourse(data);
    for (const warning of [...mergeWarnings, ...warnings])
      console.warn(`  ⚠ ${warning}`);
    for (const error of errors) console.error(`  ✗ ${error}`);
    errorCount += errors.length;
    report.push({
      course: course.id,
      terms: data.terms.length,
      items: data.items.length,
      itemCategories: Object.fromEntries(
        data.items.map((i) => [i.id, `${i.category} — ${i.prompt}`])
      ),
      comments: data.comments.length,
      flaggedComments: data.comments.filter((c) => c.flagged).length,
      validationErrors: errors,
      validationWarnings: [...mergeWarnings, ...warnings],
    });

    await writeFile(
      path.join(OUT, `${course.id}.json`),
      JSON.stringify(data, null, 2) + "\n"
    );
    index.push({
      id: data.course.id,
      code: data.course.code,
      title: data.course.title,
      institution: data.course.institution,
      instructor: data.course.instructor,
      termCount: data.terms.length,
    });
    console.log(
      `WROTE  data/processed/${course.id}.json (${data.terms.length} terms, ${data.items.length} items, ${data.comments.length} comments)`
    );
  }

  if (!only) {
    await writeFile(
      path.join(OUT, "index.json"),
      JSON.stringify({ courses: index }, null, 2) + "\n"
    );
  }
  await writeFile(
    path.join(OUT, "report.json"),
    JSON.stringify({ generatedAt: new Date().toISOString(), report }, null, 2) + "\n"
  );

  if (errorCount > 0) {
    console.error(`\n${errorCount} error(s) — see data/processed/report.json`);
    process.exit(1);
  }
  console.log("\nIngest complete — see data/processed/report.json");
}

main().catch((e) => {
  console.error(e);
  process.exit(1);
});
