import type { Metadata, Viewport } from "next";
import "@fontsource-variable/plus-jakarta-sans";
import "@fontsource/noto-sans-devanagari/400.css";
import "@fontsource/noto-sans-devanagari/500.css";
import "@fontsource/noto-sans-devanagari/600.css";
import "@fontsource/noto-sans-devanagari/700.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "ASHA Saathi – Voice-First Household Continuity",
  description:
    "Voice-first digital companion for ASHA workers – record household visits in Hindi, Hinglish, English or Marathi.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  interactiveWidget: "resizes-content",
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="hi-Latn">
      <body className="min-h-dvh bg-bg text-ink font-sans antialiased">
        {children}
      </body>
    </html>
  );
}
