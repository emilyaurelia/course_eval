"use client";

/**
 * "Explain this chart" affordance (P11): a small on-demand plain-language
 * explanation next to any visualization, so novices get guidance without
 * cluttering the default view for experts. Uses <details> so it is
 * keyboard-accessible with no extra state.
 */
export default function ExplainThis({
  label = "How to read this",
  children,
}: {
  label?: string;
  children: React.ReactNode;
}) {
  return (
    <details className="group relative inline-block">
      <summary className="cursor-pointer list-none rounded-full border border-hairline px-2 py-0.5 text-xs text-muted hover:text-ink [&::-webkit-details-marker]:hidden">
        ? {label}
      </summary>
      <div className="absolute right-0 z-20 mt-1 w-72 rounded-lg border border-hairline bg-surface p-3 text-xs leading-relaxed text-ink-2 shadow-lg">
        {children}
      </div>
    </details>
  );
}
