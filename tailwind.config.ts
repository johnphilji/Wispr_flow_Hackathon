import type { Config } from "tailwindcss";

const config: Config = {
  darkMode: "class",
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/lib/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        teal: {
          50:  "var(--teal-50)",
          100: "var(--teal-100)",
          200: "var(--teal-200)",
          300: "var(--teal-300)",
          400: "var(--teal-400)",
          500: "var(--teal-500)",
          600: "var(--teal-600)",
          700: "var(--teal-700)",
          800: "var(--teal-800)",
          900: "var(--teal-900)",
          950: "var(--teal-900)",
        },
        accent: {
          DEFAULT: "var(--accent)",
          hover: "var(--accent-hover)",
          ink: "var(--accent-ink)",
          soft: "var(--accent-soft)",
          text: "var(--accent-text)",
        },
        bg: {
          DEFAULT: "var(--bg-base)",
          deep: "var(--bg-cream)",
          white: "var(--bg-white)",
        },
        surface: {
          DEFAULT: "var(--bg-white)",
          raised: "var(--bg-raised)",
        },
        line: "var(--border)",
        border: {
          DEFAULT: "var(--border)",
          medium: "var(--border-medium)",
        },
        ink: {
          DEFAULT: "var(--text-primary)",
          soft: "var(--text-secondary)",
          faint: "var(--text-muted)",
        },
        primary: {
          DEFAULT: "var(--brand)",
          press: "var(--brand-hover)",
          tint: "var(--brand-tint)",
          ink: "var(--brand)",
        },
        rec: {
          DEFAULT: "#D9383A",
          tint: "var(--red-soft)",
        },
        danger: "var(--red-dk)",
        mint: "var(--slate-soft)",
        peach: "var(--peach)",
        lavender: "var(--lavender)",
        brand: {
          bg: "var(--bg-base)",
          text: "var(--text-primary)",
          border: "var(--border)",
          warning: "var(--amber-dk)",
          error: "var(--red-dk)",
          teal: "var(--brand)",
        },
      },
      fontFamily: {
        display: [
          '"Inter Tight Variable"',
          '"Plus Jakarta Sans Variable"',
          '"Noto Sans Devanagari"',
          '"Noto Sans Kannada"',
          "system-ui",
          "sans-serif",
        ],
        sans: [
          '"Plus Jakarta Sans Variable"',
          '"Plus Jakarta Sans"',
          '"Noto Sans Devanagari"',
          '"Noto Sans Kannada"',
          "system-ui",
          "sans-serif",
        ],
      },
      fontSize: {
        display: ["32px", { lineHeight: "1.2",  fontWeight: "700" }],
        h1:      ["24px", { lineHeight: "1.3",  fontWeight: "700" }],
        h2:      ["18px", { lineHeight: "1.4",  fontWeight: "700" }],
        body:    ["16px", { lineHeight: "1.6" }],
        secondary:["14px",{ lineHeight: "1.5" }],
        caption: ["13px", { lineHeight: "1.4" }],
      },
      borderRadius: {
        input:  "12px",
        card:   "18px",
        sheet:  "22px",
        "2xl":  "16px",
        "3xl":  "20px",
      },
      boxShadow: {
        xs:   "var(--shadow-xs)",
        soft: "var(--shadow-sm)",
        warm: "var(--shadow-md)",
        card: "var(--shadow-lg)",
        glow: "var(--shadow-md)",
      },
      minHeight: {
        touch: "44px",
        chip: "36px",
      },
      minWidth: {
        touch: "44px",
      },
      screens: {
        xs: "360px",
        sm: "480px",
        md: "768px",
        lg: "1024px",
        xl: "1280px",
        "2xl": "1440px",
      },
      spacing: {
        sidebar: "240px",
      },
    },
  },
  plugins: [],
};
export default config;
