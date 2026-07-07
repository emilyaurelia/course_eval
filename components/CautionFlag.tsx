/**
 * Small-sample / low-response caution (P2, P3; He & Freeman 2021): a quiet
 * but explicit "interpret cautiously" marker. Deliberately not alarm-red —
 * it signals statistical caution, not wrongdoing (P6: keep emotional cost
 * low). Icon + text, never color alone.
 */
export default function CautionFlag({ message }: { message: string }) {
  return (
    <span className="inline-flex items-start gap-1.5 rounded-md bg-neutralband px-2 py-1 text-xs text-ink-2">
      <span aria-hidden className="mt-px font-bold" style={{ color: "var(--flag-serious)" }}>
        △
      </span>
      <span>{message}</span>
    </span>
  );
}
