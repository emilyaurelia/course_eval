/**
 * Shared header for the four page sections. Every section states its data
 * source in the line under the title ("Based on …") so it is always clear
 * where the insights below come from (P12 transparency; the instructor
 * feedback that drove the single-page layout asked for exactly this).
 */
export default function SectionHeader({
  number,
  title,
  source,
  right,
}: {
  number: number;
  title: string;
  /** One line naming where this section's data comes from. */
  source: string;
  /** Optional right-aligned slot, e.g. an ExplainThis popover. */
  right?: React.ReactNode;
}) {
  return (
    <div className="flex flex-wrap items-start justify-between gap-2 border-b border-hairline pb-3">
      <div>
        <h2 className="flex items-center gap-2 text-base font-semibold text-ink">
          <span
            aria-hidden
            className="flex h-5 w-5 shrink-0 items-center justify-center rounded-full bg-neutralband text-[11px] font-semibold text-ink-2"
          >
            {number}
          </span>
          {title}
        </h2>
        <p className="mt-1 text-xs text-muted">{source}</p>
      </div>
      {right && <div className="shrink-0">{right}</div>}
    </div>
  );
}
