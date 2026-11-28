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
        teal: {
          700: "#0F766E",
          800: "#0D6B64",
          50: "#F0FAFA",
        },
        brand: {
          bg: "#FAF7F2",
          text: "#1F2937",
          border: "#E5DED3",
          warning: "#B54708",
          error: "#B42318",
          teal: "#0F766E",
        },
      },
      fontFamily: {
        sans: [
          "ui-sans-serif",
          "system-ui",
          "-apple-system",
          "BlinkMacSystemFont",
          "Segoe UI",
          "Roboto",
          "Helvetica Neue",
          "Arial",
          "sans-serif",
        ],
      },
      minHeight: {
        touch: "56px",
      },
      minWidth: {
        touch: "56px",
      },
      fontSize: {
        body: ["18px", "1.6"],
      },
    },
  },
  plugins: [],
};
export default config;

