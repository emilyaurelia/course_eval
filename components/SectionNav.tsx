"use client";

/**
 * Sticky jump-nav for the single-page layout: the four segments are always
 * one click away, and scroll-spy shows where the reader is. Replaces the tab
 * bar — everything is on one page in hierarchical order, nothing is hidden
 * behind a tab (the "clear segmentation" instructor requirement).
 */
import { useEffect, useState } from "react";

export const PAGE_SECTIONS = [
  { id: "overview", label: "Overview" },
  { id: "trends", label: "Trends" },
  { id: "questionnaire", label: "Questionnaire" },
  { id: "comments", label: "Comments" },
] as const;

export default function SectionNav({ courseId }: { courseId: string }) {
  const [active, setActive] = useState<string>(PAGE_SECTIONS[0].id);

  // courseId in deps: the keyed <main> remounts its sections on course
  // switch, so the observer must re-attach to the new elements.
  useEffect(() => {
    setActive(PAGE_SECTIONS[0].id);
    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (e.isIntersecting) setActive(e.target.id);
        }
      },
      { rootMargin: "-20% 0px -70% 0px" }
    );
    for (const s of PAGE_SECTIONS) {
      const el = document.getElementById(s.id);
      if (el) observer.observe(el);
    }
    return () => observer.disconnect();
  }, [courseId]);

  return (
    <nav
      aria-label="Page sections"
      className="sticky top-0 z-20 -mx-4 mt-6 border-b border-hairline bg-page/95 px-4 backdrop-blur sm:-mx-6 sm:px-6"
    >
      <div className="flex gap-1 overflow-x-auto">
        {PAGE_SECTIONS.map((s, idx) => (
          <button
            key={s.id}
            onClick={() =>
              document
                .getElementById(s.id)
                ?.scrollIntoView({ behavior: "smooth", block: "start" })
            }
            aria-current={active === s.id ? "location" : undefined}
            className={`flex items-center gap-1.5 whitespace-nowrap px-3 py-2 text-sm transition-colors ${
              active === s.id
                ? "border-b-2 border-accent font-semibold text-ink"
                : "text-ink-2 hover:text-ink"
            }`}
          >
            <span
              aria-hidden
              className="flex h-4 w-4 items-center justify-center rounded-full bg-neutralband text-[10px] font-semibold text-ink-2"
            >
              {idx + 1}
            </span>
            {s.label}
          </button>
        ))}
      </div>
    </nav>
  );
}
