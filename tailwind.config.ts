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
        // Primary teal
        teal: {
          50:  "#EAF9F5",
          100: "#D4F4ED",
          200: "#B2EBE0",
          400: "#5ECFB7",
          500: "#34B899",
          600: "#269B83",
          700: "#1D8070",
          800: "#176B62",
          900: "#0F4F49",
          950: "#0A3A35",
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
          DEFAULT: "#C8643C",
          tint: "#FBE5D6",
        },
        danger: "#991B1B",
        mint: "#DDF4EA",
        peach: "#FCE9D8",
        lavender: "#EAE7F7",
        // Backward compat
        brand: {
          bg: "var(--bg-base)",
          text: "var(--text-primary)",
          border: "var(--border)",
          warning: "#92400E",
          error: "#991B1B",
          teal: "var(--teal-800)",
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
        display: ["32px", { lineHeight: "1.2",  fontWeight: "700" }],
        h1:      ["24px", { lineHeight: "1.3",  fontWeight: "700" }],
        h2:      ["18px", { lineHeight: "1.4",  fontWeight: "700" }],
        body:    ["16px", { lineHeight: "1.6" }],
        secondary:["14px",{ lineHeight: "1.5" }],
        caption: ["13px", { lineHeight: "1.4" }],
      },
      borderRadius: {
        input:  "12px",
        card:   "20px",
        sheet:  "24px",
        "2xl":  "24px",
        "3xl":  "28px",
      },
      boxShadow: {
        xs:   "0 1px 2px rgba(36,52,49,0.05)",
        soft: "0 1px 3px rgba(36,52,49,0.06), 0 2px 4px rgba(36,52,49,0.04)",
        warm: "0 4px 6px rgba(36,52,49,0.06), 0 2px 4px rgba(36,52,49,0.04)",
        card: "0 10px 25px rgba(36,52,49,0.08), 0 4px 6px rgba(36,52,49,0.04)",
        glow: "0 8px 24px rgba(23,107,98,0.25)",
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
