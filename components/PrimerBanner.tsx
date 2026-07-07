"use client";

import { useState } from "react";

/**
 * The validity/bias primer (P1, P7, P12): plain-language context on what SET
 * numbers can and cannot say, dismissible but persistent — collapsing leaves
 * a small always-visible pill, never removes it (brief: "dismissible-but-
 * persistent validity/bias primer").
 */
export default function PrimerBanner() {
  const [open, setOpen] = useState(true);

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="mb-2 inline-flex items-center gap-1.5 rounded-full border border-hairline bg-surface px-3 py-1 text-xs text-ink-2 hover:text-ink"
      >
        <InfoDot />
        How to read these numbers responsibly
      </button>
    );
  }

  return (
    <aside className="mb-2 rounded-lg border border-hairline bg-surface p-4 text-sm text-ink-2">
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="flex items-center gap-1.5 font-semibold text-ink">
            <InfoDot />
            Before you read: what these numbers can and can&apos;t tell you
          </h2>
          <ul className="mt-2 list-disc space-y-1 pl-5">
            <li>
              Evaluations measure <em>student experience</em>, not teaching
              quality — research finds almost no relationship between ratings
              and how much students learn.
            </li>
            <li>
              Ratings carry known biases (by gender, race, accent, and course
              difficulty) that no statistic can remove. A tough required course
              rates differently than an elective, for the same teaching.
            </li>
            <li>
              With a class this size, small ups and downs are usually noise.
              This report flags low-response terms and marks changes that are
              within normal variation.
            </li>
            <li>
              Use what follows to notice patterns and choose one thing to try —
              not to grade yourself.
            </li>
          </ul>
        </div>
        <button
          onClick={() => setOpen(false)}
          className="shrink-0 rounded-md px-2 py-1 text-xs text-muted hover:text-ink"
          aria-label="Collapse primer"
        >
          Collapse
        </button>
      </div>
    </aside>
  );
}

function InfoDot() {
  return (
    <span
      aria-hidden
      className="inline-flex h-4 w-4 items-center justify-center rounded-full bg-accent text-[10px] font-bold text-white"
    >
      i
    </span>
  );
}
