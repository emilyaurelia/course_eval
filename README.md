# SET Reflect — a reflective analytics interface for teaching evaluations

An interactive Next.js prototype that presents multi-year Student Evaluations
of Teaching (Likert scores + open-text comments) as a **formative, reflection-
first** experience. Design rationale and the literature behind every choice:
see [DESIGN_NOTES.md](./DESIGN_NOTES.md) and [lit_review.md](./lit_review.md).

## Run it

```bash
npm install
npm run dev
# → http://localhost:3000
```

Ships with realistic mock data (one course, six Fall terms 2020–2025, eight
Likert items, ~45 comments), so it runs end-to-end immediately.

## Deploy to Vercel

1. Push this folder to a Git repository (GitHub/GitLab/Bitbucket).
2. Go to [vercel.com/new](https://vercel.com/new), import the repository —
   Vercel auto-detects Next.js; no settings needed.
3. Click **Deploy**.

Or with the CLI: `npm i -g vercel && vercel` (then `vercel --prod`).

## Project structure

```
app/                    Next.js App Router shell (server page + global tokens)
components/
  Dashboard.tsx         client shell: course switcher, sticky section nav, filter state
  overview/  trends/  questionnaire/  comments/   the four page sections
  SectionNav.tsx  SectionHeader.tsx  CitationLine.tsx   single-page chrome
  ReflectFooter.tsx     celebration + remaining suggestions + guardrail
  charts/               DivergingLikertBar, FrequencyDotPlot, TrendChart
lib/
  types.ts              the data model (raw counts + verbatim comments)
  data-source.ts        ★ the multi-course seam the UI talks to
  processed-data-source.ts  loads data/processed/*.json (the real SET data)
  insights.ts           ranked, citation-carrying insights (takeaway pair, orderings)
  suggestions.ts        rule-generated improvement suggestions
  comment-tagging.ts    shared theme/sentiment keyword heuristic
  analytics.ts          all derived stats: cautions, CIs, noise checks, patterns
  palette.ts            chart hexes (light/dark) mirroring globals.css tokens
scripts/ingest/         offline PDF → JSON pipeline (see below)
data/                   source SET report PDFs, one folder per course
data/processed/         normalized JSON the app ships with (committed)
```

## Real data: the PDF ingest pipeline

The dashboard ships with real SET data for four courses (HCDE 313 & 538 from
UW's IASystem reports; CS106 & COR-IS1704 from SMU's FACETS reports), parsed
offline from the PDFs in `data/`:

```bash
npm run ingest              # data/**/*.pdf → data/processed/*.json + report.json
npm run ingest -- --only hcde538 --debug   # one course, plus raw text dumps
```

How it works (`scripts/ingest/`):

- **Per-institution adapters.** `adapters/iasystem.ts` parses UW reports from
  *positioned* PDF text — each table header prints one `(5)`/`(7)`… token per
  scale column, giving exact x-anchors, so a row's percentages land in the
  right columns even when 0% columns are blank. Counts are reconstructed as
  `round(pct/100 × N)` (largest-remainder corrected, flagged `reconstructed`).
  `adapters/facets.ts` reads SMU's Score Breakdown section, which prints exact
  frequency counts — copied as-is. Verbatim comments are parsed from both.
- **P8 is structural.** FACETS Section I (school/SMU averages, percentiles)
  is never parsed; the schema has no field where peer comparison could live,
  and `validate.ts` fails the run if such vocabulary appears in the output.
- **Same course, changing forms.** Items are keyed by prompt text, so a
  question asked on several evaluation forms charts as one series; items a
  form didn't ask are simply absent that term (the UI renders the gap).
- **Facts not in the PDFs** (course ↔ folder mapping, co-instructor notes,
  the HCDE 598 → 538 history) live in `manifest.ts`.
- **Validation.** Every run writes `data/processed/report.json` with per-file
  counts and warnings; count-sum and cross-reference invariants fail loudly.

Adding a new term = drop the PDF into the course folder, `npm run ingest`,
review the report, commit the JSON. Adding a new course = one entry in
`manifest.ts` (plus a new adapter only if it's a third report format).

## Uploading a new term (built in)

The header's **"↑ Upload new evaluations"** button ingests a CSV for a new
term entirely in the browser (nothing is sent to a server). Format — one row
per student response, term metadata repeated per row:

```
term,year,modality,enrolled,org,clarity,feedback,workload,engage,approach,inclusive,learning,comment_strengths,comment_improvements
Fall,2026,in-person,96,5,4,4,3,5,5,4,4,"What helped…","What could improve…"
```

Rating columns are matched by item id (1–5, blank = skipped); a downloadable
template lives at [public/sample-upload.csv](./public/sample-upload.csv).
Parsing/merging is in [lib/csv-adapter.ts](./lib/csv-adapter.ts) — it
aggregates rows into the same raw-counts schema, so response-rate cautions,
uncertainty bands, and trend/noise annotations apply to uploaded terms
automatically. Uploaded comments are theme/sentiment-tagged by a **labeled
keyword heuristic** (a stand-in for the production NLP pass, below) and run
through the same abusive-comment screening path.

## Swapping the dataset (institutional export / API)

The UI only ever talks to the `MultiCourseDataSource` interface in
[lib/data-source.ts](./lib/data-source.ts):

```ts
interface MultiCourseDataSource {
  listCourses(): Promise<CourseInfo[]>;
  getCourseData(courseId: string): Promise<CourseSETData>;
  getSuggestions(courseId: string): Promise<Suggestion[]>;
}
```

The active implementation is `processedDataSource` (static imports of the
committed `data/processed/*.json`); `mockDataSource` remains as a demo
fallback. To back the app with an API or a different export instead, write
one new implementation and swap the `dataSource` export. The only
requirements the schema imposes:

- Likert responses arrive as **raw counts per scale point**
  (`LikertResponseSet.counts`, any scale length), never pre-computed means —
  all statistics, caution flags, and uncertainty are derived in
  `lib/analytics.ts` (cross-item logic uses top-2-box favorable share, which
  is comparable across 5/6/7-point scales).
- Each term carries `enrolled` + `respondents` (response-rate cautions
  depend on them), a `sortKey` (YYYYMM) for chronological ordering across
  quarter/semester systems, and optional `contextNotes` for the confound
  timeline.
- Comments arrive verbatim in `StudentComment.text`, keyed to a
  `CommentPromptDef` carrying the institution's original question.

## Plugging in open-text analysis (themes / sentiment / softening)

Three fields in the schema are NLP/LM outputs, currently hand-authored in the
mock:

| Field | Prototype | Production |
|---|---|---|
| `StudentComment.themeIds` + `CommentTheme[]` | hand-tagged (mock) / keyword heuristic (uploads, `tagComment` in `lib/csv-adapter.ts`) | aspect-based theme extraction (LM pass or key-point analysis) over raw comments; emit a `CommentTheme` per aspect with `relatedItemIds` mapping themes to Likert items |
| `StudentComment.sentiment` | hand-tagged (mock) / keyword heuristic (uploads) | per-comment sentiment from the same pass (`positive` / `mixed` / `negative`) |
| `StudentComment.softened` | hand-written paraphrases | LM paraphrase generated **only** for `negative` comments; keep the original untouched — the UI already labels the paraphrase as AI and links back |
| `StudentComment.flagged` | hand-tagged | abuse/identity-comment classifier; when in doubt route to human review before surfacing (see lit review's threshold note) |
| `Suggestion[]` | hand-authored | LM generation grounded in `consistentPatterns()` output + theme stats; must emit the same shape: an evidence sentence, related item/theme ids, and 2–3 divergent options |

The natural integration point is inside your `DataSource` implementation (a
server-side enrichment step after parsing, cached per upload), so the UI's
transparency affordances — AI labels, view-original links, flagged-comment
segregation — keep working unchanged.

## Guardrail

This tool is built for instructor self-reflection. Per the literature it is
built on, SET data is **not** a valid basis for personnel decisions or
instructor-to-instructor comparison; no ranking or peer-comparison feature
should be added.
