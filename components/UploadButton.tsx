"use client";

/**
 * Upload a new term's evaluations (CSV) into the working dataset.
 *
 * Prototype scope: parsing and merging happen entirely in the browser via
 * lib/csv-adapter.ts — nothing leaves the instructor's machine, which is the
 * right default for data this sensitive. The adapter feeds the same
 * raw-counts schema everything else consumes, so every caution flag,
 * uncertainty band, and theme view applies to uploaded data unchanged.
 *
 * Uploaded comments are theme/sentiment-tagged by a labeled heuristic
 * (placeholder for the production NLP pass) and pass through the same
 * abusive-comment segregation path (P7, P12).
 */
import { useRef, useState } from "react";
import type { CourseSETData } from "@/lib/types";
import { mergeUpload, parseSetCsv } from "@/lib/csv-adapter";

export default function UploadButton({
  data,
  onMerged,
}: {
  data: CourseSETData;
  onMerged: (next: CourseSETData, newTermId: string) => void;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<
    { kind: "ok" | "error"; message: string } | null
  >(null);

  const handleFile = async (file: File) => {
    const text = await file.text();
    const result = parseSetCsv(
      text,
      data.items,
      data.terms.map((t) => t.id)
    );
    if (!result.ok) {
      setStatus({ kind: "error", message: result.error });
      return;
    }
    const { offering, comments } = result.upload;
    onMerged(mergeUpload(data, result.upload), offering.id);
    setStatus({
      kind: "ok",
      message: `${offering.term} ${offering.year} added: ${offering.respondents} responses, ${comments.length} comments (themes auto-tagged — worth a skim).`,
    });
  };

  return (
    <div className="ml-auto flex flex-col items-end gap-1">
      <div className="flex items-center gap-2">
        <a
          href="/sample-upload.csv"
          download
          className="text-xs text-accent underline-offset-2 hover:underline"
        >
          CSV template
        </a>
        <button
          onClick={() => inputRef.current?.click()}
          className="rounded-md border border-hairline bg-surface px-3 py-1.5 text-xs font-medium text-ink transition-colors hover:border-accent"
        >
          ↑ Upload new evaluations
        </button>
      </div>
      <p className="text-[11px] text-muted">
        Stays in your browser — nothing is sent anywhere.
      </p>
      {status && (
        <p
          role="status"
          className="max-w-xs text-right text-[11px]"
          style={{
            color: status.kind === "error" ? "var(--flag-serious)" : "var(--delta-good)",
          }}
        >
          {status.message}
        </p>
      )}
      <input
        ref={inputRef}
        type="file"
        accept=".csv,text/csv"
        className="hidden"
        onChange={(e) => {
          const f = e.target.files?.[0];
          if (f) void handleFile(f);
          e.target.value = "";
        }}
      />
    </div>
  );
}
