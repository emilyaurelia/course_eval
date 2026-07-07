"use client";

import { useEffect, useState } from "react";

/**
 * Chart colors for SVG/Recharts marks, which need concrete hex values
 * (CSS var() doesn't resolve in SVG presentation attributes). Values mirror
 * the CSS custom properties in globals.css — both modes are *selected* steps
 * from the validated reference palette, not an automatic flip.
 */
export interface ChartPalette {
  series1: string;
  series1Soft: string;
  divergePos: string;
  divergePosSoft: string;
  divergeMid: string;
  divergeNeg: string;
  divergeNegSoft: string;
  grid: string;
  baseline: string;
  muted: string;
  ink: string;
  ink2: string;
  surface: string;
}

const light: ChartPalette = {
  series1: "#2a78d6",
  series1Soft: "#9ec5f4",
  divergePos: "#2a78d6",
  divergePosSoft: "#86b6ef",
  divergeMid: "#f0efec",
  divergeNeg: "#e34948",
  divergeNegSoft: "#f0a5a4",
  grid: "#e1e0d9",
  baseline: "#c3c2b7",
  muted: "#898781",
  ink: "#0b0b0b",
  ink2: "#52514e",
  surface: "#fcfcfb",
};

const dark: ChartPalette = {
  series1: "#3987e5",
  series1Soft: "#1c5cab",
  divergePos: "#3987e5",
  divergePosSoft: "#1c5cab",
  divergeMid: "#383835",
  divergeNeg: "#e66767",
  divergeNegSoft: "#8f3535",
  grid: "#2c2c2a",
  baseline: "#383835",
  muted: "#898781",
  ink: "#ffffff",
  ink2: "#c3c2b7",
  surface: "#1a1a19",
};

/**
 * Diverging segment colors for an L-point scale, lowest point first.
 * Odd scales get a neutral middle; even scales split cleanly at the center.
 * Returns CSS var() strings (fine for DOM-rendered SVG and inline styles).
 */
export function divergingColors(
  L: number,
  neutral: string = "var(--diverge-mid)"
): string[] {
  const negRamp = [
    "var(--diverge-neg)",
    "var(--diverge-neg-mid)",
    "var(--diverge-neg-soft)",
  ];
  const posRamp = [
    "var(--diverge-pos-soft)",
    "var(--diverge-pos-mid)",
    "var(--diverge-pos)",
  ];
  const half = Math.floor(L / 2);
  const neg =
    half === 2 ? [negRamp[0], negRamp[2]] : negRamp.slice(0, half);
  const pos =
    half === 2 ? [posRamp[0], posRamp[2]] : posRamp.slice(3 - half);
  return L % 2 === 1 ? [...neg, neutral, ...pos] : [...neg, ...pos];
}

export function useChartPalette(): ChartPalette {
  const [mode, setMode] = useState<"light" | "dark">("light");
  useEffect(() => {
    const mq = window.matchMedia("(prefers-color-scheme: dark)");
    const apply = () => setMode(mq.matches ? "dark" : "light");
    apply();
    mq.addEventListener("change", apply);
    return () => mq.removeEventListener("change", apply);
  }, []);
  return mode === "dark" ? dark : light;
}
