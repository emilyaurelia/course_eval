# DESIGN_NOTES — feature ⇄ literature mapping

Every significant design choice in this prototype traces to a numbered design
principle (P1–P12) from `lit_review.md`. Code comments reference the same
principle numbers.

## P1 — Formative, not summative

- Framing copy everywhere: the header says *"for reflection and improvement,
  not a measure of your teaching quality"* (`components/Dashboard.tsx`); page
  title is "Teaching Reflection" (`app/layout.tsx`).
- **No ranking, no letter grades, no peer comparison exists anywhere in the
  UI or the data model.**
- Dismissible-but-persistent validity/bias primer: `components/PrimerBanner.tsx`
  collapses to an always-visible pill, never disappears.
- Guardrail paragraph is the last element on the page, restating
  unsuitability for personnel decisions (`components/ReflectFooter.tsx`;
  Esarey & Valdes 2020).

## P2 — Never lead with a headline average

- The top of the overview is **response context** (n, enrollment, response
  rate, per-term caution flags) — there is no headline number anywhere
  (`components/overview/OverviewSection.tsx`).
- The overview then leads with the **takeaway pair** (what's working / the
  one thing most worth attention, equal-sized, strength first) plus 2–4
  ranked secondary insights, phrased in frequency framings and multi-term
  patterns — never a score. Every insight carries a `CitationLine`: the
  concise question wording (verbatim prompt on hover), the "X of N"
  latest-term count, the multi-year direction, and short verbatim comment
  phrases. The full distributions remain the ground truth in section ③
  (Questionnaire insights), one scroll away.
- Every item is presented as a **full diverging stacked distribution**
  (`components/charts/DivergingLikertBar.tsx`); means appear only in
  "Detailed" mode, always with a 95% CI and n.
- Caution thresholds (response rate < 50% or n < 10, per the brief) are
  centralized in `lib/analytics.ts` (`termCaution`) and surface as
  `components/CautionFlag.tsx` — icon + plain-language text, never color alone.
- Ground truth in the data model is **raw counts**, never pre-averaged
  (`lib/types.ts`), so uncertainty is computable in every view.

## P3 — Uncertainty people actually read correctly

- **Frequency framing is the default statistic**: "226 of 283 agreed", not
  4.1/5 (overview rows, trend tooltips, drawer). Kay et al. 2016; Hofman 2020.
- **One-dot-per-student plot** in the item drawer
  (`components/charts/FrequencyDotPlot.tsx`) — the quantile-dotplot-inspired
  encoding; no error bars anywhere (Correll & Gleicher 2014).
- Trend lines carry a soft **Wilson-interval band** (area wash, not error
  bars) (`components/charts/TrendChart.tsx`).
- **"Within normal variation" annotations in words**: `isWithinNoise` in
  `lib/analytics.ts` (two-SE rule) drives the trend-chart footnote and
  tooltip line, per Stark & Freishtat's "never compare tiny differences".

## P4 — Overview first, zoom and filter, details on demand

- Navigation model is exactly Shneiderman's mantra on a single scrolling
  page: ① Overview → ② Trends → ③ Questionnaire → ④ Comments, under a sticky
  scroll-spy jump-nav (`components/SectionNav.tsx`) → item drawer / verbatim
  quotes (details).
- Drill path for numbers: item row → `components/ItemDetailDrawer.tsx`
  (every response as dots → term-by-term distributions). Drill path for text:
  theme card → quotes → "every comment, exactly as written".
- Brushing-and-linking-lite: item drawer links to its related comment themes;
  quote links on insights open the comments section pre-focused on the theme
  (`goToTheme` in `components/Dashboard.tsx`).
- One term-filter row above everything it scopes
  (`components/TermFilterBar.tsx`) — flexible year selection/comparison.

## P5 — Thematic summaries that preserve the original words

- Comments are grouped into aspect themes with sentiment splits,
  representative verbatim phrases on the collapsed card, and drill-through
  (`components/comments/CommentsSection.tsx`); themes are ordered by
  attention needed (critical volume + ties to low-rated questions), not raw
  count.
- A **visible "Every comment, exactly as written" control** on the comments
  view — raw student voice is one click away from any summary.
- Theme descriptions say what the theme covers; counts are shown so summaries
  are auditable against their base.

## P6 — Reduce emotional cost, enable celebration

- **The strength side of the takeaway pair has equal prominence with the
  concern side** — same card, same size, side by side, strength first in
  reading order (`components/overview/OverviewSection.tsx`).
- The concern card deliberately avoids alarm styling; "needs attention" is
  carried by words ("a pattern, not a verdict"), not warning color.
- The page **closes with "Worth celebrating"** and standout positive
  quotes, and offers **"Copy highlights to share"**
  (`components/ReflectFooter.tsx`; Shang et al. 2025's celebration/sharing
  need).
- Positive comments are ordered first within a theme (Wu & Bailey 2018 on
  ordering and receptivity).
- Optional **soften toggle**: harsh criticism can be shown as an AI paraphrase
  — user-adjustable, explicitly labeled, original one click away
  (`components/comments/CommentCard.tsx`). Softened, never hidden.

## P7 — Mitigate bias in what gets surfaced

- Abusive / identity-focused comments are **excluded from every default feed**
  (`defaultFeed` in `lib/analytics.ts`) and held in a clearly labeled,
  separately opened section with a reframing note ("they say something about
  their writers, not about you") — retained for transparency, never forced on
  the reader (`components/comments/FlaggedSection.tsx`; Heffernan 2022, 2023).
- Confound context notes (modality, class size, response rate, course changes)
  ride every trend tooltip and the "What changed each term" timeline.

## P8 — Self-referenced reference frames only

- The longitudinal view compares the instructor **only to their own history**
  (`components/trends/TrendsSection.tsx`); no peer/norm series exists in the
  data model, so it cannot be accidentally added by a view (Jivet et al.
  2018, 2020).

## P9 — "What can I do next" is first-class

- The **top suggestion sits inline on the Overview concern card** ("Ideas you
  could try") — action at the exact point the concern is read; the remaining
  suggestions live in the page footer (`components/ReflectFooter.tsx`).
- Suggestions are **divergent**: each growth area offers 2–3 options, framed as
  "options, not prescriptions — pick one … or none" (Shang et al. 2025
  divergent thinking; Demszky et al. 2024 non-evaluative specificity).
- Every suggestion carries its **evidence sentence and links** back to the
  themes/items it derives from (also P12).

## P10 — The multi-year story is a core object

- "Trends over the years" is section ② of the page, not a sub-chart; it
  opens on the most significant mover ("notable changes" chips) instead of
  an arbitrary first item.
- Per-term **confound annotations** (modality, enrollment, response rate,
  contextNotes) appear in tooltips and as a timeline below the chart.
- Strengths/growth classification requires the pattern to hold in a
  **majority of terms** (`consistentPatterns` in `lib/analytics.ts`) — one bad
  term never lands in the growth list ("one term is weather; several terms are
  climate").
- Trend direction is judged early-half vs late-half favorable share, never
  point-to-point (`itemDirection`).

## P11 — Adapt to data literacy and career stage

- **Simple/Detailed toggle** (progressive disclosure): Simple shows familiar
  encodings and frequency statements only; Detailed unlocks means ± CI, SDs,
  segment counts, and the mean-metric trend option
  (`components/TermFilterBar.tsx` → threaded through all views).
- **"? How to read this"** popovers next to each chart type
  (`components/ExplainThis.tsx`) explain the encoding in plain language.
- Default charts are the highest-literacy forms (bars, one line); the dot
  plot is introduced with an explanatory caption ("each dot is one student").

## P12 — Transparency and trust

- AI-transformed content is **always labeled** ("AI · originals stay one click
  away"; per-card "AI-reworded — view original").
- Every chart has a numbers path: the trend chart has a **table-view twin**;
  Detailed mode exposes raw counts under each distribution bar.
- Summaries state their basis (counts, terms held) and link to it; flagged
  comments are segregated but never deleted.

## Chart-form and color decisions (dataviz method)

- Likert items → **diverging stacked bar centered on neutral** (the canonical
  form for ordered agree↔disagree share); poles are the validated blue↔red
  diverging pair with a neutral gray midpoint — never a hue at the midpoint.
- Trends → single 2px line + low-opacity band; dots ≥8px with 2px surface
  rings; one axis; recessive hairline grid.
- 2px surface gaps separate stacked segments (no borders); text never wears
  the data color; legends accompany every multi-class encoding.
- Light and dark palettes are each *selected* steps from the validated
  reference palette (`app/globals.css`, `lib/palette.ts`), not an automatic
  flip; sentiment reuses the diverging pair (polarity), keeping status colors
  reserved.

## Upload path (added after review)

- "↑ Upload new evaluations" ingests a per-student CSV **entirely
  client-side** (`components/UploadButton.tsx`, `lib/csv-adapter.ts`) — data
  this sensitive shouldn't leave the instructor's machine in a prototype.
- The adapter aggregates rows into the same **raw-counts schema**, so P2/P3
  protections (response-rate cautions, uncertainty bands, noise annotations)
  apply to uploaded terms with no special-casing — visible immediately: the
  sample upload's 23% response rate is flagged everywhere.
- Uploaded terms carry the context note *"Uploaded by you — themes
  auto-tagged, review suggested"* and the upload confirmation says the same
  (P12: machine processing is always disclosed).
- Uploaded comments pass through the same flagged-comment segregation path
  (P7), via an explicitly-labeled heuristic pending the production classifier.

## Single-page layout & insight ranking (added after instructor feedback)

Instructor feedback on the tabbed prototype: cluttered, unclear segmentation,
unclear data provenance, and no significance ordering. The response:

- **One scrolling page, four labeled sections** (① Overview / main takeaway,
  ② Trends over the years, ③ Questionnaire insights, ④ Open-ended comments
  insights) under a sticky scroll-spy jump-nav; every section header states
  its data source ("Based on …", `components/SectionHeader.tsx`).
- **`lib/insights.ts`** derives ranked, citation-carrying insights at render
  time (rule-generated, no LM): significance = gap depth + consistency across
  terms + direction + comment corroboration, damped by sample size (small n
  can lower a rank, never raise it). Weights are documented in the module;
  the Overview "How these are chosen" popover explains them in plain words.
- **Every insight cites its source** (`components/CitationLine.tsx`):
  concise question wording (curated/rule short forms, verbatim prompt on
  hover), "X of N favorable" from the latest term that asked the question
  (pooled fallback when that term is tiny), direction note, caution flag, and
  short verbatim comment phrases.
- **Hierarchical ordering** throughout: takeaway pair first, then secondary
  insights (remaining concerns before strengths); section ③ lists concerns by
  severity, then strengths, with pattern-less items collapsed; section ④
  orders themes by attention needed.

## Known prototype simplifications

- Theme/sentiment tags and softened paraphrases are hand-authored mock data —
  production swaps in an NLP/LM pass (see README) behind the same schema.
- Suggestions are mock-authored but shaped exactly as a generator must emit
  them (evidence + divergent options + links).
- The brief's Stage-3 items (goal-based modes, onboarding) are represented by
  the Simple/Detailed toggle and explain-affordances only.
