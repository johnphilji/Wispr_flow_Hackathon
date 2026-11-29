import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
  ],
  theme: {
    extend: {
      colors: {
        bg: {
          DEFAULT: "var(--bg)",
          deep: "var(--bg-deep)",
        },
        surface: {
          DEFAULT: "var(--surface)",
          raised: "var(--surface-raised)",
        },
        line: "var(--line)",
        ink: {
          DEFAULT: "var(--ink)",
          soft: "var(--ink-soft)",
          faint: "var(--ink-faint)",
        },
        primary: {
          DEFAULT: "var(--primary)",
          press: "var(--primary-press)",
          tint: "var(--primary-tint)",
          ink: "var(--primary-ink)",
        },
        rec: {
          DEFAULT: "var(--rec)",
          tint: "var(--rec-tint)",
        },
        danger: "var(--danger)",
        // Backward-compatible aliases mapped to the new design tokens
        teal: {
          50: "#E3F0EC",
          100: "#CFE6DF",
          200: "#B2D7CD",
          300: "#8EC2B4",
          600: "#2C7A6E",
          700: "#2C7A6E",
          800: "#236459",
          900: "#1D5C52",
          950: "#14423A",
        },
        brand: {
          bg: "var(--bg)",
          text: "var(--ink)",
          border: "var(--line)",
          warning: "#7A4B00",
          error: "var(--danger)",
          teal: "var(--primary)",
        },
      },
      fontFamily: {
        sans: [
          '"Plus Jakarta Sans Variable"',
          '"Plus Jakarta Sans"',
          '"Noto Sans Devanagari"',
          "system-ui",
          "sans-serif",
        ],
      },
      fontSize: {
        display: ["34px", { lineHeight: "40px", fontWeight: "700" }],
        h1: ["26px", { lineHeight: "32px", fontWeight: "700" }],
        h2: ["20px", { lineHeight: "28px", fontWeight: "700" }],
        body: ["18px", { lineHeight: "28px" }],
        secondary: ["16px", { lineHeight: "24px" }],
        caption: ["15px", { lineHeight: "22px" }],
      },
      borderRadius: {
        input: "12px",
        card: "20px",
        sheet: "28px",
      },
      boxShadow: {
        soft: "0 1px 3px rgba(44,34,20,0.07), 0 1px 2px rgba(44,34,20,0.05)",
        warm: "0 2px 4px rgba(44,34,20,0.06), 0 8px 28px rgba(44,34,20,0.10)",
        card: "0 1px 2px rgba(44,34,20,0.06), 0 4px 16px rgba(44,34,20,0.08)",
      },
      minHeight: {
        touch: "56px",
        chip: "48px",
      },
      minWidth: {
        touch: "56px",
      },
    },
  },
  plugins: [],
};
export default config;
