"use client";

import { useMemo, useState } from "react";
import type { CourseSETData, Suggestion } from "@/lib/types";
import { deriveInsights } from "@/lib/insights";
import PrimerBanner from "./PrimerBanner";
import TermFilterBar from "./TermFilterBar";
import UploadButton from "./UploadButton";
import SectionNav from "./SectionNav";
import OverviewSection from "./overview/OverviewSection";
import TrendsSection from "./trends/TrendsSection";
import QuestionnaireSection from "./questionnaire/QuestionnaireSection";
import CommentsSection from "./comments/CommentsSection";
import ReflectFooter from "./ReflectFooter";
import ItemDetailDrawer from "./ItemDetailDrawer";

export interface CourseBundle {
  data: CourseSETData;
  suggestions: Suggestion[];
}

/**
 * Shell for the whole interface — one scrolling page, four clearly labeled
 * sections in hierarchical order (the instructor feedback that replaced the
 * tab layout): ① Overview / main takeaway → ② Trends over the years →
 * ③ Questionnaire insights → ④ Open-ended comments insights, closed by the
 * celebration/ideas footer. A sticky jump-nav keeps every section one click
 * away; ordering inside each section is most-crucial-first, driven by the
 * insight layer (lib/insights.ts).
 *
 * Still follows awareness → sensemaking → action (Verbert et al. 2013):
 * the takeaways come first, depth follows, ideas-to-try sit on the concern
 * they belong to (P9).
 *
 * One course is shown at a time. Switching courses is a full context switch
 * (term selection and drill-downs reset) — two courses are never on screen
 * together, and nothing compares them (P8).
 *
 * One filter row above everything it scopes (dataviz interaction rule):
 * the term filter re-slices every section identically.
 */
export default function Dashboard({ courses }: { courses: CourseBundle[] }) {
  const [selectedCourseId, setSelectedCourseId] = useState(
    courses[0].data.course.id
  );
  // Datasets are client state so a CSV upload can extend a course in place —
  // the server-provided data is just the initial value.
  const [dataById, setDataById] = useState<Record<string, CourseSETData>>(() =>
    Object.fromEntries(courses.map((c) => [c.data.course.id, c.data]))
  );
  const courseData = dataById[selectedCourseId];
  const suggestions = useMemo(
    () =>
      courses.find((c) => c.data.course.id === selectedCourseId)?.suggestions ??
      [],
    [courses, selectedCourseId]
  );

  const [selectedTermIds, setSelectedTermIds] = useState<string[]>(
    courses[0].data.terms.map((t) => t.id)
  );
  // P11 progressive disclosure: "simple" hides means/CIs/SDs behind opt-in.
  const [detailLevel, setDetailLevel] = useState<"simple" | "detailed">("simple");
  const [openItemId, setOpenItemId] = useState<string | null>(null);
  // Brushing-and-linking-lite (P4d): opening a theme from elsewhere lands the
  // comments section pre-focused on it.
  const [focusThemeId, setFocusThemeId] = useState<string | null>(null);

  const selectedTerms = courseData.terms.filter((t) =>
    selectedTermIds.includes(t.id)
  );

  // The insight layer: ranked, citation-carrying takeaways that drive the
  // Overview pair, the section orderings, and the trends default.
  const insights = useMemo(
    () => deriveInsights(courseData, selectedTermIds, suggestions),
    [courseData, selectedTermIds, suggestions]
  );
  // The top suggestion lives inline on the Overview concern card; the footer
  // carries the rest.
  const footerSuggestions = suggestions.filter(
    (s) => s.id !== insights.takeawayConcern?.suggestion?.id
  );

  const switchCourse = (courseId: string) => {
    if (courseId === selectedCourseId) return;
    setSelectedCourseId(courseId);
    setSelectedTermIds(dataById[courseId].terms.map((t) => t.id));
    setOpenItemId(null);
    setFocusThemeId(null);
  };

  const goToTheme = (themeId: string) => {
    setOpenItemId(null);
    // CommentsSection scrolls itself into view and expands the theme.
    setFocusThemeId(themeId);
  };

  const handleUploadMerged = (next: CourseSETData, newTermId: string) => {
    setDataById((prev) => ({ ...prev, [selectedCourseId]: next }));
    // The new term joins the current selection so it shows up immediately.
    setSelectedTermIds((prev) => [...prev, newTermId]);
  };

  return (
    <div className="mx-auto max-w-5xl px-4 pb-10 pt-8 sm:px-6">
      <header className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <p className="text-xs font-medium uppercase tracking-wide text-muted">
              Teaching reflection ·
            </p>
            {courses.length > 1 ? (
              <select
                value={selectedCourseId}
                onChange={(e) => switchCourse(e.target.value)}
                className="rounded-md border border-hairline bg-transparent px-2 py-1 text-xs font-medium text-ink"
                aria-label="Course"
              >
                {courses.map(({ data: d }) => (
                  <option key={d.course.id} value={d.course.id}>
                    {d.course.code} — {d.course.title} ({d.course.institution})
                  </option>
                ))}
              </select>
            ) : (
              <p className="text-xs font-medium uppercase tracking-wide text-muted">
                {courseData.course.code}
              </p>
            )}
          </div>
          <h1 className="mt-1 text-2xl font-semibold text-ink">
            {courseData.course.title}
          </h1>
          {/* P1: formative framing in the first line the instructor reads —
              insights to reflect on, explicitly not a quality score. */}
          <p className="mt-1 text-sm text-ink-2">
            What your students experienced across{" "}
            {courseData.terms.length} offerings — for reflection and
            improvement, not a measure of your teaching quality.
          </p>
        </div>
        <UploadButton data={courseData} onMerged={handleUploadMerged} />
      </header>

      <PrimerBanner />

      <TermFilterBar
        terms={courseData.terms}
        selectedTermIds={selectedTermIds}
        onChange={setSelectedTermIds}
        detailLevel={detailLevel}
        onDetailLevelChange={setDetailLevel}
      />

      <SectionNav courseId={selectedCourseId} />

      {/* key: per-section internal state (selected item, filters) resets on
          course switch instead of leaking across courses. */}
      <main className="mt-8 space-y-12" key={selectedCourseId}>
        <section id="overview" className="scroll-mt-16">
          <OverviewSection
            terms={selectedTerms}
            insights={insights}
            onOpenItem={setOpenItemId}
            onOpenTheme={goToTheme}
          />
        </section>

        <section id="trends" className="scroll-mt-16">
          <TrendsSection
            data={courseData}
            terms={selectedTerms}
            insights={insights}
            detailLevel={detailLevel}
          />
        </section>

        <section id="questionnaire" className="scroll-mt-16">
          <QuestionnaireSection
            insights={insights}
            terms={selectedTerms}
            detailLevel={detailLevel}
            onOpenItem={setOpenItemId}
          />
        </section>

        <section id="comments" className="scroll-mt-16">
          <CommentsSection
            data={courseData}
            terms={selectedTerms}
            insights={insights}
            focusThemeId={focusThemeId}
            onFocusConsumed={() => setFocusThemeId(null)}
          />
        </section>

        <ReflectFooter
          data={courseData}
          terms={selectedTerms}
          insights={insights}
          suggestions={footerSuggestions}
          onOpenItem={setOpenItemId}
          onOpenTheme={goToTheme}
        />
      </main>

      {openItemId && (
        <ItemDetailDrawer
          data={courseData}
          terms={selectedTerms}
          itemId={openItemId}
          detailLevel={detailLevel}
          onClose={() => setOpenItemId(null)}
          onOpenTheme={goToTheme}
        />
      )}
    </div>
  );
}
