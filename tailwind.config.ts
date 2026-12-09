import type { Config } from "tailwindcss";

const config: Config = {
  content: [
    "./src/pages/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/components/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/app/**/*.{js,ts,jsx,tsx,mdx}",
    "./src/lib/**/*.{js,ts,jsx,tsx}",
  ],
  theme: {
    extend: {
      colors: {
        // Legacy "teal" key, remapped to the dark theme's neutral scale (high = bright).
        teal: {
          50:  "#1C1C20",
          100: "#26262B",
          200: "#34343A",
          300: "#4A4A52",
          400: "#71717A",
          500: "#A1A1AA",
          600: "#C9C9D1",
          700: "#E4E4E7",
          800: "#F4F4F5",
          900: "#FFFFFF",
          950: "#FFFFFF",
        },
        accent: {
          DEFAULT: "#FF6A2B",
          hover: "#FF7F47",
          ink: "#140700",
          soft: "#2A160D",
          text: "#FF9A6B",
        },
        // Design system aliases
        bg: {
          DEFAULT: "var(--bg-base)",
          deep: "var(--bg-cream)",
          white: "var(--bg-white)",
        },
        surface: {
          DEFAULT: "var(--bg-white)",
          raised: "var(--bg-white)",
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
          DEFAULT: "var(--teal-800)",
          press: "var(--teal-900)",
          tint: "var(--teal-50)",
          ink: "var(--teal-800)",
        },
        rec: {
          DEFAULT: "#E5484D",
          tint: "#2E1512",
        },
        danger: "#FF8A70",
        mint: "#16213A",
        peach: "#2A1C0E",
        lavender: "#1F1B2E",
        // Backward compat
        brand: {
          bg: "var(--bg-base)",
          text: "var(--text-primary)",
          border: "var(--border)",
          warning: "#F5B454",
          error: "#FF8A70",
          teal: "var(--teal-800)",
        },
      },
      fontFamily: {
        display: ['"Inter Tight Variable"', '"Noto Sans Devanagari"', "system-ui", "sans-serif"],
        sans: [
          '"Plus Jakarta Sans Variable"',
          '"Plus Jakarta Sans"',
          '"Noto Sans Devanagari"',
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
        xs:   "0 1px 2px rgba(16,24,40,0.05)",
        soft: "0 1px 3px rgba(0,0,0,0.4)",
        warm: "0 4px 12px rgba(0,0,0,0.45)",
        card: "0 14px 40px rgba(0,0,0,0.55)",
        glow: "0 4px 12px rgba(0,0,0,0.5)",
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
