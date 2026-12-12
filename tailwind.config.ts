/** @type {import('tailwindcss').Config} */
// Utility names only. Every value lives in app/tokens.css.
const v = (name: string) => `var(--${name})`;

module.exports = {
  content: [
    "./app/**/*.{js,ts,jsx,tsx,mdx}",
    "./components/**/*.{js,ts,jsx,tsx,mdx}",
    "./lib/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    colors: {
      transparent: "transparent",
      current: "currentColor",
      paper: { DEFAULT: v("color-paper"), 2: v("color-paper-2"), 3: v("color-paper-3") },
      cotton: v("color-cotton"),
      ink: { DEFAULT: v("color-ink"), 2: v("color-ink-2") },
      muted: v("color-muted"),
      rule: { DEFAULT: v("color-rule"), 2: v("color-rule-2") },
      board: { DEFAULT: v("color-board"), type: v("color-board-type") },
      print: v("color-print"),
      scrim: v("color-scrim"),
      error: v("color-error"),
    },
    fontFamily: {
      display: v("font-display"),
      body: v("font-body"),
      mono: v("font-outlier"),
    },
    fontSize: {
      xs: [v("text-xs"), { lineHeight: "1.5" }],
      sm: [v("text-sm"), { lineHeight: "1.55" }],
      base: [v("text-md"), { lineHeight: "1.55" }],
      lg: [v("text-lg"), { lineHeight: "1.5" }],
      xl: [v("text-xl"), { lineHeight: "1.45" }],
      "2xl": [v("text-2xl"), { lineHeight: "1.4" }],
      "3xl": [v("text-3xl"), { lineHeight: "1.4" }],
    },
    extend: {
      borderRadius: {
        btn: v("radius-stock"),
        card: v("radius-card"),
        input: v("radius-input"),
      },
      transitionDuration: { micro: v("dur-micro"), short: v("dur-short") },
    },
  },
  plugins: [],
};
