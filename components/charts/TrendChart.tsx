"use client";

/**
 * Longitudinal trend for one Likert item (P10: the multi-year story is a core
 * reflective object).
 *
 * Choices driven by the brief:
 * - Default metric is the FREQUENCY-FRAMED favorable share ("% who agreed or
 *   strongly agreed"), not the 1–5 mean — frequency framings are read more
 *   accurately by non-experts (P3; Kay et al. 2016). The mean (with CI) is
 *   available in detailed mode only (P11).
 * - A soft uncertainty BAND (Wilson 95% interval) sits under the line so
 *   point-to-point wiggles can't read as precise change (P3, P10e; the band
 *   is an area wash at low opacity per the mark specs, not error bars —
 *   Correll & Gleicher 2014).
 * - Self-referenced only: the instructor's own history, no peer/norm series
 *   (P8; Jivet et al. 2020).
 * - Per-term confound annotations (modality, response rate, course changes)
 *   ride the tooltip and the dot markers (P10; brief implication e).
 */
import {
  ComposedChart,
  Area,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { useChartPalette } from "@/lib/palette";

export interface TrendPoint {
  termId: string;
  label: string; // "Fall 2022"
  short: string; // "’22"
  value: number; // favorable % or mean, per metric
  band: [number, number];
  n: number;
  responseRatePct: number;
  caution: string | null;
  notes: string[];
  favorable: number;
  withinNoiseFromPrev: boolean | null;
}

export default function TrendChart({
  points,
  metric,
  scaleMin = 1,
  scaleMax = 5,
  favorablePhrase = "gave one of the top two ratings",
}: {
  points: TrendPoint[];
  metric: "share" | "mean";
  /** Native scale bounds for the mean metric (e.g. 0–5 UW, 1–7 SMU). */
  scaleMin?: number;
  scaleMax?: number;
  /** Item-specific phrasing for the favorable share, from favorableLabel(). */
  favorablePhrase?: string;
}) {
  const pal = useChartPalette();
  const domain: [number, number] =
    metric === "share" ? [0, 100] : [scaleMin, scaleMax];
  const ticks =
    metric === "share"
      ? [0, 25, 50, 75, 100]
      : Array.from({ length: scaleMax - scaleMin + 1 }, (_, i) => scaleMin + i);

  return (
    <div>
      <ResponsiveContainer width="100%" height={260}>
        <ComposedChart data={points} margin={{ top: 12, right: 16, bottom: 4, left: 0 }}>
          <CartesianGrid vertical={false} stroke={pal.grid} strokeWidth={1} />
          <XAxis
            dataKey="short"
            tickLine={false}
            axisLine={{ stroke: pal.baseline, strokeWidth: 1 }}
            tick={{ fill: pal.muted, fontSize: 11 }}
          />
          <YAxis
            domain={domain}
            ticks={ticks}
            tickLine={false}
            axisLine={false}
            width={38}
            tick={{ fill: pal.muted, fontSize: 11 }}
            tickFormatter={(v) => (metric === "share" ? `${v}%` : String(v))}
          />
          <Tooltip
            content={<TrendTooltip metric={metric} favorablePhrase={favorablePhrase} />}
            cursor={{ stroke: pal.baseline, strokeWidth: 1 }}
          />
          {/* uncertainty band: series hue as a ~12% wash, never error bars */}
          <Area
            dataKey="band"
            stroke="none"
            fill={pal.series1}
            fillOpacity={0.12}
            isAnimationActive={false}
            activeDot={false}
          />
          <Line
            dataKey="value"
            stroke={pal.series1}
            strokeWidth={2}
            strokeLinecap="round"
            isAnimationActive={false}
            dot={{ r: 4.5, fill: pal.series1, stroke: pal.surface, strokeWidth: 2 }}
            activeDot={{ r: 6, fill: pal.series1, stroke: pal.surface, strokeWidth: 2 }}
          />
        </ComposedChart>
      </ResponsiveContainer>
      {/* P3: name the noise in plain language instead of hoping the band is read */}
      <NoiseFootnote points={points} />
    </div>
  );
}

function NoiseFootnote({ points }: { points: TrendPoint[] }) {
  const noisy = points.filter((p) => p.withinNoiseFromPrev === true);
  if (noisy.length === 0) return null;
  return (
    <p className="mt-1 text-[11px] text-muted">
      Changes into {noisy.map((p) => p.label).join(", ")} are within normal
      variation for classes this size — not evidence of real change.
    </p>
  );
}

function TrendTooltip({
  active,
  payload,
  metric,
  favorablePhrase,
}: {
  active?: boolean;
  payload?: { payload: TrendPoint }[];
  metric: "share" | "mean";
  favorablePhrase?: string;
}) {
  if (!active || !payload?.length) return null;
  const p = payload[0].payload;
  return (
    <div className="max-w-xs rounded-lg border border-hairline bg-surface p-3 text-xs text-ink-2 shadow-lg">
      <p className="font-semibold text-ink">{p.label}</p>
      <p className="mt-1">
        {metric === "share" ? (
          <>
            <span className="font-semibold text-ink">{p.favorable} of {p.n}</span>{" "}
            students {favorablePhrase ?? "gave one of the top two ratings"} ({Math.round(p.value)}%)
          </>
        ) : (
          <>
            Average {p.value.toFixed(2)} (likely range {p.band[0].toFixed(2)}–
            {p.band[1].toFixed(2)})
          </>
        )}
      </p>
      <p className="mt-0.5 text-muted">Response rate {p.responseRatePct}%</p>
      {p.caution && <p className="mt-1" style={{ color: "var(--flag-serious)" }}>△ {p.caution}</p>}
      {p.notes.length > 0 && (
        <ul className="mt-1 list-disc pl-4 text-muted">
          {p.notes.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      )}
      {p.withinNoiseFromPrev && (
        <p className="mt-1 italic text-muted">
          Change from the previous term is within normal variation.
        </p>
      )}
    </div>
  );
}
