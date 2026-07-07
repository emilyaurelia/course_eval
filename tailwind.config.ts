import type { Config } from "tailwindcss";

/**
 * Colors are defined as CSS custom properties in app/globals.css (light +
 * dark via prefers-color-scheme) and exposed to Tailwind here by role, not
 * by raw hex. Chart marks use the same tokens (see lib/palette.ts).
 */
const config: Config = {
  content: [
    "./app/**/*.{ts,tsx}",
    "./components/**/*.{ts,tsx}",
    "./lib/**/*.{ts,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        page: "var(--page)",
        surface: "var(--surface-1)",
        ink: "var(--text-primary)",
        "ink-2": "var(--text-secondary)",
        muted: "var(--muted)",
        grid: "var(--grid)",
        hairline: "var(--hairline)",
        accent: "var(--series-1)",
        "accent-soft": "var(--series-1-soft)",
        agree: "var(--diverge-pos)",
        disagree: "var(--diverge-neg)",
        neutralband: "var(--diverge-mid)",
        goodtext: "var(--delta-good)",
      },
      borderColor: {
        DEFAULT: "var(--hairline)",
      },
      fontFamily: {
        sans: [
          "system-ui",
          "-apple-system",
          '"Segoe UI"',
          "sans-serif",
        ],
      },
    },
  },
  plugins: [],
};
export default config;
