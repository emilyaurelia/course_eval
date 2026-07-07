"use client";

import type { TermOffering } from "@/lib/types";
import { responseRate, termCaution, termLabel } from "@/lib/analytics";

/**
 * The single filter row that scopes every view (dataviz interaction rule:
 * one filter row above everything; never per-chart filters). Term chips give
 * flexible year selection/comparison (brief: "filtering, year comparison"),
 * and each chip carries its n + response rate so sample context travels with
 * the filter itself (P2).
 *
 * The Simple/Detailed switch is the progressive-disclosure control (P4, P11):
 * one interface serving novices (stay shallow) and experts (drill deep).
 */
export default function TermFilterBar({
  terms,
  selectedTermIds,
  onChange,
  detailLevel,
  onDetailLevelChange,
}: {
  terms: TermOffering[];
  selectedTermIds: string[];
  onChange: (ids: string[]) => void;
  detailLevel: "simple" | "detailed";
  onDetailLevelChange: (l: "simple" | "detailed") => void;
}) {
  const toggle = (id: string) => {
    if (selectedTermIds.includes(id)) {
      // Never allow zero terms — the views need something to show.
      if (selectedTermIds.length > 1) onChange(selectedTermIds.filter((t) => t !== id));
    } else {
      onChange([...selectedTermIds, id].sort());
    }
  };

  return (
    <div className="mt-4 flex flex-wrap items-center gap-2">
      <span className="text-xs font-medium uppercase tracking-wide text-muted">
        Terms
      </span>
      {terms.map((t) => {
        const active = selectedTermIds.includes(t.id);
        const caution = termCaution(t);
        return (
          <button
            key={t.id}
            onClick={() => toggle(t.id)}
            aria-pressed={active}
            title={caution ?? undefined}
            className={`rounded-full border px-3 py-1 text-xs transition-colors ${
              active
                ? "border-accent bg-surface font-semibold text-ink"
                : "border-hairline text-muted hover:text-ink"
            }`}
          >
            {termLabel(t)}
            <span className="ml-1.5 font-normal text-muted">
              {t.respondents}/{t.enrolled}
              {/* icon + text, not color alone: caution travels with the chip */}
              {caution && <span aria-label="low response rate"> △</span>}
            </span>
          </button>
        );
      })}
      <button
        onClick={() => onChange(terms.map((t) => t.id))}
        className="text-xs text-accent underline-offset-2 hover:underline"
      >
        All years
      </button>

      <div className="ml-auto flex items-center gap-1 rounded-full border border-hairline p-0.5">
        {(["simple", "detailed"] as const).map((l) => (
          <button
            key={l}
            onClick={() => onDetailLevelChange(l)}
            aria-pressed={detailLevel === l}
            className={`rounded-full px-3 py-1 text-xs capitalize ${
              detailLevel === l ? "bg-accent font-semibold text-white" : "text-ink-2"
            }`}
          >
            {l}
          </button>
        ))}
      </div>
    </div>
  );
}
